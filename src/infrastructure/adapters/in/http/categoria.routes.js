// infrastructure/adapters/in/http/categoria.routes.js
const { sendError, sendCode } = require('../../../../shared/app-error');
const { Router }      = require('express');
const { verifyToken } = require('./jwt.middleware');
const serviceToken    = require('./service-token.middleware');
const db = require('../../out/postgres/connection.database');
const CategoriaPgRepository = require('../../out/postgres/categoria.pg.repository');

const repo = new CategoriaPgRepository();

const router = Router();
router.use(verifyToken);
router.use(serviceToken('categorias'));

// GET /api/v1/categorias
router.get('/', async (req, res) => {
  try {
    const data = await repo.findAll(req.uid);
    res.json({ ok: true, data });
  } catch (e) {
    sendError(res, e);
  }
});

// POST /api/v1/categorias
router.post('/', async (req, res) => {
  try {
    const { nombre, icono, color, tipo } = req.body;
    if (!nombre) return sendCode(res, 'VALIDATION_MISSING_FIELDS', { fields: 'nombre' });
    const data = await repo.create(req.uid, nombre, icono, color, tipo);
    res.status(201).json({ ok: true, data });
  } catch (e) {
    sendError(res, e);
  }
});

module.exports = router;