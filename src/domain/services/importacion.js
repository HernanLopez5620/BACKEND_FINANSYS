// domain/services/importacion.js
// Lógica pura para importar movimientos desde CSV/Excel: lectura de CSV, reconocimiento de
// encabezados, y validación de fechas, montos, tipos y categorías de cada fila.
const { esFechaValida } = require('./recurrencia');

const MAX_FILAS = 2000;

// ── Utilidades de texto ─────────────────────────────────────────────
const normalizar = (v) =>
  (v ?? '').toString().trim().toLowerCase()
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/\s+/g, ' ');

// ── CSV ─────────────────────────────────────────────────────────────
/** Detecta el separador (coma, punto y coma o tabulador) según la primera línea. */
const detectarSeparador = (texto) => {
  const primera = texto.split(/\r?\n/, 1)[0] || '';
  const cuenta = (c) => (primera.match(new RegExp(c === '\t' ? '\\t' : `\\${c}`, 'g')) || []).length;
  const opciones = [[',', cuenta(',')], [';', cuenta(';')], ['\t', cuenta('\t')]];
  opciones.sort((a, b) => b[1] - a[1]);
  return opciones[0][1] > 0 ? opciones[0][0] : ',';
};

/** Convierte texto CSV en una matriz de filas (soporta comillas, comillas dobles y saltos dentro de comillas). */
const parseCsv = (texto) => {
  const t = texto.replace(/^﻿/, '');
  const sep = detectarSeparador(t);
  const filas = [];
  let fila = [];
  let celda = '';
  let enComillas = false;
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (enComillas) {
      if (c === '"') {
        if (t[i + 1] === '"') { celda += '"'; i++; } else enComillas = false;
      } else celda += c;
    } else if (c === '"') {
      enComillas = true;
    } else if (c === sep) {
      fila.push(celda); celda = '';
    } else if (c === '\n' || c === '\r') {
      if (c === '\r' && t[i + 1] === '\n') i++;
      fila.push(celda); celda = '';
      filas.push(fila); fila = [];
    } else celda += c;
  }
  if (celda !== '' || fila.length) { fila.push(celda); filas.push(fila); }
  return filas;
};

// ── Encabezados ─────────────────────────────────────────────────────
const ALIAS = {
  fecha:       ['fecha', 'date', 'data', 'dia', 'fecha movimiento'],
  monto:       ['monto', 'amount', 'valor', 'importe', 'total'],
  descripcion: ['descripcion', 'description', 'descricao', 'detalle', 'concepto', 'nota', 'notas'],
  categoria:   ['categoria', 'category', 'rubro'],  // 'categoria' también es portugués
  tipo:        ['tipo', 'type'],
};
const OBLIGATORIAS = ['fecha', 'monto'];

/** Devuelve { indices: {fecha: n, ...}, faltan: [...] } a partir de la fila de encabezados. */
const mapearEncabezados = (encabezados) => {
  const indices = {};
  encabezados.forEach((h, i) => {
    const n = normalizar(h);
    for (const [campo, nombres] of Object.entries(ALIAS)) {
      if (indices[campo] === undefined && nombres.includes(n)) indices[campo] = i;
    }
  });
  return { indices, faltan: OBLIGATORIAS.filter((c) => indices[c] === undefined) };
};

// ── Fechas ──────────────────────────────────────────────────────────
const dosDigitos = (n) => String(n).padStart(2, '0');
const aTexto = (y, m, d) => `${String(y).padStart(4, '0')}-${dosDigitos(m)}-${dosDigitos(d)}`;

/** Acepta Date, número de serie de Excel, 'AAAA-MM-DD', 'DD/MM/AAAA' y 'DD-MM-AAAA'. Devuelve 'AAAA-MM-DD' o null. */
const parseFecha = (v) => {
  if (v === null || v === undefined || v === '') return null;
  let texto = null;
  if (v instanceof Date) {
    if (Number.isNaN(v.getTime())) return null;
    texto = aTexto(v.getUTCFullYear(), v.getUTCMonth() + 1, v.getUTCDate());
  } else if (typeof v === 'number') {
    if (v < 20000 || v > 80000) return null; // serie de Excel (aprox. años 1954-2119)
    const d = new Date(Math.round((v - 25569) * 86400 * 1000));
    texto = aTexto(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate());
  } else {
    const s = v.toString().trim().split(/[ T]/)[0];
    let m;
    if ((m = s.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/))) texto = aTexto(+m[1], +m[2], +m[3]);
    else if ((m = s.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})$/))) texto = aTexto(+m[3], +m[2], +m[1]);
  }
  return texto && esFechaValida(texto) ? texto : null;
};

