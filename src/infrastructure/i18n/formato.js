// infrastructure/i18n/formato.js
// Meses, fechas y montos según el idioma del reporte (es | en | pt).
// Las fechas de los movimientos son DATE sin hora: el caso de uso las normaliza a
// medianoche UTC, por eso aquí se leen con getUTC*.

const { normalizarLocale } = require('./i18n');

const dd = (n) => String(n).padStart(2, '0');

// Nombre del mes con inicial mayúscula: "Octubre" / "October"
function nombreMes(mes, locale) {
  const l = normalizarLocale(locale);
  const nombre = new Intl.DateTimeFormat(l, { month: 'long', timeZone: 'UTC' })
    .format(new Date(Date.UTC(2000, mes - 1, 1)));
  return nombre.charAt(0).toUpperCase() + nombre.slice(1);
}

// es y pt: 05/10/2026   en: 10/05/2026
function fechaDia(d, locale) {
  const f = new Date(d);
  const dia = dd(f.getUTCDate()), mes = dd(f.getUTCMonth() + 1), anio = f.getUTCFullYear();
  return normalizarLocale(locale) === 'en' ? `${mes}/${dia}/${anio}` : `${dia}/${mes}/${anio}`;
}

// Fecha y hora de generación, en la hora local del servidor
function fechaHora(d, locale) {
  const dia = dd(d.getDate()), mes = dd(d.getMonth() + 1), anio = d.getFullYear();
  const hora = `${dd(d.getHours())}:${dd(d.getMinutes())}`;
  return normalizarLocale(locale) === 'en' ? `${mes}/${dia}/${anio} ${hora}` : `${dia}/${mes}/${anio} ${hora}`;
}

// es y pt: $ 1.234.567   en: $ 1,234,567   (pesos, sin decimales)
function pesos(n, locale) {
  const sep = normalizarLocale(locale) === 'en' ? ',' : '.';
  const v = Math.round(Math.abs(n)).toString().replace(/\B(?=(\d{3})+(?!\d))/g, sep);
  return `${n < 0 ? '-' : ''}$ ${v}`;
}

module.exports = { nombreMes, fechaDia, fechaHora, pesos };