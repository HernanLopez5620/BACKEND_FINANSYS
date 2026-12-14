// infrastructure/adapters/out/export/estadisticas-excel.exporter.js
// Adaptador de SALIDA — estadísticas del administrador en Excel (.xlsx) con exceljs.
// Hojas: Resumen · Gráficas (imágenes PNG) · una hoja de datos por gráfica.
// Los totales y promedios son fórmulas.

const ExcelJS = require('exceljs');
const { diaMes, fechaCompleta, numero } = require('./estadisticas-textos');

const VERDE  = 'FF1F5C2E';
const CLARO  = 'FFE8F5E9';
const ENTERO = '#,##0';
const UNO    = '#,##0.0';
const PORC   = '0.0%';

function encabezado(fila) {
  fila.eachCell((c) => {
    c.font      = { bold: true, color: { argb: 'FFFFFFFF' } };
    c.fill      = { type: 'pattern', pattern: 'solid', fgColor: { argb: VERDE } };
    c.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
  });
  fila.height = 24;
}

function titulo(hoja, texto, columnas) {
  hoja.mergeCells(1, 1, 1, columnas);
  const c = hoja.getCell(1, 1);
  c.value = texto;
  c.font = { bold: true, size: 16, color: { argb: VERDE } };
  hoja.getRow(1).height = 26;
}

function filaTotal(fila) {
  fila.font = { bold: true };
  fila.eachCell((c) => { c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: CLARO } }; });
}

