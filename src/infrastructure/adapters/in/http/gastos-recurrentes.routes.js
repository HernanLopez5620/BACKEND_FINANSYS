// infrastructure/adapters/in/http/gastos-recurrentes.routes.js
const { Router }      = require('express');
const { verifyToken } = require('./jwt.middleware');
const { sendError }   = require('../../../../shared/app-error');
const Repo            = require('../../out/postgres/gasto-recurrente.pg.repository');
const {
  CrearGastoRecurrenteUseCase, ListarGastosRecurrentesUseCase, ActualizarGastoRecurrenteUseCase,
  EliminarGastoRecurrenteUseCase, ProcesarGastosRecurrentesUseCase,
} = require('../../../../application/use-cases/gastos-recurrentes.usecase');

const repo      = new Repo();
const procesar  = new ProcesarGastosRecurrentesUseCase(repo);
const crear     = new CrearGastoRecurrenteUseCase(repo, procesar);
const listar    = new ListarGastosRecurrentesUseCase(repo);
const actualizar = new ActualizarGastoRecurrenteUseCase(repo);
const eliminar  = new EliminarGastoRecurrenteUseCase(repo);

const router = Router();
router.use(verifyToken);

// GET /api/v1/gastos-recurrentes — reglas del usuario (antes registra las que ya vencieron)
router.get('/', async (req, res) => {
  try {
    const generados = await procesar.execute(req.uid);
    const data = await listar.execute(req.uid);
    res.json({ ok: true, data, generados });
  } catch (e) { sendError(res, e); }
});

// POST /api/v1/gastos-recurrentes/procesar — registra los movimientos vencidos (Flutter lo llama al entrar)
router.post('/procesar', async (req, res) => {
  try {
    const generados = await procesar.execute(req.uid);
    res.json({ ok: true, generados });
  } catch (e) { sendError(res, e); }
});

// POST /api/v1/gastos-recurrentes
router.post('/', async (req, res) => {
  try {
    const { regla, generados } = await crear.execute(req.uid, req.body);
    res.status(201).json({ ok: true, data: regla, generados });
  } catch (e) { sendError(res, e); }
});

// PUT /api/v1/gastos-recurrentes/:id  (también sirve para pausar/reanudar con { activo })
router.put('/:id', async (req, res) => {
  try {
    const data = await actualizar.execute(req.params.id, req.uid, req.body);
    res.json({ ok: true, data });
  } catch (e) { sendError(res, e); }
});

// DELETE /api/v1/gastos-recurrentes/:id
router.delete('/:id', async (req, res) => {
  try {
    await eliminar.execute(req.params.id, req.uid);
    res.json({ ok: true, msg: 'Gasto recurrente eliminado' });
  } catch (e) { sendError(res, e); }
});

module.exports = router;