// application/use-cases/exportar-estadisticas.usecase.js
// Caso de uso: descargar las estadísticas del panel de administrador en PDF o Excel,
// con las mismas gráficas que ve el administrador en pantalla.
// Solo lectura; la ruta ya exige rol administrador.

const { normalizarIdioma, textos } = require('../../infrastructure/adapters/out/export/estadisticas-textos');

const FORMATOS = {
  pdf:  { mime: 'application/pdf' },
  xlsx: { mime: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' },
};

const aError = (msg, status = 400) => {
  const e = new Error(msg);
  e.statusCode = status;
  return e;
};

const dosDigitos = (n) => String(n).padStart(2, '0');

class ExportarEstadisticasUseCase {
  // exporters: { pdf, xlsx }  ·  graficos: función (est, textos) => [{ id, titulo, png, ancho, alto }]
  constructor({ estadisticasAdminUseCase, exporters, graficos }) {
    this.estadisticasAdminUseCase = estadisticasAdminUseCase;
    this.exporters = exporters;
    this.graficos = graficos;
  }

  async execute({ formato, dias, idioma }) {
    const fmt = String(formato || '').toLowerCase();
    if (!FORMATOS[fmt]) throw aError("Formato inválido: usa 'pdf' o 'xlsx'");

    const t = textos(normalizarIdioma(idioma));
    const est = await this.estadisticasAdminUseCase.execute({ dias });
    const generadoEn = new Date();

    const buffer = await this.exporters[fmt].generar({
      est, t, generadoEn, graficos: this.graficos(est, t),
    });

    const h = generadoEn;
    const nombreArchivo =
      `FinanSys_estadisticas_${est.dias}d_${h.getFullYear()}-${dosDigitos(h.getMonth() + 1)}-${dosDigitos(h.getDate())}.${fmt}`;
    return { buffer, mime: FORMATOS[fmt].mime, nombreArchivo };
  }
}

module.exports = { ExportarEstadisticasUseCase, FORMATOS };