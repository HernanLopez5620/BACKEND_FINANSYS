const { ocurrencia, siguiente, pendientes, esFechaValida } = require('../domain/services/recurrencia');

describe('recurrencia (fechas)', () => {
  test('mensual: el día 31 cae en fin de mes y no se "queda" en 28', () => {
    expect(ocurrencia('2026-01-31', 'mensual', 1)).toBe('2026-02-28');
    expect(ocurrencia('2026-01-31', 'mensual', 2)).toBe('2026-03-31');
    expect(ocurrencia('2026-01-31', 'mensual', 3)).toBe('2026-04-30');
  });
  test('mensual cruza el año', () => {
    expect(ocurrencia('2026-11-15', 'mensual', 2)).toBe('2027-01-15');
  });
  test('anual: 29 de febrero en año no bisiesto', () => {
    expect(ocurrencia('2024-02-29', 'anual', 1)).toBe('2025-02-28');
    expect(ocurrencia('2024-02-29', 'anual', 4)).toBe('2028-02-29');
  });
  test('semanal suma 7 días', () => {
    expect(ocurrencia('2026-12-28', 'semanal', 1)).toBe('2027-01-04');
  });
  test('siguiente es estrictamente posterior', () => {
    expect(siguiente('2026-01-31', 'mensual', '2026-02-28')).toBe('2026-03-31');
    expect(siguiente('2026-01-31', 'mensual', null)).toBe('2026-01-31');
  });
  test('pendientes hasta hoy, incluyendo hoy', () => {
    const r = pendientes({ inicio: '2026-08-31', frecuencia: 'mensual', proxima: '2026-08-31', hoy: '2026-10-31' });
    expect(r.fechas).toEqual(['2026-08-31', '2026-09-30', '2026-10-31']);
    expect(r.proxima).toBe('2026-11-30');
  });
  test('pendientes respeta la fecha fin', () => {
    const r = pendientes({ inicio: '2026-08-31', frecuencia: 'mensual', proxima: '2026-08-31', hoy: '2026-12-31', fin: '2026-09-30' });
    expect(r.fechas).toEqual(['2026-08-31', '2026-09-30']);
    expect(r.proxima > '2026-09-30').toBe(true);
  });
  test('pendientes limita el atraso máximo', () => {
    const r = pendientes({ inicio: '2020-01-01', frecuencia: 'semanal', proxima: '2020-01-01', hoy: '2026-01-01', maximo: 10 });
    expect(r.fechas).toHaveLength(10);
  });
  test('esFechaValida', () => {
    expect(esFechaValida('2026-02-29')).toBe(false);
    expect(esFechaValida('2028-02-29')).toBe(true);
    expect(esFechaValida('26-1-1')).toBe(false);
    expect(esFechaValida(null)).toBe(false);
  });
});