// ── Montos ──────────────────────────────────────────────────────────
/** "$1.234,56", "1,234.56", "1234.56", "-50000", 25000 → número, o null si no es válido. */
const parseMonto = (v) => {
  if (typeof v === 'number') return Number.isFinite(v) ? v : null;
  if (v && typeof v === 'object' && v.result !== undefined) return parseMonto(v.result); // fórmula de Excel
  let s = (v ?? '').toString().trim().replace(/[^\d.,\-]/g, '');
  if (!s || s === '-' ) return null;
  const neg = s.startsWith('-');
  s = s.replace(/-/g, '');
  const tienePunto = s.includes('.');
  const tieneComa = s.includes(',');
  if (tienePunto && tieneComa) {
    // el último separador es el decimal
    const decimal = s.lastIndexOf(',') > s.lastIndexOf('.') ? ',' : '.';
    const miles = decimal === ',' ? '.' : ',';
    s = s.split(miles).join('').replace(decimal, '.');
  } else if (tieneComa) {
    s = /^\d{1,3}(,\d{3})+$/.test(s) ? s.replace(/,/g, '') : s.replace(',', '.');
  } else if (tienePunto && /^\d{1,3}(\.\d{3})+$/.test(s)) {
    s = s.replace(/\./g, '');
  }
  if (!/^\d+(\.\d+)?$/.test(s)) return null;
  const n = Number(s);
  return Number.isFinite(n) ? (neg ? -n : n) : null;
};

// ── Tipo ────────────────────────────────────────────────────────────
const parseTipo = (v) => {
  const n = normalizar(v);
  if (!n) return null; // vacío: se asume gasto
  if (['gasto', 'egreso', 'expense', 'despesa', 'e', 'g'].includes(n)) return 'gasto';
  if (['ingreso', 'income', 'receita', 'i'].includes(n)) return 'ingreso';
  return undefined; // texto que no se entiende
};

// ── Construcción de filas ───────────────────────────────────────────
const textoCelda = (v) => {
  if (v === null || v === undefined) return '';
  if (v instanceof Date) return '';
  if (typeof v === 'object') return (v.text ?? v.result ?? '').toString();
  return v.toString();
};

/**
 * matriz: filas de la hoja (la primera con datos son los encabezados).
 * categorias: [{ id, nombre }]; hoy: 'AAAA-MM-DD'.
 * Devuelve { filas, faltan }. Cada fila: { fila, fecha, monto, descripcion, tipo,
 *   categoria_id, categoria_nombre, errores: [...] } con errores entre
 *   INVALID_DATE, FUTURE_DATE, INVALID_AMOUNT, INVALID_TYPE, UNKNOWN_CATEGORY.
 */
const construirFilas = (matriz, categorias, hoy) => {
  const vacia = (f) => f.every((c) => textoCelda(c).trim() === '' && !(c instanceof Date) && typeof c !== 'number');
  const util = matriz.filter((f) => !vacia(f));
  if (!util.length) return { filas: [], faltan: [] };

  const { indices, faltan } = mapearEncabezados(util[0].map(textoCelda));
  if (faltan.length) return { filas: [], faltan };

  const porNombre = new Map(categorias.map((c) => [normalizar(c.nombre), c]));
  const filas = [];
  util.slice(1).forEach((f, i) => {
    const celda = (campo) => (indices[campo] === undefined ? undefined : f[indices[campo]]);
    const errores = [];

    const fecha = parseFecha(celda('fecha'));
    if (!fecha) errores.push('INVALID_DATE');
    else if (fecha > hoy) errores.push('FUTURE_DATE');

    let monto = parseMonto(celda('monto'));
    if (monto === null || monto === 0) { errores.push('INVALID_AMOUNT'); monto = null; }

    let tipo = parseTipo(celda('tipo'));
    if (tipo === undefined) { errores.push('INVALID_TYPE'); tipo = 'gasto'; }
    if (tipo === null) tipo = 'gasto'; // sin columna tipo (o vacía): se asume gasto
    if (monto !== null) monto = Math.round(Math.abs(monto) * 100) / 100;

    const nombreCat = textoCelda(celda('categoria')).trim();
    const cat = nombreCat ? porNombre.get(normalizar(nombreCat)) : undefined;
    if (!cat) errores.push('UNKNOWN_CATEGORY');

    filas.push({
      fila: matriz.indexOf(f) + 1, // número de fila en el archivo original (1 = encabezados)
      fecha, monto,
      descripcion: textoCelda(celda('descripcion')).trim().slice(0, 255),
      tipo,
      categoria_id: cat ? cat.id : null,
      categoria_nombre: cat ? cat.nombre : nombreCat,
      errores,
    });
  });
  return { filas, faltan: [] };
};

const claveDuplicado = (f) =>
  [f.fecha, Number(f.monto).toFixed(2), f.tipo, String(f.categoria_id), (f.descripcion || '').toLowerCase()].join('|');

module.exports = {
  MAX_FILAS, normalizar, parseCsv, mapearEncabezados, parseFecha, parseMonto, parseTipo,
  construirFilas, claveDuplicado,
};