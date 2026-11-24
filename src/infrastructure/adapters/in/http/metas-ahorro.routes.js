// infrastructure/adapters/in/http/metas-ahorro.routes.js
const { Router }      = require('express');
const { verifyToken } = require('./jwt.middleware');
const { sendError }   = require('../../../../shared/app-error');
const Repo            = require('../../out/postgres/meta-ahorro.pg.repository');
const {
  CrearMetaUseCase, ListarMetasUseCase, ActualizarMetaUseCase, EliminarMetaUseCase,
  RegistrarAporteUseCase, ListarAportesUseCase, EliminarAporteUseCase,
} = require('../../../../application/use-cases/metas-ahorro.usecase');

const repo        = new Repo();
const crear       = new CrearMetaUseCase(repo);
const listar      = new ListarMetasUseCase(repo);
const actualizar  = new ActualizarMetaUseCase(repo);
const eliminar    = new EliminarMetaUseCase(repo);
const aportar     = new RegistrarAporteUseCase(repo);
const listarApor  = new ListarAportesUseCase(repo);
const eliminarApo = new EliminarAporteUseCase(repo);

const router = Router();
router.use(verifyToken);

// GET /api/v1/metas-ahorro
router.get('/', async (req, res) => {
  try { res.json({ ok: true, data: await listar.execute(req.uid) }); }
  catch (e) { sendError(res, e); }
});

// POST /api/v1/metas-ahorro  { nombre, monto_objetivo, fecha_limite?, icono? }
router.post('/', async (req, res) => {
  try { res.status(201).json({ ok: true, data: await crear.execute(req.uid, req.body) }); }
  catch (e) { sendError(res, e); }
});

// PUT /api/v1/metas-ahorro/:id
router.put('/:id', async (req, res) => {
  try { res.json({ ok: true, data: await actualizar.execute(req.params.id, req.uid, req.body) }); }
  catch (e) { sendError(res, e); }
});

// DELETE /api/v1/metas-ahorro/:id
router.delete('/:id', async (req, res) => {
  try {
    await eliminar.execute(req.params.id, req.uid);
    res.json({ ok: true, msg: 'Meta eliminada' });
  } catch (e) { sendError(res, e); }
});

// GET /api/v1/metas-ahorro/:id/aportes
router.get('/:id/aportes', async (req, res) => {
  try { res.json({ ok: true, data: await listarApor.execute(req.params.id, req.uid) }); }
  catch (e) { sendError(res, e); }
});

// POST /api/v1/metas-ahorro/:id/aportes  { monto, tipo: 'aporte'|'retiro', fecha?, nota? }
router.post('/:id/aportes', async (req, res) => {
  try { res.status(201).json({ ok: true, data: await aportar.execute(req.params.id, req.uid, req.body) }); }
  catch (e) { sendError(res, e); }
});

// DELETE /api/v1/metas-ahorro/:id/aportes/:aporteId
router.delete('/:id/aportes/:aporteId', async (req, res) => {
  try { res.json({ ok: true, data: await eliminarApo.execute(req.params.id, req.params.aporteId, req.uid) }); }
  catch (e) { sendError(res, e); }
});

module.exports = router;