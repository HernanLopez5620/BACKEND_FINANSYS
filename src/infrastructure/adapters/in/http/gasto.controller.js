// infrastructure/adapters/in/http/gasto.controller.js
const { sendError } = require('../../../../shared/app-error');
const { contentDisposition } = require('./content-disposition');

class GastoController {
  constructor({ crearGastoUseCase, listarGastosUseCase, eliminarGastoUseCase,
                actualizarGastoUseCase, resumenMesUseCase, porCategoriaUseCase,
                comparacionMensualUseCase, exportarReporteUseCase }) {
    this.crearGastoUseCase        = crearGastoUseCase;
    this.listarGastosUseCase      = listarGastosUseCase;
    this.eliminarGastoUseCase     = eliminarGastoUseCase;
    this.actualizarGastoUseCase   = actualizarGastoUseCase;
    this.resumenMesUseCase        = resumenMesUseCase;
    this.porCategoriaUseCase      = porCategoriaUseCase;
    this.comparacionMensualUseCase = comparacionMensualUseCase;
    this.exportarReporteUseCase    = exportarReporteUseCase;
  }

  listar = async (req, res) => {
    try {
      const data = await this.listarGastosUseCase.execute(req.uid, req.query);
      res.json({ ok: true, data });
    } catch (e) { sendError(res, e); }
  };

  crear = async (req, res) => {
    try {
      const gasto = await this.crearGastoUseCase.execute({ userId: req.uid, ...req.body });
      res.status(201).json({ ok: true, data: gasto });
    } catch (e) { sendError(res, e); }
  };

  actualizar = async (req, res) => {
    try {
      const gasto = await this.actualizarGastoUseCase.execute(req.params.id, req.uid, req.body);
      res.json({ ok: true, data: gasto });
    } catch (e) { sendError(res, e); }
  };

  eliminar = async (req, res) => {
    try {
      await this.eliminarGastoUseCase.execute(req.params.id, req.uid);
      res.json({ ok: true, msg: 'Gasto eliminado' });
    } catch (e) { sendError(res, e); }
  };

  resumen = async (req, res) => {
    try {
      const { mes, anio } = req.query;
      const data = await this.resumenMesUseCase.execute(req.uid, mes, anio);
      res.json({ ok: true, data });
    } catch (e) { sendError(res, e); }
  };

  porCategoria = async (req, res) => {
    try {
      const { mes, anio } = req.query;
      const data = await this.porCategoriaUseCase.execute(req.uid, mes, anio);
      res.json({ ok: true, data });
    } catch (e) { sendError(res, e); }
  };

  // Descarga el reporte mensual del usuario autenticado en PDF o Excel
  exportar = async (req, res) => {
    try {
      const { formato, mes, anio, locale } = req.query;
      const { buffer, mime, nombreArchivo } = await this.exportarReporteUseCase.execute({
        userId: req.uid, formato, mes, anio, locale,
      });
      res.setHeader('Content-Type', mime);
      res.setHeader('Content-Disposition', contentDisposition(nombreArchivo));
      res.setHeader('Content-Length', buffer.length);
      res.setHeader('Cache-Control', 'no-store');
      return res.send(buffer);
    } catch (e) { sendError(res, e); }
  };

  comparacion = async (req, res) => {
    try {
      const data = await this.comparacionMensualUseCase.execute(req.uid);
      res.json({ ok: true, data });
    } catch (e) { sendError(res, e); }
  };
}

module.exports = GastoController;