// infrastructure/adapters/in/http/exchange-rate.routes.js
const { Router }      = require('express');
const { verifyToken } = require('./jwt.middleware');
const exchangeService = require('../../out/external/exchange-rate.service');

const router = Router();
router.use(verifyToken);

/**
 * @swagger
 * /api/v1/divisas/usd-cop:
 *   get:
 *     summary: Obtener tasa de cambio USD a COP
 *     tags: [Divisas]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Tasa de cambio actual
 *         content:
 *           application/json:
 *             example:
 *               ok: true
 *               data:
 *                 base: USD
 *                 cop: 4150.5
 *                 eur: 0.92
 *                 ultima_actualizacion: "Thu, 30 Apr 2026 00:00:01 +0000"
 */
router.get('/usd-cop', async (req, res) => {
  try {
    const data = await exchangeService.getUsdToCop();
    res.json({ ok: true, data });
  } catch (e) {
    res.status(500).json({ ok: false, msg: 'Error consultando tasa de cambio' });
  }
});

/**
 * @swagger
 * /api/v1/divisas/convertir:
 *   get:
 *     summary: Convertir un monto entre monedas
 *     tags: [Divisas]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: monto
 *         required: true
 *         schema:
 *           type: number
 *         example: 100
 *       - in: query
 *         name: de
 *         required: true
 *         schema:
 *           type: string
 *         example: USD
 *       - in: query
 *         name: a
 *         required: true
 *         schema:
 *           type: string
 *         example: COP
 *     responses:
 *       200:
 *         description: Resultado de la conversión
 */
router.get('/convertir', async (req, res) => {
  try {
    const { monto, de, a } = req.query;
    if (!monto || !de || !a) {
      return res.status(400).json({ ok: false, msg: 'monto, de y a son requeridos' });
    }
    const data = await exchangeService.convertir(monto, de.toUpperCase(), a.toUpperCase());
    res.json({ ok: true, data });
  } catch (e) {
    res.status(500).json({ ok: false, msg: 'Error convirtiendo moneda' });
  }
});

module.exports = router;
