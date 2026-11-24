const { mesesRestantes, conProgreso } = require('../domain/services/metas');
const {
  CrearMetaUseCase, RegistrarAporteUseCase, EliminarAporteUseCase, ActualizarMetaUseCase,
} = require('../application/use-cases/metas-ahorro.usecase');

const HOY = () => '2026-11-07';

describe('metas (cálculos)', () => {
  test('mesesRestantes redondea hacia arriba y mínimo 1', () => {
    expect(mesesRestantes('2026-11-07', '2026-11-20')).toBe(1);
    expect(mesesRestantes('2026-11-07', '2027-01-07')).toBe(2);
    expect(mesesRestantes('2026-11-07', '2027-01-08')).toBe(3);
    expect(mesesRestantes('2026-11-07', '2026-11-07')).toBe(1);
  });
  test('avance, restante y sugerido mensual', () => {
    const m = conProgreso({ monto_objetivo: '1200', ahorrado: '300', fecha_limite: '2027-02-07' }, '2026-11-07');
    expect(m).toMatchObject({ porcentaje: 25, restante: 900, completada: false, vencida: false, sugerido_mensual: 300 });
  });
  test('completada y vencida', () => {
    expect(conProgreso({ monto_objetivo: '100', ahorrado: '150', fecha_limite: '2026-01-01' }, '2026-11-07'))
      .toMatchObject({ completada: true, vencida: false, porcentaje: 100, restante: 0, sugerido_mensual: null });
    expect(conProgreso({ monto_objetivo: '100', ahorrado: '10', fecha_limite: '2026-01-01' }, '2026-11-07'))
      .toMatchObject({ vencida: true, sugerido_mensual: null });
  });
  test('sin fecha límite no hay sugerido', () => {
    expect(conProgreso({ monto_objetivo: '100', ahorrado: '0' }, '2026-11-07').sugerido_mensual).toBeNull();
  });
});

describe('CrearMetaUseCase', () => {
  const repo = () => ({ create: jest.fn(async (u, d) => ({ id: 1, ...d, ahorrado: 0 })) });
  test('exige nombre y objetivo', async () => {
    await expect(new CrearMetaUseCase(repo(), HOY).execute(1, {})).rejects.toMatchObject({ code: 'VALIDATION_MISSING_FIELDS' });
  });
  test.each([[0], [-5], ['x']])('rechaza objetivo %p', async (v) => {
    await expect(new CrearMetaUseCase(repo(), HOY).execute(1, { nombre: 'Viaje', monto_objetivo: v }))
      .rejects.toMatchObject({ code: 'VALIDATION_INVALID_AMOUNT' });
  });
  test('rechaza fecha inválida y crea con icono por defecto', async () => {
    await expect(new CrearMetaUseCase(repo(), HOY).execute(1, { nombre: 'a', monto_objetivo: 5, fecha_limite: '2026-02-30' }))
      .rejects.toMatchObject({ code: 'VALIDATION_INVALID_DATE' });
    const r = repo();
    const m = await new CrearMetaUseCase(r, HOY).execute(1, { nombre: '  Viaje ', monto_objetivo: '1000' });
    expect(r.create).toHaveBeenCalledWith(1, expect.objectContaining({ nombre: 'Viaje', icono: '🎯', fecha_limite: null }));
    expect(m.porcentaje).toBe(0);
  });
});

describe('RegistrarAporteUseCase', () => {
  const repo = (extra = {}) => ({
    findById: jest.fn(async () => ({ id: 1, monto_objetivo: 100, ahorrado: 0 })),
    addAporte: jest.fn(async () => ({ id: 9 })),
    ...extra,
  });
  test('un retiro se guarda como monto negativo', async () => {
    const r = repo();
    await new RegistrarAporteUseCase(r, HOY).execute(1, 5, { monto: 20, tipo: 'retiro' });
    expect(r.addAporte).toHaveBeenCalledWith(1, 5, expect.objectContaining({ monto: -20, fecha: '2026-11-07' }));
  });
  test('rechaza monto, tipo y fecha futura', async () => {
    const uc = new RegistrarAporteUseCase(repo(), HOY);
    await expect(uc.execute(1, 5, { monto: 0 })).rejects.toMatchObject({ code: 'VALIDATION_INVALID_AMOUNT' });
    await expect(uc.execute(1, 5, { monto: 5, tipo: 'x' })).rejects.toMatchObject({ code: 'VALIDATION_INVALID_TYPE' });
    await expect(uc.execute(1, 5, { monto: 5, fecha: '2026-12-01' })).rejects.toMatchObject({ code: 'VALIDATION_INVALID_DATE' });
    await expect(uc.execute(1, 5, {})).rejects.toMatchObject({ code: 'VALIDATION_MISSING_FIELDS' });
  });
  test('meta inexistente y fondos insuficientes', async () => {
    await expect(new RegistrarAporteUseCase(repo({ findById: async () => null }), HOY).execute(1, 5, { monto: 5 }))
      .rejects.toMatchObject({ code: 'NOT_FOUND_GOAL' });
    await expect(new RegistrarAporteUseCase(repo({ addAporte: async () => null }), HOY).execute(1, 5, { monto: 5, tipo: 'retiro' }))
      .rejects.toMatchObject({ code: 'GOAL_INSUFFICIENT_FUNDS' });
  });
});

describe('EliminarAporteUseCase / ActualizarMetaUseCase', () => {
  test('aporte inexistente o que dejaría la meta en negativo', async () => {
    const base = { findById: async () => ({ id: 1, monto_objetivo: 100, ahorrado: 0 }) };
    await expect(new EliminarAporteUseCase({ ...base, findAporte: async () => null }, HOY).execute(1, 2, 5))
      .rejects.toMatchObject({ code: 'NOT_FOUND_CONTRIBUTION' });
    await expect(new EliminarAporteUseCase({ ...base, findAporte: async () => ({ id: 2 }), deleteAporte: async () => false }, HOY).execute(1, 2, 5))
      .rejects.toMatchObject({ code: 'GOAL_INSUFFICIENT_FUNDS' });
  });
  test('actualizar: meta inexistente y quitar fecha límite', async () => {
    await expect(new ActualizarMetaUseCase({ findById: async () => null }, HOY).execute(1, 5, {}))
      .rejects.toMatchObject({ code: 'NOT_FOUND_GOAL' });
    const update = jest.fn(async () => ({ id: 1, monto_objetivo: 100, ahorrado: 0 }));
    await new ActualizarMetaUseCase({ findById: async () => ({ id: 1 }), update }, HOY).execute(1, 5, { fecha_limite: null });
    expect(update).toHaveBeenCalledWith(1, 5, { fecha_limite: null });
  });
});