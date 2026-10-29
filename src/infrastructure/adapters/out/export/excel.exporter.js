// infrastructure/adapters/out/export/excel.exporter.js
// Adaptador de SALIDA — genera el reporte en Excel (.xlsx) con exceljs.
// Hojas: Resumen, Movimientos, Por categoría y Comparación. Los totales son fórmulas.

const ExcelJS = require('exceljs');
const ReporteExporterPort = require('../../../../domain/ports/reporte-exporter.port');

const VERDE   = 'FF1F5C2E';
const CLARO   = 'FFE8F5E9';
const MONEDA  = '"$"#,##0';
const PORC    = '0.0%';

const TIPOS = { gasto: 'Gasto', ingreso: 'Ingreso', ahorro: 'Ahorro' };

function estilizarEncabezado(fila) {
  fila.eachCell((c) => {
    c.font      = { bold: true, color: { argb: 'FFFFFFFF' } };
    c.fill      = { type: 'pattern', pattern: 'solid', fgColor: { argb: VERDE } };
    c.alignment = { vertical: 'middle', horizontal: 'center' };
  });
  fila.height = 22;
}

function titulo(hoja, texto, columnas) {
  hoja.mergeCells(1, 1, 1, columnas);
  const c = hoja.getCell(1, 1);
  c.value = texto;
  c.font = { bold: true, size: 16, color: { argb: VERDE } };
  hoja.getRow(1).height = 26;
}

class ExcelExporter extends ReporteExporterPort {
  async generar(r) {
    const wb = new ExcelJS.Workbook();
    wb.creator = 'FinanSys';
    wb.created = r.generadoEn;

    const periodo = `${r.periodo.nombreMes} ${r.periodo.anio}`;

    // ── Hoja 1: Resumen ──
    const h1 = wb.addWorksheet('Resumen');
    h1.columns = [{ width: 26 }, { width: 22 }];
    titulo(h1, `FinanSys · Reporte de ${periodo}`, 2);
    h1.getCell('A2').value = 'Usuario';
    h1.getCell('B2').value = `${r.usuario.nombre} (${r.usuario.email})`;
    h1.getCell('A3').value = 'Generado';
    h1.getCell('B3').value = r.generadoEn;
    h1.getCell('B3').numFmt = 'dd/mm/yyyy hh:mm';
    h1.getCell('B3').alignment = { horizontal: 'left' };
    h1.getCell('A2').font = h1.getCell('A3').font = { bold: true };

    const e = h1.getRow(5);
    e.values = ['Concepto', 'Monto'];
    estilizarEncabezado(e);
    h1.addRow(['Ingresos', r.resumen.ingresos]);
    h1.addRow(['Gastos',   r.resumen.gastos]);
    h1.addRow(['Ahorro',   r.resumen.ahorro]);
    const bal = h1.addRow(['Balance (ingresos − gastos)', { formula: 'B6-B7', result: r.resumen.balance }]);
    bal.font = { bold: true };
    bal.eachCell((c) => { c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: CLARO } }; });
    for (let i = 6; i <= 9; i++) h1.getCell(`B${i}`).numFmt = MONEDA;

    // ── Hoja 2: Movimientos ──
    const h2 = wb.addWorksheet('Movimientos');
    h2.columns = [
      { header: 'Fecha',       key: 'fecha',       width: 14 },
      { header: 'Tipo',        key: 'tipo',        width: 12 },
      { header: 'Categoría',   key: 'categoria',   width: 22 },
      { header: 'Descripción', key: 'descripcion', width: 42 },
      { header: 'Monto',       key: 'monto',       width: 18 },
    ];
    estilizarEncabezado(h2.getRow(1));
    r.movimientos.forEach((m) => h2.addRow({
      fecha: m.fecha, tipo: TIPOS[m.tipo] || m.tipo,
      categoria: m.categoria, descripcion: m.descripcion, monto: m.monto,
    }));
    const n2 = r.movimientos.length;
    h2.getColumn('fecha').numFmt = 'dd/mm/yyyy';
    h2.getColumn('monto').numFmt = MONEDA;
    if (n2 > 0) {
      h2.autoFilter = { from: 'A1', to: `E${n2 + 1}` };
      h2.views = [{ state: 'frozen', ySplit: 1 }];
      const t = h2.addRow({ descripcion: 'Total de gastos', monto: { formula: `SUMIF(B2:B${n2 + 1},"Gasto",E2:E${n2 + 1})`, result: r.resumen.gastos } });
      const t2 = h2.addRow({ descripcion: 'Total de ingresos', monto: { formula: `SUMIF(B2:B${n2 + 1},"Ingreso",E2:E${n2 + 1})`, result: r.resumen.ingresos } });
      [t, t2].forEach((f) => { f.font = { bold: true }; f.getCell('monto').numFmt = MONEDA; });
    }

    // ── Hoja 3: Por categoría ──
    const h3 = wb.addWorksheet('Por categoría');
    h3.columns = [
      { header: 'Categoría',   key: 'nombre', width: 28 },
      { header: 'Gasto total', key: 'total',  width: 18 },
      { header: '% del gasto', key: 'pct',    width: 14 },
    ];
    estilizarEncabezado(h3.getRow(1));
    const n3 = r.categorias.length;
    r.categorias.forEach((c, i) => {
      const fila = h3.addRow({
        nombre: c.nombre, total: c.total,
        pct: { formula: `B${i + 2}/SUM($B$2:$B$${n3 + 1})`, result: c.porcentaje / 100 },
      });
      fila.getCell('total').numFmt = MONEDA;
      fila.getCell('pct').numFmt   = PORC;
    });
    if (n3 > 0) {
      const t = h3.addRow({ nombre: 'Total', total: { formula: `SUM(B2:B${n3 + 1})`, result: r.categorias.reduce((s, c) => s + c.total, 0) } });
      t.font = { bold: true };
      t.getCell('total').numFmt = MONEDA;
    } else {
      h3.addRow({ nombre: 'Sin gastos registrados este mes' });
    }

    // ── Hoja 4: Comparación (últimos 6 meses) ──
    const h4 = wb.addWorksheet('Comparación 6 meses');
    h4.columns = [
      { header: 'Mes',       key: 'etiqueta', width: 22 },
      { header: 'Ingresos',  key: 'ingresos', width: 18 },
      { header: 'Gastos',    key: 'gastos',   width: 18 },
      { header: 'Balance',   key: 'balance',  width: 18 },
    ];
    estilizarEncabezado(h4.getRow(1));
    r.comparacion.forEach((c, i) => {
      const fila = h4.addRow({
        etiqueta: c.etiqueta, ingresos: c.ingresos, gastos: c.gastos,
        balance: { formula: `B${i + 2}-C${i + 2}`, result: c.balance },
      });
      ['ingresos', 'gastos', 'balance'].forEach((k) => { fila.getCell(k).numFmt = MONEDA; });
    });
    if (r.comparacion.length === 0) h4.addRow({ etiqueta: 'Sin datos en los últimos 6 meses' });

    return Buffer.from(await wb.xlsx.writeBuffer());
  }
}

module.exports = ExcelExporter;