// src/__tests__/gasto.entity.test.js
const Gasto = require('../domain/entities/gasto.entity');

describe('Gasto Entity', () => {
  const gastoData = {
    id:           1,
    user_id:      1,
    categoria_id: 2,
    monto:        '85000.50',
    descripcion:  'Mercado',
    fecha:        '2026-05-01',
    tipo:         'gasto',
    created_at:   new Date(),
  };

  test('debe crear una entidad Gasto correctamente', () => {
    const gasto = new Gasto(gastoData);

    expect(gasto.id).toBe(1);
    expect(gasto.user_id).toBe(1);
    expect(gasto.categoria_id).toBe(2);
    expect(gasto.descripcion).toBe('Mercado');
    expect(gasto.tipo).toBe('gasto');
  });

  test('debe convertir monto a float', () => {
    const gasto = new Gasto(gastoData);
    expect(gasto.monto).toBe(85000.50);
    expect(typeof gasto.monto).toBe('number');
  });

  test('debe manejar monto como número directamente', () => {
    const gasto = new Gasto({ ...gastoData, monto: 50000 });
    expect(gasto.monto).toBe(50000);
  });
});
