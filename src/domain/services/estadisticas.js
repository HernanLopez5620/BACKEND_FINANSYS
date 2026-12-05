// domain/services/estadisticas.js
// Reglas puras del dashboard estadístico del administrador (sin base de datos).

// Rangos permitidos para las gráficas, en días.
const RANGOS_VALIDOS = [7, 30, 90];
const RANGO_POR_DEFECTO = 30;

// Si un usuario pasa más de estos minutos sin hacer nada, la siguiente
// actividad se cuenta como una sesión nueva.
const MINUTOS_INACTIVIDAD_SESION = 10;

function normalizarDias(valor) {
  const n = parseInt(valor, 10);
  return RANGOS_VALIDOS.includes(n) ? n : RANGO_POR_DEFECTO;
}

const aNumero = (v) => (v === null || v === undefined ? 0 : Number(v));
const redondear1 = (v) => Math.round(aNumero(v) * 10) / 10;

// Convierte las filas que devuelve PostgreSQL (texto/bigint) en números listos
// para JSON, y rellena lo que falte para que el front nunca reciba null.
function armarEstadisticas({ dias, semanas, actividad, movimientos, categorias, sesiones, porUsuario }) {
  return {
    dias,
    minutos_inactividad_sesion: MINUTOS_INACTIVIDAD_SESION,
    usuarios_por_semana: (semanas || []).map((r) => ({
      semana: r.semana,
      total: aNumero(r.total),
    })),
    actividad_por_dia: (actividad || []).map((r) => ({
      dia: r.dia,
      peticiones: aNumero(r.peticiones),
      errores: aNumero(r.errores),
      usuarios_activos: aNumero(r.usuarios_activos),
    })),
    movimientos: {
      total: aNumero(movimientos?.total),
      gastos: aNumero(movimientos?.gastos),
      ingresos: aNumero(movimientos?.ingresos),
      monto_gastos: aNumero(movimientos?.monto_gastos),
      monto_ingresos: aNumero(movimientos?.monto_ingresos),
    },
    categorias_top: (categorias || []).map((r) => ({
      nombre: r.nombre,
      icono: r.icono || '',
      movimientos: aNumero(r.movimientos),
      monto: aNumero(r.monto),
    })),
    sesiones: {
      total: aNumero(sesiones?.total),
      medibles: aNumero(sesiones?.medibles),
      promedio_min: redondear1(sesiones?.promedio_min),
    },
    sesion_por_usuario: (porUsuario || []).map((r) => ({
      uid: aNumero(r.uid),
      username: r.username,
      sesiones: aNumero(r.sesiones),
      minutos_total: redondear1(r.minutos_total),
      promedio_min: redondear1(r.promedio_min),
    })),
  };
}

module.exports = {
  RANGOS_VALIDOS, RANGO_POR_DEFECTO, MINUTOS_INACTIVIDAD_SESION,
  normalizarDias, armarEstadisticas,
};