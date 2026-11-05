// infrastructure/adapters/out/export/pdf.exporter.js
// Adaptador de SALIDA — genera el reporte en PDF (A4) con pdfkit.
// Usa la fuente Helvetica incluida en PDF (soporta tildes y ñ; no emojis).

const PDFDocument = require('pdfkit');
const ReporteExporterPort = require('../../../../domain/ports/reporte-exporter.port');
const { getT } = require('../../../i18n/i18n');
const { fechaDia, fechaHora, pesos } = require('../../../i18n/formato');

const VERDE   = '#1F5C2E';
const GRIS    = '#666666';
const LINEA   = '#E0E0E0';
const ZEBRA   = '#F4F8F4';
const C_ING   = '#2E7D32';
const C_GAS   = '#D32F2F';
const C_AHO   = '#1565C0';

const M  = 40;                 // margen
const AN = 595.28 - M * 2;     // ancho útil (A4)

const COLOR_TIPO = { gasto: C_GAS, ingreso: C_ING, ahorro: C_AHO };

const colorHex = (c) => (/^#[0-9a-fA-F]{6}$/.test(c || '') ? c : VERDE);

class PdfExporter extends ReporteExporterPort {
  generar(r) {
    return new Promise((resolve, reject) => {
      const loc = r.locale || 'es';
      const t = getT(loc);
      const peso = (n) => pesos(n, loc);

      const doc = new PDFDocument({
        size: 'A4',
        margin: M,
        bufferPages: true,
        info: {
          Title:  `${t('title')} ${r.periodo.nombreMes} ${r.periodo.anio}`,
          Author: 'FinanSys',
        },
      });

      const partes = [];
      doc.on('data', (p) => partes.push(p));
      doc.on('end', () => resolve(Buffer.concat(partes)));
      doc.on('error', reject);

      const limiteY = () => doc.page.height - 60;

      const seccion = (texto) => {
        if (doc.y + 60 > limiteY()) doc.addPage();
        doc.moveDown(0.8);
        doc.font('Helvetica-Bold').fontSize(13).fillColor(VERDE).text(texto, M, doc.y);
        const y = doc.y + 3;
        doc.moveTo(M, y).lineTo(M + AN, y).lineWidth(1).strokeColor(VERDE).stroke();
        doc.y = y + 10;
      };

      // ── Encabezado ──
      doc.rect(0, 0, doc.page.width, 92).fill(VERDE);
      doc.font('Helvetica-Bold').fontSize(24).fillColor('#FFFFFF').text('FinanSys', M, 24);
      doc.font('Helvetica').fontSize(12).fillColor('#E8F5E9')
         .text(t('titleOf', { mes: r.periodo.nombreMes, anio: r.periodo.anio }), M, 54);
      doc.font('Helvetica-Bold').fontSize(10).fillColor('#FFFFFF')
         .text(r.usuario.nombre, M, 28, { width: AN, align: 'right', lineBreak: false, ellipsis: true });
      doc.font('Helvetica').fontSize(9).fillColor('#E8F5E9')
         .text(r.usuario.email, M, 44, { width: AN, align: 'right', lineBreak: false, ellipsis: true });
      doc.y = 112;

      // ── Resumen (4 tarjetas) ──
      const tarjetas = [
        [t('summary.income'), r.resumen.ingresos, C_ING],
        [t('summary.expenses'), r.resumen.gastos, C_GAS],
        [t('summary.savings'), r.resumen.ahorro, C_AHO],
        [t('summary.balance'), r.resumen.balance,  r.resumen.balance >= 0 ? C_ING : C_GAS],
      ];
      const gap = 10;
      const w = (AN - gap * 3) / 4;
      const y0 = doc.y;
      tarjetas.forEach(([etiqueta, valor, color], i) => {
        const x = M + i * (w + gap);
        doc.roundedRect(x, y0, w, 58, 8).lineWidth(1).fillAndStroke('#FFFFFF', LINEA);
        doc.rect(x, y0 + 10, 3, 38).fill(color);
        doc.font('Helvetica').fontSize(9).fillColor(GRIS).text(etiqueta, x + 12, y0 + 12, { width: w - 16, lineBreak: false });
        doc.font('Helvetica-Bold').fontSize(13).fillColor(color).text(peso(valor), x + 12, y0 + 30, { width: w - 16, lineBreak: false });
      });
      doc.y = y0 + 58;

      // ── Gastos por categoría ──
      seccion(t('sections.byCategory'));
      if (r.categorias.length === 0) {
        doc.font('Helvetica').fontSize(10).fillColor(GRIS).text(t('empty.noExpenses'), M, doc.y);
      } else {
        const maxPct = Math.max(...r.categorias.map((c) => c.porcentaje));
        r.categorias.forEach((c) => {
          if (doc.y + 22 > limiteY()) doc.addPage();
          const y = doc.y;
          doc.font('Helvetica').fontSize(10).fillColor('#1A1A1A')
             .text(c.nombre, M, y + 3, { width: 170, lineBreak: false, ellipsis: true });
          const anchoBarra = 170;
          doc.roundedRect(M + 180, y + 4, anchoBarra, 9, 4).fill('#EEEEEE');
          doc.roundedRect(M + 180, y + 4, Math.max(3, anchoBarra * (c.porcentaje / maxPct)), 9, 4).fill(colorHex(c.color));
          doc.font('Helvetica').fontSize(9).fillColor(GRIS)
             .text(`${c.porcentaje.toFixed(1)}%`, M + 360, y + 4, { width: 40, align: 'right', lineBreak: false });
          doc.font('Helvetica-Bold').fontSize(10).fillColor('#1A1A1A')
             .text(peso(c.total), M + 405, y + 3, { width: AN - 405, align: 'right', lineBreak: false });
          doc.y = y + 21;
        });
      }

      // ── Comparación 6 meses ──
      seccion(t('sections.comparison'));
      if (r.comparacion.length === 0) {
        doc.font('Helvetica').fontSize(10).fillColor(GRIS).text(t('empty.noComparison'), M, doc.y);
      } else {
        const cols = [
          { t: t('columns.month'), x: M,       w: 170, a: 'left'  },
          { t: t('columns.income'), x: M + 170, w: 115, a: 'right' },
          { t: t('columns.expenses'), x: M + 285, w: 115, a: 'right' },
          { t: t('columns.balance'), x: M + 400, w: AN - 400, a: 'right' },
        ];
        const yh = doc.y;
        doc.rect(M, yh, AN, 20).fill(VERDE);
        cols.forEach((c) => doc.font('Helvetica-Bold').fontSize(9).fillColor('#FFFFFF')
          .text(c.t, c.x + 6, yh + 6, { width: c.w - 12, align: c.a, lineBreak: false }));
        doc.y = yh + 20;
        r.comparacion.forEach((c, i) => {
          if (doc.y + 20 > limiteY()) doc.addPage();
          const y = doc.y;
          if (i % 2 === 0) doc.rect(M, y, AN, 20).fill(ZEBRA);
          const vals = [c.etiqueta, peso(c.ingresos), peso(c.gastos), peso(c.balance)];
          const colores = ['#1A1A1A', C_ING, C_GAS, c.balance >= 0 ? C_ING : C_GAS];
          cols.forEach((col, k) => doc.font(k === 3 ? 'Helvetica-Bold' : 'Helvetica').fontSize(9).fillColor(colores[k])
            .text(vals[k], col.x + 6, y + 6, { width: col.w - 12, align: col.a, lineBreak: false }));
          doc.y = y + 20;
        });
      }

      // ── Movimientos ──
      seccion(t('sections.movements', { count: r.movimientos.length }));
      if (r.movimientos.length === 0) {
        doc.font('Helvetica').fontSize(10).fillColor(GRIS).text(t('empty.noMovements'), M, doc.y);
      } else {
        const cols = [
          { t: t('columns.date'), x: M,       w: 62,  a: 'left'  },
          { t: t('columns.type'), x: M + 62,  w: 55,  a: 'left'  },
          { t: t('columns.category'), x: M + 117, w: 115, a: 'left'  },
          { t: t('columns.description'), x: M + 232, w: 175, a: 'left'  },
          { t: t('columns.amount'), x: M + 407, w: AN - 407, a: 'right' },
        ];
        const encabezado = () => {
          const yh = doc.y;
          doc.rect(M, yh, AN, 20).fill(VERDE);
          cols.forEach((c) => doc.font('Helvetica-Bold').fontSize(9).fillColor('#FFFFFF')
            .text(c.t, c.x + 5, yh + 6, { width: c.w - 10, align: c.a, lineBreak: false }));
          doc.y = yh + 20;
        };
        encabezado();
        r.movimientos.forEach((m, i) => {
          if (doc.y + 18 > limiteY()) { doc.addPage(); doc.y = M; encabezado(); }
          const y = doc.y;
          if (i % 2 === 0) doc.rect(M, y, AN, 18).fill(ZEBRA);
          const signo = m.tipo === 'gasto' ? '-' : m.tipo === 'ingreso' ? '+' : '';
          const vals = [fechaDia(m.fecha, loc), t(`types.${m.tipo}`, { defaultValue: m.tipo }), m.categoria || '', m.descripcion, `${signo}${peso(m.monto)}`];
          cols.forEach((c, k) => {
            const color = k === 1 || k === 4 ? (COLOR_TIPO[m.tipo] || '#1A1A1A') : '#1A1A1A';
            doc.font(k === 4 ? 'Helvetica-Bold' : 'Helvetica').fontSize(8.5).fillColor(color)
               .text(vals[k], c.x + 5, y + 5, { width: c.w - 10, align: c.a, lineBreak: false, ellipsis: true });
          });
          doc.y = y + 18;
        });
        if (r.truncado) {
          doc.moveDown(0.5).font('Helvetica-Oblique').fontSize(8).fillColor(GRIS)
             .text(t('truncated', { limit: loc === 'en' ? '5,000' : '5.000' }), M, doc.y);
        }
      }

      // ── Pie de página en todas las hojas ──
      const rango = doc.bufferedPageRange();
      for (let i = rango.start; i < rango.start + rango.count; i++) {
        doc.switchToPage(i);
        const margenInf = doc.page.margins.bottom;
        doc.page.margins.bottom = 0; // evita que pdfkit cree una hoja nueva al escribir el pie
        const y = doc.page.height - 32;
        doc.moveTo(M, y - 6).lineTo(M + AN, y - 6).lineWidth(0.5).strokeColor(LINEA).stroke();
        doc.font('Helvetica').fontSize(8).fillColor(GRIS)
           .text(t('footer.generated', { fecha: fechaHora(r.generadoEn, loc) }), M, y, { width: AN / 2, align: 'left', lineBreak: false });
        doc.text(t('footer.page', { n: i - rango.start + 1, total: rango.count }), M + AN / 2, y, { width: AN / 2, align: 'right', lineBreak: false });
        doc.page.margins.bottom = margenInf;
      }

      doc.end();
    });
  }
}

module.exports = PdfExporter;