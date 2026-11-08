// domain/services/recurrencia.js
// Lógica pura de fechas para gastos recurrentes. Trabaja con textos 'YYYY-MM-DD'
// (sin zona horaria) para que el resultado no cambie según el servidor.

const FRECUENCIAS = ['semanal', 'mensual', 'anual'];

const esFechaValida = (s) => {
  if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const [y, m, d] = s.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
};

const aTexto = (y, m, d) =>
  `${String(y).padStart(4, '0')}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;

const diasDelMes = (y, m) => new Date(Date.UTC(y, m, 0)).getUTCDate(); // m: 1-12

/**
 * Fecha de la ocurrencia número `n` (0 = la fecha de inicio).
 * Se calcula siempre desde el inicio (no encadenando) para que el día 31
 * no "se quede" en 28 después de pasar por febrero.
 */
const ocurrencia = (inicio, frecuencia, n) => {
  const [y, m, d] = inicio.split('-').map(Number);
  if (frecuencia === 'semanal') {
    const dt = new Date(Date.UTC(y, m - 1, d + 7 * n));
    return aTexto(dt.getUTCFullYear(), dt.getUTCMonth() + 1, dt.getUTCDate());
  }
  if (frecuencia === 'mensual') {
    const total = (m - 1) + n;
    const yy = y + Math.floor(total / 12);
    const mm = (total % 12) + 1;
    return aTexto(yy, mm, Math.min(d, diasDelMes(yy, mm)));
  }
  if (frecuencia === 'anual') {
    const yy = y + n;
    return aTexto(yy, m, Math.min(d, diasDelMes(yy, m)));
  }
  throw new Error('Frecuencia no soportada');
};

/** Primera ocurrencia estrictamente posterior a `despuesDe` (o igual a inicio si despuesDe es null). */
const siguiente = (inicio, frecuencia, despuesDe) => {
  let n = 0;
  let f = inicio;
  while (despuesDe && f <= despuesDe) f = ocurrencia(inicio, frecuencia, ++n);
  return f;
};

/**
 * Ocurrencias pendientes: desde `proxima` hasta `hoy` (incluido) y sin pasar de `fin`.
 * `maximo` protege contra reglas antiguas con años de atraso.
 * Devuelve { fechas, proxima } donde `proxima` es la siguiente pendiente (futura).
 */
const pendientes = ({ inicio, frecuencia, proxima, hoy, fin = null, maximo = 60 }) => {
  const fechas = [];
  let f = proxima;
  while (f <= hoy && (!fin || f <= fin) && fechas.length < maximo) {
    fechas.push(f);
    // Se recalcula desde el inicio: buscar la siguiente posterior a f
    f = siguiente(inicio, frecuencia, f);
  }
  return { fechas, proxima: f };
};

module.exports = { FRECUENCIAS, esFechaValida, ocurrencia, siguiente, pendientes };