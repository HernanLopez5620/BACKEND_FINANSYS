// infrastructure/adapters/in/http/admin.controller.js
// Adaptador de ENTRADA — traduce HTTP a casos de uso del panel de administrador.

class AdminController {
  constructor({ resumenAdminUseCase, listarUsuariosAdminUseCase, listarLogsAdminUseCase }) {
    this.resumenAdminUseCase        = resumenAdminUseCase;
    this.listarUsuariosAdminUseCase = listarUsuariosAdminUseCase;
    this.listarLogsAdminUseCase     = listarLogsAdminUseCase;
  }

  resumen = async (req, res) => {
    try {
      const resumen = await this.resumenAdminUseCase.execute();
      return res.json({ ok: true, resumen });
    } catch (error) {
      return res.status(error.statusCode || 500).json({ ok: false, msg: error.message });
    }
  };

  usuarios = async (req, res) => {
    try {
      const usuarios = await this.listarUsuariosAdminUseCase.execute({ q: req.query.q });
      return res.json({ ok: true, usuarios });
    } catch (error) {
      return res.status(error.statusCode || 500).json({ ok: false, msg: error.message });
    }
  };

  logs = async (req, res) => {
    try {
      const result = await this.listarLogsAdminUseCase.execute(req.query);
      return res.json({ ok: true, ...result });
    } catch (error) {
      return res.status(error.statusCode || 500).json({ ok: false, msg: error.message });
    }
  };
}

module.exports = AdminController;
