// domain/services/metas.js
// Cálculos puros de las metas de ahorro. Fechas como texto 'YYYY-MM-DD' (sin zona horaria).

/** Meses (redondeado hacia arriba, mínimo 1) entre `hoy` y `limite`. */
const mesesRestantes = (hoy, limite) => {
  const [y1, m1, d1] = hoy.split('-').map(Number);
  const [y2, m2, d2] = limite.split('-').map(Number);
  let meses = (y2 - y1) * 12 + (m2 - m1);
  if (d2 > d1) meses += 1;
  return Math.max(meses, 1);
};

/**
 * Agrega a la meta sus datos de avance:
 *  porcentaje (0-100), restante, completada, vencida y ahorro mensual sugerido.
 */
const conProgreso = (meta, hoy) => {
  const objetivo = Number(meta.monto_objetivo);
  const ahorrado = Number(meta.ahorrado) || 0;
  const restante = Math.max(objetivo - ahorrado, 0);
  const completada = objetivo > 0 && ahorrado >= objetivo;
  const porcentaje = objetivo > 0 ? Math.min(Math.floor((ahorrado / objetivo) * 100), 100) : 0;
  const limite = meta.fecha_limite || null;
  const vencida = !completada && !!limite && limite < hoy;

  let sugeridoMensual = null;
  if (!completada && limite && !vencida) {
    sugeridoMensual = Math.ceil((restante / mesesRestantes(hoy, limite)) * 100) / 100;
  }
  return {
    ...meta,
    monto_objetivo: objetivo,
    ahorrado,
    restante,
    porcentaje,
    completada,
    vencida,
    sugerido_mensual: sugeridoMensual,
  };
};

module.exports = { mesesRestantes, conProgreso };