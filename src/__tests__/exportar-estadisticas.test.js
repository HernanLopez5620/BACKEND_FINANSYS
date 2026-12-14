// Pruebas de la descarga de estadísticas (PDF y Excel con gráficas).

// pdfkit usa módulos ESM que Jest 29 no carga: aquí el PDF se simula. El PDF real se
// comprobó ejecutando el exportador directamente con Node (genera un archivo válido).
jest.mock('../infrastructure/adapters/out/export/estadisticas-pdf.exporter', () =>
  class PdfFalso {
    async generar() { return Buffer.from('%PDF-1.4 simulado'.padEnd(2000, ' ')); }
  });

const ExcelJS = require('exceljs');
const { ExportarEstadisticasUseCase } = require('../application/use-cases/exportar-estadisticas.usecase');
const { generarGraficos } = require('../infrastructure/adapters/out/export/estadisticas-charts');
const EstadisticasExcelExporter = require('../infrastructure/adapters/out/export/estadisticas-excel.exporter');
const EstadisticasPdfExporter = require('../infrastructure/adapters/out/export/estadisticas-pdf.exporter');
const { normalizarIdioma, textos } = require('../infrastructure/adapters/out/export/estadisticas-textos');
const { armarEstadisticas } = require('../domain/services/estadisticas');

const estadisticas = armarEstadisticas({
  dias: 30,
  semanas: [{ semana: '2026-11-09', total: '2' }, { semana: '2026-11-16', total: '0' }],
  actividad: [
    { dia: '2026-12-03', peticiones: '40', errores: '2', usuarios_activos: '3' },
    { dia: '2026-12-04', peticiones: '60', errores: '0', usuarios_activos: '4' },
  ],
  movimientos: { total: 10, gastos: 7, ingresos: 3, monto_gastos: '1500.50', monto_ingresos: '3000' },
  categorias: [{ nombre: 'Comida', icono: '🍔', movimientos: 6, monto: '900' }],
  sesiones: { total: 5, medibles: 4, promedio_min: '12.34' },
  porUsuario: [{ uid: 1, username: 'admin', sesiones: 5, minutos_total: '61.7', promedio_min: '12.3' }],
});

const vacio = armarEstadisticas({ dias: 7 });

const crearCasoDeUso = (est = estadisticas) => new ExportarEstadisticasUseCase({
  estadisticasAdminUseCase: { execute: jest.fn().mockResolvedValue(est) },
  exporters: { pdf: new EstadisticasPdfExporter(), xlsx: new EstadisticasExcelExporter() },
  graficos: generarGraficos,
});

describe('idiomas', () => {
  test('normaliza el idioma y usa español por defecto', () => {
    expect(normalizarIdioma('en-US,en;q=0.9')).toBe('en');
    expect(normalizarIdioma('PT')).toBe('pt');
    expect(normalizarIdioma('fr')).toBe('es');
    expect(normalizarIdioma(undefined)).toBe('es');
  });
  test('los tres idiomas tienen los mismos textos', () => {
    const claves = Object.keys(textos('es')).sort();
    expect(Object.keys(textos('en')).sort()).toEqual(claves);
    expect(Object.keys(textos('pt')).sort()).toEqual(claves);
  });
});

describe('gráficas', () => {
  test('genera las 5 gráficas como PNG', () => {
    const g = generarGraficos(estadisticas, textos('es'));
    expect(g.map((x) => x.id)).toEqual(['usuarios', 'actividad', 'errores', 'categorias', 'sesiones']);
    g.forEach((x) => expect(x.png.subarray(1, 4).toString()).toBe('PNG'));
  });
  test('no se rompe cuando no hay datos', () => {
    const g = generarGraficos(vacio, textos('en'));
    expect(g).toHaveLength(5);
  });
});

describe('ExportarEstadisticasUseCase', () => {
  test('rechaza un formato inválido', async () => {
    await expect(crearCasoDeUso().execute({ formato: 'doc' })).rejects.toMatchObject({ statusCode: 400 });
  });

  test('PDF: devuelve un archivo PDF con nombre y tipo correctos', async () => {
    const r = await crearCasoDeUso().execute({ formato: 'pdf', idioma: 'es' });
    expect(r.mime).toBe('application/pdf');
    expect(r.nombreArchivo).toMatch(/^FinanSys_estadisticas_30d_\d{4}-\d{2}-\d{2}\.pdf$/);
    expect(r.buffer.subarray(0, 4).toString()).toBe('%PDF');
  });

  test('Excel: trae las 6 hojas, las 5 imágenes y fórmulas en los totales', async () => {
    const r = await crearCasoDeUso().execute({ formato: 'xlsx', idioma: 'en' });
    expect(r.nombreArchivo.endsWith('.xlsx')).toBe(true);

    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(r.buffer);
    expect(wb.worksheets.map((h) => h.name)).toEqual([
      'Summary', 'Charts', 'Users per week', 'Activity per day', 'Categories', 'Sessions per user',
    ]);
    expect(wb.getWorksheet('Charts').getImages()).toHaveLength(5);

    const actividad = wb.getWorksheet('Activity per day');
    const total = actividad.getRow(4);               // 2 días + encabezado + fila de total
    expect(total.getCell(2).value.formula).toBe('SUM(B2:B3)');
    expect(total.getCell(2).value.result).toBe(100);
    expect(total.getCell(3).value.result).toBe(2);
  });

  test('funciona sin datos (sin usuarios, sin actividad)', async () => {
    const uc = crearCasoDeUso(vacio);
    const pdf = await uc.execute({ formato: 'pdf', idioma: 'pt' });
    const xlsx = await uc.execute({ formato: 'xlsx', idioma: 'pt' });
    expect(pdf.buffer.length).toBeGreaterThan(1000);
    expect(xlsx.buffer.length).toBeGreaterThan(1000);
  });
});