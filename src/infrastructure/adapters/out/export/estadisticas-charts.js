// infrastructure/adapters/out/export/estadisticas-charts.js
// Dibuja las gráficas del dashboard como imágenes PNG (con @napi-rs/canvas),
// para incrustarlas en el PDF y en el Excel.
// Reglas: una serie por gráfica, líneas/barras delgadas, rejilla suave,
// textos en gris oscuro (nunca del color de la serie) y valores solo donde ayudan.

const { createCanvas } = require('@napi-rs/canvas');
const { diaMes, numero } = require('./estadisticas-textos');

const ANCHO = 1000;
const ALTO  = 440;
const ESCALA = 2;                       // 2x para que se vea nítido al ampliar
const FUENTE = 'Arial, Helvetica, "DejaVu Sans", sans-serif';

const COLOR = {
  usuarios:  '#2E7D32',
  actividad: '#1565C0',
  errores:   '#D32F2F',
  categorias:'#2E7D32',
  sesiones:  '#00838F',
  promedio:  '#616161',
  texto:     '#333333',
  suave:     '#777777',
  rejilla:   '#E6E6E6',
  fondo:     '#FFFFFF',
};

// Paso "redondo" para el eje (1, 2, 5, 10, 20, 50…)
function paso(max, marcas = 5) {
  if (max <= 0) return 1;
  const bruto = max / marcas;
  const mag = Math.pow(10, Math.floor(Math.log10(bruto)));
  const f = bruto / mag;
  const base = f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10;
  return base * mag;
}

function lienzo() {
  const canvas = createCanvas(ANCHO * ESCALA, ALTO * ESCALA);
  const ctx = canvas.getContext('2d');
  ctx.scale(ESCALA, ESCALA);
  ctx.fillStyle = COLOR.fondo;
  ctx.fillRect(0, 0, ANCHO, ALTO);
  return { canvas, ctx };
}

function titulo(ctx, texto) {
  ctx.fillStyle = COLOR.texto;
  ctx.font = `bold 20px ${FUENTE}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText(texto, 24, 16);
}

function sinDatos(ctx, texto) {
  ctx.fillStyle = COLOR.suave;
  ctx.font = `16px ${FUENTE}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(texto, ANCHO / 2, ALTO / 2);
}

const recortar = (txt, max) => (String(txt).length > max ? `${String(txt).slice(0, max - 1)}…` : String(txt));

// ── Ejes de un gráfico vertical (barras o líneas) ──
function ejesVerticales(ctx, etiquetas, maxVal, t) {
  const area = { x: 64, y: 62, w: ANCHO - 64 - 28, h: ALTO - 62 - 56 };
  const p = paso(maxVal);
  const tope = Math.max(p, Math.ceil(maxVal / p) * p);

  ctx.font = `13px ${FUENTE}`;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'right';
  for (let v = 0; v <= tope + 1e-9; v += p) {
    const y = area.y + area.h - (v / tope) * area.h;
    ctx.strokeStyle = v === 0 ? '#BDBDBD' : COLOR.rejilla;
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(area.x, y); ctx.lineTo(area.x + area.w, y); ctx.stroke();
    ctx.fillStyle = COLOR.suave;
    ctx.fillText(numero(v, t), area.x - 8, y);
  }

  // Etiquetas del eje X: se muestran como máximo ~12 para que no se pisen.
  const cada = Math.max(1, Math.ceil(etiquetas.length / 12));
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillStyle = COLOR.suave;
  const slot = area.w / etiquetas.length;
  etiquetas.forEach((e, i) => {
    if (i % cada !== 0 && i !== etiquetas.length - 1) return;
    ctx.fillText(e, area.x + slot * i + slot / 2, area.y + area.h + 10);
  });
  return { area, tope, slot };
}

