// infrastructure/adapters/in/http/admin.controller.js
// Adaptador de ENTRADA — traduce HTTP a casos de uso del panel de administrador.
const { sendError } = require('../../../../shared/app-error');

class AdminController {
  constructor({ resumenAdminUseCase, listarUsuariosAdminUseCase, listarLogsAdminUseCase, estadisticasAdminUseCase, exportarEstadisticasUseCase }) {
    this.resumenAdminUseCase        = resumenAdminUseCase;
    this.listarUsuariosAdminUseCase = listarUsuariosAdminUseCase;
    this.listarLogsAdminUseCase     = listarLogsAdminUseCase;
    this.estadisticasAdminUseCase   = estadisticasAdminUseCase;
    this.exportarEstadisticasUseCase = exportarEstadisticasUseCase;
  }

  resumen = async (req, res) => {
    try {
      const resumen = await this.resumenAdminUseCase.execute();
      return res.json({ ok: true, resumen });
    } catch (error) {
      return sendError(res, error);
    }
  };

  usuarios = async (req, res) => {
    try {
      const usuarios = await this.listarUsuariosAdminUseCase.execute({ q: req.query.q });
      return res.json({ ok: true, usuarios });
    } catch (error) {
      return sendError(res, error);
    }
  };

  logs = async (req, res) => {
    try {
      const result = await this.listarLogsAdminUseCase.execute(req.query);
      return res.json({ ok: true, ...result });
    } catch (error) {
      return sendError(res, error);
    }
  };

  estadisticas = async (req, res) => {
    try {
      const estadisticas = await this.estadisticasAdminUseCase.execute({ dias: req.query.dias });
      return res.json({ ok: true, estadisticas });
    } catch (error) {
      return sendError(res, error);
    }
  };

  // Descarga las estadísticas con sus gráficas en PDF o Excel
  exportarEstadisticas = async (req, res) => {
    try {
      const { formato, dias } = req.query;
      // El idioma viene del front (?idioma=es|en|pt); si falta, se usa el del navegador.
      const idioma = req.query.idioma || req.headers['accept-language'];
      const { buffer, mime, nombreArchivo } = await this.exportarEstadisticasUseCase.execute({ formato, dias, idioma });
      res.setHeader('Content-Type', mime);
      res.setHeader('Content-Disposition', `attachment; filename="${nombreArchivo}"`);
      res.setHeader('Content-Length', buffer.length);
      res.setHeader('Cache-Control', 'no-store');
      return res.send(buffer);
    } catch (error) {
      if (error.statusCode) return res.status(error.statusCode).json({ ok: false, msg: error.message });
      return sendError(res, error);
    }
  };
}

module.exports = AdminController;