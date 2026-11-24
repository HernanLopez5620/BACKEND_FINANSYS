const {
  parseCsv, parseFecha, parseMonto, parseTipo, mapearEncabezados, construirFilas, normalizar,
} = require('../domain/services/importacion');
const { PrevisualizarImportacionUseCase, ConfirmarImportacionUseCase } = require('../application/use-cases/importar-gastos.usecase');

describe('parseCsv', () => {
  test('detecta coma, punto y coma y tabulador', () => {
    expect(parseCsv('a,b\n1,2')).toEqual([['a', 'b'], ['1', '2']]);
    expect(parseCsv('a;b\r\n1;2\r\n')).toEqual([['a', 'b'], ['1', '2']]);
    expect(parseCsv('a\tb\n1\t2')).toEqual([['a', 'b'], ['1', '2']]);
  });
  test('comillas, comillas dobles, separador y salto dentro de comillas, BOM', () => {
    expect(parseCsv('﻿a,b\n"x, y","di ""hola"""\n"l1\nl2",z'))
      .toEqual([['a', 'b'], ['x, y', 'di "hola"'], ['l1\nl2', 'z']]);
  });
});

describe('parseFecha', () => {
  test.each([
    ['2026-11-07', '2026-11-07'], ['07/11/2026', '2026-11-07'], ['7-11-2026', '2026-11-07'],
    ['2026/11/07', '2026-11-07'], ['2026-11-07 10:30', '2026-11-07'],
    [new Date(Date.UTC(2026, 10, 7)), '2026-11-07'], [46333, '2026-11-07'],
  ])('%p', (entrada, esperado) => {
    // 46333 = serie de Excel del 2026-11-07
    expect(parseFecha(entrada)).toBe(esperado);
  });
  test.each([['2026-02-30'], ['hola'], [''], [null], ['31/13/2026'], [5]])('inválida %p', (v) => {
    expect(parseFecha(v)).toBeNull();
  });
});

describe('parseMonto', () => {
  test.each([
    ['25000', 25000], [25000, 25000], ['$1.234,56', 1234.56], ['1,234.56', 1234.56], ['1.234.567', 1234567],
    ['1,234,567', 1234567], ['1234.5', 1234.5], ['12,5', 12.5], ['-50.000', -50000], ['COP 1.500', 1500],
    [{ result: 99 }, 99],
  ])('%p', (entrada, esperado) => expect(parseMonto(entrada)).toBeCloseTo(esperado, 2));
  test.each([[''], ['abc'], [null], ['-'], ['1.2.3,4,5']])('inválido %p', (v) => expect(parseMonto(v)).toBeNull());
});

describe('encabezados y tipo', () => {
  test('reconoce alias en español e inglés, con acentos', () => {
    const { indices, faltan } = mapearEncabezados(['Fecha', 'Importe', 'Descripción', 'Categoría', 'Type']);
    expect(indices).toEqual({ fecha: 0, monto: 1, descripcion: 2, categoria: 3, tipo: 4 });
    expect(faltan).toEqual([]);
    expect(mapearEncabezados(['descripcion']).faltan).toEqual(['fecha', 'monto']);
  });
  test('reconoce encabezados y tipos en portugués', () => {
    const { indices, faltan } = mapearEncabezados(['Data', 'Valor', 'Descrição', 'Categoria', 'Tipo']);
    expect(indices).toEqual({ fecha: 0, monto: 1, descripcion: 2, categoria: 3, tipo: 4 });
    expect(faltan).toEqual([]);
    expect(parseTipo('Despesa')).toBe('gasto');
    expect(parseTipo('Receita')).toBe('ingreso');
  });
  test('parseTipo', () => {
    expect(parseTipo('Gasto')).toBe('gasto');
    expect(parseTipo('INGRESO')).toBe('ingreso');
    expect(parseTipo('income')).toBe('ingreso');
    expect(parseTipo('')).toBeNull();
    expect(parseTipo('otro')).toBeUndefined();
  });
  test('normalizar quita acentos y mayúsculas', () => expect(normalizar('  Alimentación ')).toBe('alimentacion'));
});

