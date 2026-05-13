// infrastructure/adapters/in/http/compra-extranjera.routes.js
const { Router }      = require('express');
const { verifyToken } = require('./jwt.middleware');
const exchangeService = require('../../out/external/exchange-rate.service');
const { GuardarCompraUseCase, ListarComprasUseCase, EliminarCompraUseCase } = require('../../../../application/use-cases/compras-extranjeras.usecase');
const CompraExtranjerapgRepository = require('../../out/postgres/compra-extranjera.pg.repository');

const repo              = new CompraExtranjerapgRepository();
const guardarUseCase    = new GuardarCompraUseCase(repo);
const listarUseCase     = new ListarComprasUseCase(repo);
const eliminarUseCase   = new EliminarCompraUseCase(repo);

const router = Router();
router.use(verifyToken);

// GET /api/v1/compras-extranjeras — listar compras guardadas
router.get('/', async (req, res) => {
  try {
    const data = await listarUseCase.execute(req.uid);
    res.json({ ok: true, data });
  } catch (e) {
    res.status(500).json({ ok: false, msg: e.message });
  }
});

// POST /api/v1/compras-extranjeras — guardar una compra
router.post('/', async (req, res) => {
  try {
    const data = await guardarUseCase.execute(req.uid, req.body);
    res.status(201).json({ ok: true, data });
  } catch (e) {
    res.status(e.statusCode || 500).json({ ok: false, msg: e.message });
  }
});

// DELETE /api/v1/compras-extranjeras/:id — eliminar una compra
router.delete('/:id', async (req, res) => {
  try {
    await eliminarUseCase.execute(req.params.id, req.uid);
    res.json({ ok: true, msg: 'Compra eliminada' });
  } catch (e) {
    res.status(500).json({ ok: false, msg: e.message });
  }
});

module.exports = router;

