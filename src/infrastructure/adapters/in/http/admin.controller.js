// infrastructure/adapters/in/http/admin.controller.js
// Adaptador de ENTRADA — traduce HTTP a casos de uso del panel de administrador.
const { sendError } = require('../../../../shared/app-error');

class AdminController {
  constructor({ resumenAdminUseCase, listarUsuariosAdminUseCase, listarLogsAdminUseCase, estadisticasAdminUseCase }) {
    this.resumenAdminUseCase        = resumenAdminUseCase;
    this.listarUsuariosAdminUseCase = listarUsuariosAdminUseCase;
    this.listarLogsAdminUseCase     = listarLogsAdminUseCase;
    this.estadisticasAdminUseCase   = estadisticasAdminUseCase;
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
}

module.exports = AdminController;