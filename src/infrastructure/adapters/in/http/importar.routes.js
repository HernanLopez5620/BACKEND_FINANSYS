// infrastructure/adapters/in/http/importar.routes.js
const { Router }      = require('express');
const { verifyToken } = require('./jwt.middleware');
const { sendError }   = require('../../../../shared/app-error');
const Repo            = require('../../out/postgres/importacion.pg.repository');
const { leerArchivo } = require('../../out/import/archivo.reader');
const {
  PrevisualizarImportacionUseCase, ConfirmarImportacionUseCase,
} = require('../../../../application/use-cases/importar-gastos.usecase');

const repo         = new Repo();
const previsualizar = new PrevisualizarImportacionUseCase(repo, leerArchivo);
const confirmar    = new ConfirmarImportacionUseCase(repo);

const router = Router();
router.use(verifyToken);

// POST /api/v1/importar/previsualizar  { nombre_archivo, contenido_base64 }
router.post('/previsualizar', async (req, res) => {
  try { res.json({ ok: true, data: await previsualizar.execute(req.uid, req.body) }); }
  catch (e) { sendError(res, e); }
});

// POST /api/v1/importar/confirmar  { filas: [{ fecha, monto, tipo, categoria_id, descripcion }] }
router.post('/confirmar', async (req, res) => {
  try { res.status(201).json({ ok: true, data: await confirmar.execute(req.uid, req.body) }); }
  catch (e) { sendError(res, e); }
});

module.exports = router;