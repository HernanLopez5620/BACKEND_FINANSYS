// infrastructure/adapters/in/http/presupuesto.routes.js
const { sendCode, sendError } = require('../../../../shared/app-error');
const { Router }      = require('express');
const { verifyToken } = require('./jwt.middleware');
const serviceToken    = require('./service-token.middleware');
const volumetria      = require('./volumetria.middleware');
const db              = require('../../out/postgres/connection.database');

const router = Router();
router.use(verifyToken);
router.use(serviceToken('presupuestos'));
router.use(volumetria('presupuestos'));

// GET /api/v1/presupuestos?mes=4&anio=2026
router.get('/', async (req, res) => {
  try {
    const { mes, anio } = req.query;
    const { rows } = await db.query(
      `SELECT p.id, c.nombre, c.icono, c.color,
              p.monto_limite,
              COALESCE(SUM(g.monto), 0) AS gastado
       FROM presupuestos p
       JOIN categorias c ON c.id = p.categoria_id
       LEFT JOIN gastos g ON g.categoria_id = p.categoria_id
                         AND g.user_id = p.user_id
                         AND EXTRACT(MONTH FROM g.fecha) = p.mes
                         AND EXTRACT(YEAR FROM g.fecha)  = p.anio
                         AND g.tipo = 'gasto'
       WHERE p.user_id = $1 AND p.mes = $2 AND p.anio = $3
       GROUP BY p.id, c.nombre, c.icono, c.color, p.monto_limite`,
      [req.uid, mes, anio]
    );
    res.json({ ok: true, data: rows });
  } catch (e) {
    sendError(res, e);
  }
});

// POST /api/v1/presupuestos
router.post('/', async (req, res) => {
  try {
    const { categoria_id, mes, anio, monto_limite } = req.body;
    if (!categoria_id || !mes || !anio || !monto_limite) {
      return sendCode(res, 'VALIDATION_MISSING_FIELDS', { fields: 'categoria_id, mes, anio, monto_limite' });
    }
    await db.query(
      `INSERT INTO presupuestos (user_id, categoria_id, mes, anio, monto_limite)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (user_id, categoria_id, mes, anio)
       DO UPDATE SET monto_limite = $5`,
      [req.uid, categoria_id, mes, anio, monto_limite]
    );
    res.status(201).json({ ok: true, msg: 'Presupuesto guardado' });
  } catch (e) {
    sendError(res, e);
  }
});

module.exports = router;