// src/__tests__/estadisticas.test.js
const {
  normalizarDias, armarEstadisticas, MINUTOS_INACTIVIDAD_SESION,
} = require('../domain/services/estadisticas');
const { EstadisticasAdminUseCase } = require('../application/use-cases/estadisticas-admin.usecase');

describe('normalizarDias', () => {
  test.each([[7, 7], ['30', 30], [90, 90]])('acepta %p', (entrada, esperado) => {
    expect(normalizarDias(entrada)).toBe(esperado);
  });

  test.each([[undefined], [null], [''], ['abc'], [15], [-7], [365]])(
    'usa 30 si el valor no es válido (%p)',
    (entrada) => { expect(normalizarDias(entrada)).toBe(30); }
  );
});

describe('armarEstadisticas', () => {
  test('convierte textos de PostgreSQL en números y redondea minutos', () => {
    const r = armarEstadisticas({
      dias: 30,
      semanas: [{ semana: '2026-11-23', total: '2' }],
      actividad: [{ dia: '2026-11-26', peticiones: '5', errores: '1', usuarios_activos: '1' }],
      movimientos: { total: '3', gastos: '2', ingresos: '1', monto_gastos: '150.50', monto_ingresos: '1000' },
      categorias: [{ nombre: 'Comida', icono: null, movimientos: '2', monto: '150' }],
      sesiones: { total: '3', medibles: '2', promedio_min: '5.04' },
      porUsuario: [{ uid: '1', username: 'ana', sesiones: '2', minutos_total: '6.26', promedio_min: '6.26' }],
    });

    expect(r.usuarios_por_semana[0].total).toBe(2);
    expect(r.actividad_por_dia[0]).toEqual({ dia: '2026-11-26', peticiones: 5, errores: 1, usuarios_activos: 1 });
    expect(r.movimientos.monto_gastos).toBe(150.5);
    expect(r.categorias_top[0].icono).toBe('');
    expect(r.sesiones.promedio_min).toBe(5);
    expect(r.sesion_por_usuario[0].minutos_total).toBe(6.3);
    expect(r.minutos_inactividad_sesion).toBe(MINUTOS_INACTIVIDAD_SESION);
  });

  test('con datos vacíos nunca devuelve null', () => {
    const r = armarEstadisticas({ dias: 7 });
    expect(r.usuarios_por_semana).toEqual([]);
    expect(r.movimientos.total).toBe(0);
    expect(r.sesiones).toEqual({ total: 0, medibles: 0, promedio_min: 0 });
  });
});

describe('EstadisticasAdminUseCase', () => {
  test('normaliza el rango y pasa los minutos de inactividad al repositorio', async () => {
    const repo = { obtener: jest.fn().mockResolvedValue({}) };
    const r = await new EstadisticasAdminUseCase(repo).execute({ dias: '999' });

    expect(repo.obtener).toHaveBeenCalledWith(30, MINUTOS_INACTIVIDAD_SESION);
    expect(r.dias).toBe(30);
  });

  test('usa el rango pedido si es válido', async () => {
    const repo = { obtener: jest.fn().mockResolvedValue({}) };
    await new EstadisticasAdminUseCase(repo).execute({ dias: '90' });
    expect(repo.obtener).toHaveBeenCalledWith(90, MINUTOS_INACTIVIDAD_SESION);
  });
});