class EstadisticasExcelExporter {
  /**
   * @param {object} est       estadísticas (salida de armarEstadisticas)
   * @param {Array}  graficos  [{ id, titulo, png, ancho, alto }]
   * @param {object} t         textos del idioma
   * @param {Date}   generadoEn
   */
  async generar({ est, graficos, t, generadoEn }) {
    const wb = new ExcelJS.Workbook();
    wb.creator = 'FinanSys';
    wb.created = generadoEn;

    const semanas   = est.usuarios_por_semana;
    const actividad = est.actividad_por_dia;
    const cats      = est.categorias_top;
    const ses       = est.sesion_por_usuario;

    // ── Hojas de datos primero en memoria (para saber las celdas que usa el resumen) ──
    // Se crean en el orden final al final; aquí solo se arman las de datos.
    const hResumen  = wb.addWorksheet(t.resumen);
    const hGraficas = wb.addWorksheet(t.graficas);
    const hUsu      = wb.addWorksheet(t.hUsuarios);
    const hAct      = wb.addWorksheet(t.hActividad);
    const hCat      = wb.addWorksheet(t.hCategorias);
    const hSes      = wb.addWorksheet(t.hSesiones);

    // ── Usuarios por semana ──
    hUsu.columns = [{ key: 'semana', width: 20 }, { key: 'total', width: 18 }];
    hUsu.addRow([t.semana, t.nuevos]);
    encabezado(hUsu.getRow(1));
    semanas.forEach((s) => hUsu.addRow([fechaCompleta(s.semana), s.total]));
    const nU = semanas.length;
    const totU = hUsu.addRow([t.total, nU ? { formula: `SUM(B2:B${nU + 1})`, result: semanas.reduce((a, s) => a + s.total, 0) } : 0]);
    filaTotal(totU);
    hUsu.getColumn(2).numFmt = ENTERO;

    // ── Actividad por día ──
    hAct.columns = [{ width: 14 }, { width: 16 }, { width: 14 }, { width: 18 }];
    hAct.addRow([t.dia, t.peticiones, t.errores, t.activos]);
    encabezado(hAct.getRow(1));
    actividad.forEach((d) => hAct.addRow([fechaCompleta(d.dia), d.peticiones, d.errores, d.usuarios_activos]));
    const nA = actividad.length;
    const sumaPet = actividad.reduce((a, d) => a + d.peticiones, 0);
    const sumaErr = actividad.reduce((a, d) => a + d.errores, 0);
    const totA = hAct.addRow([
      t.total,
      nA ? { formula: `SUM(B2:B${nA + 1})`, result: sumaPet } : 0,
      nA ? { formula: `SUM(C2:C${nA + 1})`, result: sumaErr } : 0,
      '',
    ]);
    filaTotal(totA);
    hAct.getColumn(2).numFmt = ENTERO;
    hAct.getColumn(3).numFmt = ENTERO;
    hAct.getColumn(4).numFmt = ENTERO;
    if (nA) hAct.views = [{ state: 'frozen', ySplit: 1 }];

    // ── Categorías ──
    hCat.columns = [{ width: 30 }, { width: 16 }, { width: 20 }];
    hCat.addRow([t.categoria, t.movimientos, t.monto]);
    encabezado(hCat.getRow(1));
    cats.forEach((c) => hCat.addRow([c.nombre, c.movimientos, c.monto]));
    const nC = cats.length;
    if (nC) {
      const totC = hCat.addRow([
        t.total,
        { formula: `SUM(B2:B${nC + 1})`, result: cats.reduce((a, c) => a + c.movimientos, 0) },
        { formula: `SUM(C2:C${nC + 1})`, result: cats.reduce((a, c) => a + c.monto, 0) },
      ]);
      filaTotal(totC);
    } else {
      hCat.addRow([t.sinDatos]);
    }
    hCat.getColumn(2).numFmt = ENTERO;
    hCat.getColumn(3).numFmt = `"${t.moneda}"#,##0`;

    // ── Sesiones por usuario ──
    hSes.columns = [{ width: 26 }, { width: 14 }, { width: 18 }, { width: 24 }];
    hSes.addRow([t.usuario, t.sesiones, t.minTotal, t.minPromedio]);
    encabezado(hSes.getRow(1));
    ses.forEach((s, i) => hSes.addRow([
      s.username, s.sesiones, s.minutos_total,
      { formula: `IF(B${i + 2}>0,C${i + 2}/B${i + 2},0)`, result: s.promedio_min },
    ]));
    const nS = ses.length;
    if (nS) {
      const totS = hSes.addRow([
        t.total,
        { formula: `SUM(B2:B${nS + 1})`, result: ses.reduce((a, s) => a + s.sesiones, 0) },
        { formula: `SUM(C2:C${nS + 1})`, result: ses.reduce((a, s) => a + s.minutos_total, 0) },
        { formula: `IF(B${nS + 2}>0,C${nS + 2}/B${nS + 2},0)`, result: est.sesiones.promedio_min },
      ]);
      filaTotal(totS);
    } else {
      hSes.addRow([t.sinDatos]);
    }
    hSes.getColumn(2).numFmt = ENTERO;
    hSes.getColumn(3).numFmt = UNO;
    hSes.getColumn(4).numFmt = UNO;
    hSes.addRow([]);
    const nota = hSes.addRow([t.notaSesion(est.minutos_inactividad_sesion)]);
    nota.font = { italic: true, color: { argb: 'FF666666' } };

    // ── Resumen ──
    hResumen.columns = [{ width: 40 }, { width: 24 }];
    titulo(hResumen, t.titulo, 2);
    hResumen.getCell('A2').value = t.ultimosDias(est.dias);
    hResumen.getCell('A3').value = t.generado;
    hResumen.getCell('B3').value = generadoEn;
    hResumen.getCell('B3').numFmt = 'dd/mm/yyyy hh:mm';
    hResumen.getCell('B3').alignment = { horizontal: 'left' };
    hResumen.getCell('A2').font = hResumen.getCell('A3').font = { bold: true };

    const e = hResumen.getRow(5);
    e.values = [t.indicador, t.valor];
    encabezado(e);

    const q = (s) => `'${s.replace(/'/g, "''")}'`; // nombre de hoja entre comillas
    const filas = [
      [t.kpiUsuariosNuevos, nU ? { formula: `${q(t.hUsuarios)}!B${nU + 2}`, result: semanas.reduce((a, s) => a + s.total, 0) } : 0, ENTERO],
      [t.kpiPeticiones,     nA ? { formula: `${q(t.hActividad)}!B${nA + 2}`, result: sumaPet } : 0, ENTERO],
      [t.kpiErrores,        nA ? { formula: `${q(t.hActividad)}!C${nA + 2}`, result: sumaErr } : 0, ENTERO],
      [t.kpiPorcErrores,    { formula: 'IF(B7>0,B8/B7,0)', result: sumaPet > 0 ? sumaErr / sumaPet : 0 }, PORC],
      [t.kpiMovimientos,    est.movimientos.total, ENTERO],
      [t.kpiGastos,         est.movimientos.gastos, ENTERO],
      [t.kpiIngresos,       est.movimientos.ingresos, ENTERO],
      [t.kpiMontoGastos,    est.movimientos.monto_gastos, `"${t.moneda}"#,##0`],
      [t.kpiMontoIngresos,  est.movimientos.monto_ingresos, `"${t.moneda}"#,##0`],
      [t.kpiSesiones,       est.sesiones.total, ENTERO],
      [t.kpiSesionPromedio, est.sesiones.promedio_min, UNO],
    ];
    filas.forEach(([nombre, valor, fmt]) => {
      const f = hResumen.addRow([nombre, valor]);
      f.getCell(2).numFmt = fmt;
      f.getCell(2).alignment = { horizontal: 'right' };
    });
    hResumen.addRow([]);
    const n2 = hResumen.addRow([t.notaSesion(est.minutos_inactividad_sesion)]);
    hResumen.mergeCells(n2.number, 1, n2.number, 2);
    n2.getCell(1).alignment = { wrapText: true, vertical: 'top' };
    n2.getCell(1).font = { italic: true, color: { argb: 'FF666666' } };
    n2.height = 44;

    // ── Gráficas (imágenes PNG, una debajo de otra) ──
    hGraficas.columns = [{ width: 14 }, { width: 14 }, { width: 14 }, { width: 14 }, { width: 14 }, { width: 14 }, { width: 14 }, { width: 14 }];
    titulo(hGraficas, `${t.graficas} · ${t.ultimosDias(est.dias)}`, 8);
    const W = 760;                   // ancho en píxeles dentro de la hoja
    let fila = 2;                    // fila (0-based) donde empieza la siguiente imagen
    for (const g of graficos) {
      const alto = Math.round((W * g.alto) / g.ancho);
      const id = wb.addImage({ buffer: g.png, extension: 'png' });
      hGraficas.addImage(id, { tl: { col: 0, row: fila }, ext: { width: W, height: alto } });
      fila += Math.ceil(alto / 20) + 2;   // 20 px ≈ alto de una fila
    }

    return Buffer.from(await wb.xlsx.writeBuffer());
  }
}

module.exports = EstadisticasExcelExporter;