describe('construirFilas', () => {
  const cats = [{ id: 1, nombre: 'Alimentación' }, { id: 2, nombre: 'Transporte' }];
  const HOY = '2026-11-08';
  test('filas válidas, con error y categoría sin coincidencia', () => {
    const { filas } = construirFilas([
      ['fecha', 'monto', 'descripcion', 'categoria', 'tipo'],
      ['2026-11-01', '25.000', 'Almuerzo', 'alimentacion', 'gasto'],
      [],
      ['2026-11-02', '-8000', 'Bus', 'Transporte', ''],
      ['2027-01-01', '10', 'Futuro', 'Transporte', ''],
      ['xx', 'abc', 'Mal', 'Ocio', 'raro'],
    ], cats, HOY);
    expect(filas).toHaveLength(4);
    expect(filas[0]).toMatchObject({ fila: 2, fecha: '2026-11-01', monto: 25000, tipo: 'gasto', categoria_id: 1, errores: [] });
    expect(filas[1]).toMatchObject({ fila: 4, monto: 8000, tipo: 'gasto', categoria_id: 2, errores: [] });
    expect(filas[2].errores).toEqual(['FUTURE_DATE']);
    expect(filas[3].errores).toEqual(['INVALID_DATE', 'INVALID_AMOUNT', 'INVALID_TYPE', 'UNKNOWN_CATEGORY']);
  });
  test('faltan columnas obligatorias', () => {
    expect(construirFilas([['descripcion'], ['x']], cats, HOY).faltan).toEqual(['fecha', 'monto']);
  });
});

describe('Previsualizar / Confirmar', () => {
  const csv = Buffer.from('fecha,monto,descripcion,categoria\n2026-11-01,100,Pan,Alimentación\n2026-11-01,100,Pan,Alimentación\n2026-11-02,50,Taxi,Transporte').toString('base64');
  const { parseCsv: leer } = require('../domain/services/importacion');
  const lector = async (b) => leer(b.toString('utf8'));
  const repo = (extra = {}) => ({
    categoriasDisponibles: async () => [{ id: 1, nombre: 'Alimentación' }, { id: 2, nombre: 'Transporte' }],
    existentes: async () => [{ fecha: '2026-11-02', monto: '50.00', tipo: 'gasto', categoria_id: 2, descripcion: 'Taxi' }],
    insertarVarios: jest.fn(async (u, f) => f.length),
    ...extra,
  });
  const HOY = () => '2026-11-08';

  test('marca duplicadas (guardadas y repetidas en el archivo)', async () => {
    const r = await new PrevisualizarImportacionUseCase(repo(), lector, HOY).execute(1, { nombre_archivo: 'a.csv', contenido_base64: csv });
    expect(r.resumen).toEqual({ total: 3, validas: 3, con_error: 0, duplicadas: 2 });
    expect(r.filas.map((f) => f.duplicada)).toEqual([false, true, true]);
  });
  test('errores: sin archivo, sin columnas, sin filas', async () => {
    const uc = (l) => new PrevisualizarImportacionUseCase(repo(), l, HOY);
    await expect(uc(lector).execute(1, {})).rejects.toMatchObject({ code: 'VALIDATION_MISSING_FIELDS' });
    const b64 = (t) => Buffer.from(t).toString('base64');
    await expect(uc(lector).execute(1, { contenido_base64: b64('x,y\n1,2') })).rejects.toMatchObject({ code: 'IMPORT_MISSING_COLUMNS' });
    await expect(uc(lector).execute(1, { contenido_base64: b64('fecha,monto') })).rejects.toMatchObject({ code: 'IMPORT_NO_ROWS' });
  });
  test('confirmar vuelve a validar y rechaza categorías ajenas', async () => {
    const ok = { fecha: '2026-11-01', monto: 10, tipo: 'gasto', categoria_id: 1, descripcion: 'x' };
    const r = repo();
    expect(await new ConfirmarImportacionUseCase(r, HOY).execute(1, { filas: [ok] })).toEqual({ importados: 1 });
    const uc = new ConfirmarImportacionUseCase(repo(), HOY);
    await expect(uc.execute(1, { filas: [{ ...ok, categoria_id: 99 }] })).rejects.toMatchObject({ code: 'IMPORT_INVALID_CATEGORY' });
    await expect(uc.execute(1, { filas: [{ ...ok, monto: -1 }] })).rejects.toMatchObject({ code: 'VALIDATION_INVALID_AMOUNT' });
    await expect(uc.execute(1, { filas: [{ ...ok, fecha: '2030-01-01' }] })).rejects.toMatchObject({ code: 'VALIDATION_INVALID_DATE' });
    await expect(uc.execute(1, { filas: [{ ...ok, tipo: 'x' }] })).rejects.toMatchObject({ code: 'VALIDATION_INVALID_TYPE' });
    await expect(uc.execute(1, { filas: [] })).rejects.toMatchObject({ code: 'IMPORT_NO_ROWS' });
    await expect(uc.execute(1, {})).rejects.toMatchObject({ code: 'VALIDATION_MISSING_FIELDS' });
  });
});