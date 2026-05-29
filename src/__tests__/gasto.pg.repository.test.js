// src/__tests__/gasto.pg.repository.test.js
jest.mock('../infrastructure/adapters/out/postgres/connection.database', () => ({
  query: jest.fn(),
}));

const db = require('../infrastructure/adapters/out/postgres/connection.database');
const GastoPgRepository = require('../infrastructure/adapters/out/postgres/gasto.pg.repository');

const repo = new GastoPgRepository();

beforeEach(() => jest.clearAllMocks());

describe('GastoPgRepository - findByUser', () => {
  test('debe retornar lista de gastos', async () => {
    db.query.mockResolvedValue({ rows: [{ id: 1 }, { id: 2 }] });
    const result = await repo.findByUser(1, {});
    expect(result).toHaveLength(2);
  });

  test('debe aplicar filtro de mes y anio', async () => {
    db.query.mockResolvedValue({ rows: [{ id: 1 }] });
    const result = await repo.findByUser(1, { mes: 5, anio: 2026 });
    expect(result).toHaveLength(1);
    expect(db.query).toHaveBeenCalledTimes(1);
  });

  test('debe aplicar filtro de tipo', async () => {
    db.query.mockResolvedValue({ rows: [] });
    const result = await repo.findByUser(1, { tipo: 'gasto' });
    expect(result).toEqual([]);
  });
});

describe('GastoPgRepository - findById', () => {
  test('debe retornar un Gasto si existe', async () => {
    db.query.mockResolvedValue({ rows: [{ id: 1, user_id: 1, monto: '50000', tipo: 'gasto' }] });
    const result = await repo.findById(1, 1);
    expect(result).not.toBeNull();
  });

  test('debe retornar null si no existe', async () => {
    db.query.mockResolvedValue({ rows: [] });
    const result = await repo.findById(99, 1);
    expect(result).toBeNull();
  });
});

describe('GastoPgRepository - create', () => {
  test('debe crear y retornar un Gasto', async () => {
    db.query.mockResolvedValue({ rows: [{ id: 1, user_id: 1, categoria_id: 2, monto: '50000', fecha: '2026-05-01', tipo: 'gasto' }] });
    const result = await repo.create(1, 2, 50000, 'Mercado', '2026-05-01', 'gasto');
    expect(result).not.toBeNull();
    expect(result.monto).toBe(50000);
  });
});

describe('GastoPgRepository - update', () => {
  test('debe actualizar y retornar el Gasto', async () => {
    db.query.mockResolvedValue({ rows: [{ id: 1, user_id: 1, monto: '99000', tipo: 'gasto' }] });
    const result = await repo.update(1, 1, { monto: 99000 });
    expect(result).not.toBeNull();
  });

  test('debe retornar null si no existe', async () => {
    db.query.mockResolvedValue({ rows: [] });
    const result = await repo.update(99, 1, { monto: 99000 });
    expect(result).toBeNull();
  });
});

describe('GastoPgRepository - delete', () => {
  test('debe retornar true si eliminó', async () => {
    db.query.mockResolvedValue({ rowCount: 1 });
    const result = await repo.delete(1, 1);
    expect(result).toBe(true);
  });

  test('debe retornar false si no existía', async () => {
    db.query.mockResolvedValue({ rowCount: 0 });
    const result = await repo.delete(99, 1);
    expect(result).toBe(false);
  });
});

describe('GastoPgRepository - resumenMes', () => {
  test('debe retornar filas del resumen', async () => {
    db.query.mockResolvedValue({ rows: [{ tipo: 'gasto', total: '500000' }] });
    const result = await repo.resumenMes(1, 5, 2026);
    expect(result).toHaveLength(1);
  });
});

describe('GastoPgRepository - porCategoria', () => {
  test('debe retornar gastos agrupados por categoría', async () => {
    db.query.mockResolvedValue({ rows: [{ nombre: 'Comida', total: '300000' }] });
    const result = await repo.porCategoria(1, 5, 2026);
    expect(result).toHaveLength(1);
  });
});

describe('GastoPgRepository - comparacionMensual', () => {
  test('debe retornar comparación de los últimos meses', async () => {
    db.query.mockResolvedValue({ rows: [{ mes: 4, anio: 2026, gastos: '1000000', ingresos: '2000000' }] });
    const result = await repo.comparacionMensual(1);
    expect(result).toHaveLength(1);
  });
});
