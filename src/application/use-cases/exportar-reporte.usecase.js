// application/use-cases/exportar-reporte.usecase.js
// Caso de uso: armar el reporte mensual de UN usuario y exportarlo a PDF o Excel.
// Solo lee los datos del usuario autenticado (userId viene del token, nunca del cliente).
const { AppError } = require('../../shared/app-error');

const { getT, normalizarLocale } = require('../../infrastructure/i18n/i18n');
const { nombreMes } = require('../../infrastructure/i18n/formato');

const FORMATOS = {
  pdf:  { mime: 'application/pdf' },
  xlsx: { mime: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' },
};

const LIMITE_MOVIMIENTOS = 5000;

// Una columna DATE no tiene hora ni zona: se normaliza a medianoche UTC del mismo
// día calendario, para que el archivo muestre el día correcto sin importar la zona
// horaria del servidor (pg entrega DATE como medianoche LOCAL).
const soloDia = (f) => {
  if (typeof f === 'string') {
    const [y, m, d] = f.slice(0, 10).split('-').map(Number);
    return new Date(Date.UTC(y, m - 1, d));
  }
  const d = new Date(f);
  return new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
};


class ExportarReporteUseCase {
  // exporters: { pdf: <ReporteExporterPort>, xlsx: <ReporteExporterPort> }
  constructor({ gastoRepository, userRepository, exporters }) {
    this.gastoRepository = gastoRepository;
    this.userRepository  = userRepository;
    this.exporters       = exporters;
  }

  async execute({ userId, formato, mes, anio, locale }) {
    const fmt = (formato || '').toString().toLowerCase();
    if (!FORMATOS[fmt]) throw new AppError('VALIDATION_INVALID_FORMAT');

    const loc = normalizarLocale(locale);   // 'es' | 'en' (sin valor → es)
    const t   = getT(loc);
    const hoy = new Date();
    const m = mes  ? parseInt(mes, 10)  : hoy.getMonth() + 1;
    const a = anio ? parseInt(anio, 10) : hoy.getFullYear();
    if (!(m >= 1 && m <= 12))       throw new AppError('VALIDATION_INVALID_MONTH');
    if (!(a >= 2000 && a <= 2100))  throw new AppError('VALIDATION_INVALID_YEAR');

    const [user, movs, filasResumen, cats, comp] = await Promise.all([
      this.userRepository.findById(userId),
      this.gastoRepository.findByUser(userId, { mes: m, anio: a, limite: LIMITE_MOVIMIENTOS, pagina: 1 }),
      this.gastoRepository.resumenMes(userId, m, a),
      this.gastoRepository.porCategoria(userId, m, a),
      this.gastoRepository.comparacionMensual(userId),
    ]);

    if (!user) throw new AppError('AUTH_USER_NOT_FOUND');

    // Mismo cálculo que ResumenMesUseCase (balance = ingresos - gastos)
    const resumen = { ingresos: 0, gastos: 0, ahorro: 0 };
    filasResumen.forEach((r) => {
      if (r.tipo === 'ingreso') resumen.ingresos = parseFloat(r.total);
      if (r.tipo === 'gasto')   resumen.gastos   = parseFloat(r.total);
      if (r.tipo === 'ahorro')  resumen.ahorro   = parseFloat(r.total);
    });
    resumen.balance = resumen.ingresos - resumen.gastos;

    const totalCats = cats.reduce((s, c) => s + parseFloat(c.total), 0);
    const categorias = cats.map((c) => ({
      nombre:     c.nombre,
      color:      c.color,
      total:      parseFloat(c.total),
      porcentaje: totalCats > 0 ? (parseFloat(c.total) / totalCats) * 100 : 0,
    }));

    const comparacion = comp.map((c) => {
      const mm = parseInt(c.mes, 10);
      const aa = parseInt(c.anio, 10);
      const ingresos = parseFloat(c.ingresos);
      const gastos   = parseFloat(c.gastos);
      return {
        anio: aa, mes: mm,
        etiqueta: `${nombreMes(mm, loc)} ${aa}`,
        ingresos, gastos, balance: ingresos - gastos,
      };
    });

    const movimientos = movs.map((g) => ({
      fecha:       soloDia(g.fecha),
      tipo:        g.tipo,
      categoria:   g.categoria,
      descripcion: g.descripcion || '',
      monto:       parseFloat(g.monto),
    }));

    const reporte = {
      usuario:   { nombre: user.nombre, email: user.email },
      locale: loc,
      periodo:   { mes: m, anio: a, nombreMes: nombreMes(m, loc) },
      generadoEn: new Date(),
      resumen, categorias, comparacion, movimientos,
      truncado: movs.length >= LIMITE_MOVIMIENTOS,
    };

    const buffer = await this.exporters[fmt].generar(reporte);
    const nombreArchivo = `FinanSys_${t('file.prefix')}_${a}-${String(m).padStart(2, '0')}.${fmt}`;

    return { buffer, mime: FORMATOS[fmt].mime, nombreArchivo };
  }
}

module.exports = ExportarReporteUseCase;