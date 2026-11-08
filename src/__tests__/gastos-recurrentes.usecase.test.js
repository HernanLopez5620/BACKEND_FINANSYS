const {
  CrearGastoRecurrenteUseCase, ProcesarGastosRecurrentesUseCase, hoyTexto,
} = require('../application/use-cases/gastos-recurrentes.usecase');

const repoMock = () => ({
  create: jest.fn(async (u, d) => ({ id: 1, ...d, proxima_fecha: d.fecha_inicio, activo: true })),
  findById: jest.fn(async () => ({ id: 1 })),
  findVencidas: jest.fn(async () => []),
  registrarGeneracion: jest.fn(async (r, fechas) => fechas.length),
});

describe('CrearGastoRecurrenteUseCase', () => {
  const crear = (repo = repoMock()) =>
    new CrearGastoRecurrenteUseCase(repo, { execute: jest.fn(async () => 0) });
  const base = { categoria_id: 1, monto: 100, frecuencia: 'mensual', fecha_inicio: '2026-01-01' };

  test('exige campos obligatorios', async () => {
    await expect(crear().execute(1, {})).rejects.toMatchObject({ code: 'VALIDATION_MISSING_FIELDS' });
  });
  test.each([[-1], [0], ['abc']])('rechaza monto %p', async (monto) => {
    await expect(crear().execute(1, { ...base, monto })).rejects.toMatchObject({ code: 'VALIDATION_INVALID_AMOUNT' });
  });
  test('rechaza frecuencia, fecha y tipo inválidos', async () => {
    await expect(crear().execute(1, { ...base, frecuencia: 'diaria' })).rejects.toMatchObject({ code: 'VALIDATION_INVALID_FREQUENCY' });
    await expect(crear().execute(1, { ...base, fecha_inicio: '2026-02-30' })).rejects.toMatchObject({ code: 'VALIDATION_INVALID_DATE' });
    await expect(crear().execute(1, { ...base, fecha_fin: '2025-12-31' })).rejects.toMatchObject({ code: 'VALIDATION_INVALID_DATE' });
    await expect(crear().execute(1, { ...base, tipo: 'otro' })).rejects.toMatchObject({ code: 'VALIDATION_INVALID_TYPE' });
  });
  test('crea la regla y procesa los vencidos', async () => {
    const repo = repoMock();
    const procesar = { execute: jest.fn(async () => 3) };
    const r = await new CrearGastoRecurrenteUseCase(repo, procesar).execute(7, base);
    expect(repo.create).toHaveBeenCalledWith(7, expect.objectContaining({ tipo: 'gasto', monto: 100 }));
    expect(procesar.execute).toHaveBeenCalledWith(7);
    expect(r.generados).toBe(3);
  });
});

describe('ProcesarGastosRecurrentesUseCase', () => {
  const ahora = () => new Date('2026-11-06T15:00:00-05:00');

  test('genera lo vencido y adelanta la próxima fecha', async () => {
    const repo = repoMock();
    repo.findVencidas.mockResolvedValue([
      { id: 1, user_id: 1, frecuencia: 'mensual', fecha_inicio: '2026-09-06', proxima_fecha: '2026-09-06', fecha_fin: null },
    ]);
    const total = await new ProcesarGastosRecurrentesUseCase(repo, ahora).execute(1);
    expect(total).toBe(3);
    const [, fechas, proxima, activa] = repo.registrarGeneracion.mock.calls[0];
    expect(fechas).toEqual(['2026-09-06', '2026-10-06', '2026-11-06']);
    expect(proxima).toBe('2026-12-06');
    expect(activa).toBe(true);
  });
  test('desactiva la regla cuando pasó su fecha fin', async () => {
    const repo = repoMock();
    repo.findVencidas.mockResolvedValue([
      { id: 1, user_id: 1, frecuencia: 'mensual', fecha_inicio: '2026-09-06', proxima_fecha: '2026-09-06', fecha_fin: '2026-10-10' },
    ]);
    await new ProcesarGastosRecurrentesUseCase(repo, ahora).execute(1);
    expect(repo.registrarGeneracion.mock.calls[0][3]).toBe(false);
  });
  test('sin reglas vencidas no hace nada', async () => {
    const repo = repoMock();
    expect(await new ProcesarGastosRecurrentesUseCase(repo, ahora).execute(1)).toBe(0);
    expect(repo.registrarGeneracion).not.toHaveBeenCalled();
  });
  test('hoyTexto usa la zona de Colombia (no UTC)', () => {
    // 2026-11-07 02:00 UTC todavía es 6 de noviembre en Bogotá
    expect(hoyTexto(new Date('2026-11-07T02:00:00Z'))).toBe('2026-11-06');
  });
});