// ── Barras verticales ──
function barras({ tituloTxt, etiquetas, valores, color, textos: t }) {
  const { canvas, ctx } = lienzo();
  titulo(ctx, tituloTxt);
  if (!valores.length || valores.every((v) => v === 0) && valores.length === 0) {
    sinDatos(ctx, t.sinDatos);
    return canvas.toBuffer('image/png');
  }
  const max = Math.max(...valores, 1);
  const { area, tope, slot } = ejesVerticales(ctx, etiquetas, max, t);
  const ancho = Math.min(36, slot * 0.6);
  ctx.fillStyle = color;
  valores.forEach((v, i) => {
    const h = (v / tope) * area.h;
    const x = area.x + slot * i + (slot - ancho) / 2;
    const y = area.y + area.h - h;
    if (h > 0) {
      // Esquinas superiores redondeadas (4 px), base recta sobre el eje.
      const r = Math.min(4, h, ancho / 2);
      ctx.beginPath();
      ctx.moveTo(x, y + h);
      ctx.lineTo(x, y + r);
      ctx.quadraticCurveTo(x, y, x + r, y);
      ctx.lineTo(x + ancho - r, y);
      ctx.quadraticCurveTo(x + ancho, y, x + ancho, y + r);
      ctx.lineTo(x + ancho, y + h);
      ctx.closePath();
      ctx.fill();
    }
    // Valor encima de la barra solo si hay pocas barras.
    if (valores.length <= 14 && v > 0) {
      ctx.fillStyle = COLOR.texto;
      ctx.font = `12px ${FUENTE}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.fillText(numero(v, t), x + ancho / 2, y - 3);
      ctx.fillStyle = color;
    }
  });
  return canvas.toBuffer('image/png');
}

// ── Línea (con puntos solo si son pocos) ──
function linea({ tituloTxt, etiquetas, valores, color, textos: t }) {
  const { canvas, ctx } = lienzo();
  titulo(ctx, tituloTxt);
  if (!valores.length) {
    sinDatos(ctx, t.sinDatos);
    return canvas.toBuffer('image/png');
  }
  const max = Math.max(...valores, 1);
  const { area, tope, slot } = ejesVerticales(ctx, etiquetas, max, t);
  const pts = valores.map((v, i) => ({
    x: area.x + slot * i + slot / 2,
    y: area.y + area.h - (v / tope) * area.h,
  }));

  // Relleno muy suave bajo la línea
  ctx.beginPath();
  ctx.moveTo(pts[0].x, area.y + area.h);
  pts.forEach((p) => ctx.lineTo(p.x, p.y));
  ctx.lineTo(pts[pts.length - 1].x, area.y + area.h);
  ctx.closePath();
  ctx.globalAlpha = 0.12;
  ctx.fillStyle = color;
  ctx.fill();
  ctx.globalAlpha = 1;

  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  pts.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
  ctx.stroke();

  if (pts.length <= 31) {
    pts.forEach((p) => {
      ctx.beginPath();
      ctx.arc(p.x, p.y, 3.5, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = COLOR.fondo;
      ctx.stroke();
    });
  }
  return canvas.toBuffer('image/png');
}

// ── Barras horizontales (categorías, sesiones) con línea de promedio opcional ──
function barrasHorizontales({ tituloTxt, etiquetas, valores, color, promedio, textos: t }) {
  const { canvas, ctx } = lienzo();
  titulo(ctx, tituloTxt);
  if (!valores.length) {
    sinDatos(ctx, t.sinDatos);
    return canvas.toBuffer('image/png');
  }
  const margenIzq = 170;
  const area = { x: margenIzq, y: 62, w: ANCHO - margenIzq - 70, h: ALTO - 62 - 44 };
  const max = Math.max(...valores, promedio || 0, 1);
  const p = paso(max, 4);
  const tope = Math.max(p, Math.ceil(max / p) * p);

  // Rejilla vertical
  ctx.font = `13px ${FUENTE}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  for (let v = 0; v <= tope + 1e-9; v += p) {
    const x = area.x + (v / tope) * area.w;
    ctx.strokeStyle = v === 0 ? '#BDBDBD' : COLOR.rejilla;
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(x, area.y); ctx.lineTo(x, area.y + area.h); ctx.stroke();
    ctx.fillStyle = COLOR.suave;
    ctx.fillText(numero(v, t), x, area.y + area.h + 8);
  }

  const n = valores.length;
  const fila = area.h / n;
  const alto = Math.min(26, fila * 0.62);
  valores.forEach((v, i) => {
    const y = area.y + fila * i + (fila - alto) / 2;
    const w = (v / tope) * area.w;
    ctx.fillStyle = color;
    if (w > 0) {
      const r = Math.min(4, w, alto / 2);
      ctx.beginPath();
      ctx.moveTo(area.x, y);
      ctx.lineTo(area.x + w - r, y);
      ctx.quadraticCurveTo(area.x + w, y, area.x + w, y + r);
      ctx.lineTo(area.x + w, y + alto - r);
      ctx.quadraticCurveTo(area.x + w, y + alto, area.x + w - r, y + alto);
      ctx.lineTo(area.x, y + alto);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = COLOR.texto;
    ctx.font = `13px ${FUENTE}`;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillText(recortar(etiquetas[i], 22), area.x - 10, y + alto / 2);
    ctx.textAlign = 'left';
    ctx.fillText(numero(v, t, v % 1 === 0 ? 0 : 1), area.x + w + 8, y + alto / 2);
  });

  if (promedio && promedio > 0) {
    const x = area.x + (promedio / tope) * area.w;
    ctx.strokeStyle = COLOR.promedio;
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 4]);
    ctx.beginPath(); ctx.moveTo(x, area.y - 6); ctx.lineTo(x, area.y + area.h); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = COLOR.promedio;
    ctx.font = `bold 13px ${FUENTE}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'bottom';
    ctx.fillText(`${t.promedio}: ${numero(promedio, t, 1)}`, x + 6, area.y - 2);
  }
  return canvas.toBuffer('image/png');
}

// Genera las 5 gráficas. Devuelve [{ id, titulo, png, ancho, alto }]
function generarGraficos(est, t) {
  const semanas   = est.usuarios_por_semana || [];
  const actividad = est.actividad_por_dia || [];
  const categorias = (est.categorias_top || []).slice(0, 8);
  const sesiones = (est.sesion_por_usuario || [])
    .slice()
    .sort((a, b) => b.minutos_total - a.minutos_total)
    .slice(0, 10);

  const lista = [
    {
      id: 'usuarios', titulo: t.gUsuarios,
      png: barras({
        tituloTxt: t.gUsuarios, textos: t, color: COLOR.usuarios,
        etiquetas: semanas.map((s) => diaMes(s.semana)),
        valores: semanas.map((s) => s.total),
      }),
    },
    {
      id: 'actividad', titulo: t.gActividad,
      png: linea({
        tituloTxt: t.gActividad, textos: t, color: COLOR.actividad,
        etiquetas: actividad.map((d) => diaMes(d.dia)),
        valores: actividad.map((d) => d.peticiones),
      }),
    },
    {
      id: 'errores', titulo: t.gErrores,
      png: barras({
        tituloTxt: t.gErrores, textos: t, color: COLOR.errores,
        etiquetas: actividad.map((d) => diaMes(d.dia)),
        valores: actividad.map((d) => d.errores),
      }),
    },
    {
      id: 'categorias', titulo: t.gCategorias,
      png: barrasHorizontales({
        tituloTxt: t.gCategorias, textos: t, color: COLOR.categorias,
        etiquetas: categorias.map((c) => c.nombre),
        valores: categorias.map((c) => c.movimientos),
      }),
    },
    {
      id: 'sesiones', titulo: t.gSesiones,
      png: barrasHorizontales({
        tituloTxt: t.gSesiones, textos: t, color: COLOR.sesiones,
        etiquetas: sesiones.map((s) => s.username),
        valores: sesiones.map((s) => s.minutos_total),
        promedio: est.sesiones ? est.sesiones.promedio_min : 0,
      }),
    },
  ];
  return lista.map((g) => ({ ...g, ancho: ANCHO, alto: ALTO }));
}

module.exports = { generarGraficos, ANCHO, ALTO };