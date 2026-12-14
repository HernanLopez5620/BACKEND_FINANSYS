// infrastructure/adapters/out/export/estadisticas-pdf.exporter.js
// Adaptador de SALIDA — estadísticas del administrador en PDF (A4) con pdfkit.
// Fuente Helvetica (incluye tildes y ñ; no emojis). Las gráficas van como imágenes.

const PDFDocument = require('pdfkit');
const { diaMes, fechaCompleta, numero, dinero } = require('./estadisticas-textos');

const VERDE = '#1F5C2E';
const GRIS  = '#666666';
const LINEA = '#E0E0E0';
const ZEBRA = '#F4F8F4';

const M  = 40;
const AN = 595.28 - M * 2;

const dd = (n) => String(n).padStart(2, '0');
const fechaHora = (d) =>
  `${dd(d.getDate())}/${dd(d.getMonth() + 1)}/${d.getFullYear()} ${dd(d.getHours())}:${dd(d.getMinutes())}`;

class EstadisticasPdfExporter {
  generar({ est, graficos, t, generadoEn }) {
    return new Promise((resolve, reject) => {
      const doc = new PDFDocument({
        size: 'A4', margin: M, bufferPages: true,
        info: { Title: `${t.titulo} · ${t.ultimosDias(est.dias)}`, Author: 'FinanSys' },
      });
      const partes = [];
      doc.on('data', (p) => partes.push(p));
      doc.on('end', () => resolve(Buffer.concat(partes)));
      doc.on('error', reject);

      const limiteY = () => doc.page.height - 60;
      const asegurar = (alto) => { if (doc.y + alto > limiteY()) doc.addPage(); };

      // ── Encabezado ──
      doc.font('Helvetica-Bold').fontSize(20).fillColor(VERDE).text(t.titulo, M, M);
      doc.font('Helvetica').fontSize(10).fillColor(GRIS)
        .text(`${t.ultimosDias(est.dias)}  ·  ${t.generado}: ${fechaHora(generadoEn)}`);
      doc.moveTo(M, doc.y + 6).lineTo(M + AN, doc.y + 6).strokeColor(VERDE).lineWidth(1.5).stroke();
      doc.moveDown(1);

      // ── Indicadores (tarjetas 3 x 2) ──
      const sumaPet = est.actividad_por_dia.reduce((a, d) => a + d.peticiones, 0);
      const sumaErr = est.actividad_por_dia.reduce((a, d) => a + d.errores, 0);
      const nuevos  = est.usuarios_por_semana.reduce((a, s) => a + s.total, 0);
      const tarjetas = [
        [t.kpiUsuariosNuevos, numero(nuevos, t)],
        [t.kpiPeticiones,     numero(sumaPet, t)],
        [t.kpiErrores,        `${numero(sumaErr, t)}  (${sumaPet > 0 ? numero((sumaErr / sumaPet) * 100, t, 1) : '0'} %)`],
        [t.kpiMovimientos,    numero(est.movimientos.total, t)],
        [t.kpiSesiones,       numero(est.sesiones.total, t)],
        [t.kpiSesionPromedio, numero(est.sesiones.promedio_min, t, 1)],
      ];
      const gap = 10;
      const ancho = (AN - gap * 2) / 3;
      const alto = 52;
      let y0 = doc.y;
      tarjetas.forEach(([etiqueta, valor], i) => {
        const x = M + (i % 3) * (ancho + gap);
        const y = y0 + Math.floor(i / 3) * (alto + gap);
        doc.roundedRect(x, y, ancho, alto, 6).fillAndStroke(ZEBRA, LINEA);
        doc.font('Helvetica').fontSize(8.5).fillColor(GRIS).text(etiqueta, x + 10, y + 9, { width: ancho - 20, height: 12, ellipsis: true });
        doc.font('Helvetica-Bold').fontSize(15).fillColor(VERDE).text(valor, x + 10, y + 26, { width: ancho - 20 });
      });
      doc.y = y0 + 2 * (alto + gap);
      doc.x = M;

      // Montos de movimientos
      doc.font('Helvetica').fontSize(9.5).fillColor('#333333')
        .text(`${t.kpiMontoGastos}: ${dinero(est.movimientos.monto_gastos, t)}   ·   ${t.kpiMontoIngresos}: ${dinero(est.movimientos.monto_ingresos, t)}`, M, doc.y);
      doc.moveDown(0.3);
      doc.font('Helvetica-Oblique').fontSize(8).fillColor(GRIS)
        .text(t.notaSesion(est.minutos_inactividad_sesion), M, doc.y, { width: AN });
      doc.moveDown(0.8);

      // ── Gráficas (dos por página) ──
      const altoImg = (AN * graficos[0].alto) / graficos[0].ancho;   // ≈ 229 pt
      graficos.forEach((g) => {
        asegurar(altoImg + 12);
        const y = doc.y;
        doc.image(g.png, M, y, { width: AN });
        doc.y = y + altoImg + 10;
        doc.x = M;
      });

      // ── Tablas ──
      const tabla = (tituloTxt, cols, filas) => {
        asegurar(70);
        doc.moveDown(0.6);
        doc.font('Helvetica-Bold').fontSize(12).fillColor(VERDE).text(tituloTxt, M, doc.y);
        doc.moveDown(0.3);
        const anchos = cols.map((c) => c.w * AN);
        const fila = (celdas, estilo) => {
          asegurar(20);
          const y = doc.y;
          if (estilo === 'head') doc.rect(M, y, AN, 18).fill(VERDE);
          else if (estilo === 'zebra') doc.rect(M, y, AN, 18).fill(ZEBRA);
          let x = M;
          celdas.forEach((c, i) => {
            doc.font(estilo === 'head' || estilo === 'total' ? 'Helvetica-Bold' : 'Helvetica')
              .fontSize(9).fillColor(estilo === 'head' ? '#FFFFFF' : '#222222')
              .text(String(c), x + 5, y + 5, { width: anchos[i] - 10, align: cols[i].align || 'left', lineBreak: false, ellipsis: true });
            x += anchos[i];
          });
          doc.y = y + 18;
          doc.x = M;
        };
        fila(cols.map((c) => c.h), 'head');
        if (!filas.length) { fila([t.sinDatos, ...cols.slice(1).map(() => '')], 'zebra'); return; }
        filas.forEach((f, i) => fila(f, f.__total ? 'total' : i % 2 ? 'zebra' : 'normal'));
      };

      const cats = est.categorias_top;
      const filasCat = cats.map((c) => [c.nombre, numero(c.movimientos, t), dinero(c.monto, t)]);
      tabla(t.hCategorias, [
        { h: t.categoria, w: 0.5 },
        { h: t.movimientos, w: 0.2, align: 'right' },
        { h: t.monto, w: 0.3, align: 'right' },
      ], filasCat);

      const ses = est.sesion_por_usuario;
      const filasSes = ses.map((s) => [s.username, numero(s.sesiones, t), numero(s.minutos_total, t, 1), numero(s.promedio_min, t, 1)]);
      if (ses.length) {
        const tot = ['', '', '', ''];
        tot[0] = t.promedio;
        tot[3] = numero(est.sesiones.promedio_min, t, 1);
        tot.__total = true;
        filasSes.push(tot);
      }
      tabla(t.hSesiones, [
        { h: t.usuario, w: 0.34 },
        { h: t.sesiones, w: 0.16, align: 'right' },
        { h: t.minTotal, w: 0.24, align: 'right' },
        { h: t.minPromedio, w: 0.26, align: 'right' },
      ], filasSes);

      // ── Pie de página: número de página ──
      const rango = doc.bufferedPageRange();
      for (let i = 0; i < rango.count; i++) {
        doc.switchToPage(rango.start + i);
        // El pie queda dentro del margen inferior: se quita para que pdfkit no abra otra página.
        doc.page.margins.bottom = 0;
        doc.font('Helvetica').fontSize(8).fillColor(GRIS)
          .text(`FinanSys  ·  ${t.pagina(i + 1, rango.count)}`, M, doc.page.height - 36,
            { width: AN, align: 'center', lineBreak: false });
      }
      doc.end();
    });
  }
}

module.exports = EstadisticasPdfExporter;