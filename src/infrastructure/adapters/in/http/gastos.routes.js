// infrastructure/adapters/in/http/gasto.routes.js
const { Router }      = require('express');
const { verifyToken } = require('./jwt.middleware');
const serviceToken    = require('./service-token.middleware');
const volumetria      = require('./volumetria.middleware');

const createGastoRouter = (gastoController) => {
  const router = Router();

  router.use(verifyToken);
  router.use(serviceToken('gastos'));
  router.use(volumetria('gastos'));

  /**
   * @swagger
   * /api/v1/gastos:
   *   get:
   *     summary: Listar gastos del usuario
   *     tags: [Gastos]
   *     security:
   *       - bearerAuth: []
   *     parameters:
   *       - in: query
   *         name: mes
   *         schema:
   *           type: integer
   *         example: 4
   *       - in: query
   *         name: anio
   *         schema:
   *           type: integer
   *         example: 2026
   *       - in: query
   *         name: tipo
   *         schema:
   *           type: string
   *           enum: [gasto, ingreso, ahorro]
   *     responses:
   *       200:
   *         description: Lista de gastos
   */
  router.get('/', gastoController.listar);

  /**
   * @swagger
   * /api/v1/gastos:
   *   post:
   *     summary: Crear un nuevo gasto
   *     tags: [Gastos]
   *     security:
   *       - bearerAuth: []
   *     requestBody:
   *       required: true
   *       content:
   *         application/json:
   *           schema:
   *             type: object
   *             required: [categoria_id, monto, fecha]
   *             properties:
   *               categoria_id:
   *                 type: integer
   *                 example: 1
   *               monto:
   *                 type: number
   *                 example: 85000
   *               descripcion:
   *                 type: string
   *                 example: Agua abril
   *               fecha:
   *                 type: string
   *                 example: "2026-04-20"
   *               tipo:
   *                 type: string
   *                 enum: [gasto, ingreso, ahorro]
   *                 example: gasto
   *     responses:
   *       201:
   *         description: Gasto creado
   */
  router.post('/', gastoController.crear);

  /**
   * @swagger
   * /api/v1/gastos/{id}:
   *   put:
   *     summary: Actualizar un gasto
   *     tags: [Gastos]
   *     security:
   *       - bearerAuth: []
   *     parameters:
   *       - in: path
   *         name: id
   *         required: true
   *         schema:
   *           type: integer
   *     responses:
   *       200:
   *         description: Gasto actualizado
   *   delete:
   *     summary: Eliminar un gasto
   *     tags: [Gastos]
   *     security:
   *       - bearerAuth: []
   *     parameters:
   *       - in: path
   *         name: id
   *         required: true
   *         schema:
   *           type: integer
   *     responses:
   *       200:
   *         description: Gasto eliminado
   */
  router.put('/:id',    gastoController.actualizar);
  router.delete('/:id', gastoController.eliminar);

  /**
   * @swagger
   * /api/v1/gastos/reportes/resumen:
   *   get:
   *     summary: Resumen de ingresos, gastos y ahorro del mes
   *     tags: [Reportes]
   *     security:
   *       - bearerAuth: []
   *     parameters:
   *       - in: query
   *         name: mes
   *         schema:
   *           type: integer
   *         example: 4
   *       - in: query
   *         name: anio
   *         schema:
   *           type: integer
   *         example: 2026
   *     responses:
   *       200:
   *         description: Resumen del mes
   */
  router.get('/reportes/resumen',     gastoController.resumen);

  /**
   * @swagger
   * /api/v1/gastos/reportes/categorias:
   *   get:
   *     summary: Gastos agrupados por categoría
   *     tags: [Reportes]
   *     security:
   *       - bearerAuth: []
   *     parameters:
   *       - in: query
   *         name: mes
   *         schema:
   *           type: integer
   *       - in: query
   *         name: anio
   *         schema:
   *           type: integer
   *     responses:
   *       200:
   *         description: Gastos por categoría
   */
  router.get('/reportes/categorias',  gastoController.porCategoria);

  /**
   * @swagger
   * /api/v1/gastos/reportes/comparacion:
   *   get:
   *     summary: Comparación de gastos últimos 6 meses
   *     tags: [Reportes]
   *     security:
   *       - bearerAuth: []
   *     responses:
   *       200:
   *         description: Comparación mensual
   */
  router.get('/reportes/comparacion', gastoController.comparacion);

  /**
   * @swagger
   * /api/v1/gastos/reportes/exportar:
   *   get:
   *     summary: Descargar el reporte mensual en PDF o Excel
   *     tags: [Reportes]
   *     security:
   *       - bearerAuth: []
   *     parameters:
   *       - in: query
   *         name: formato
   *         required: true
   *         schema:
   *           type: string
   *           enum: [pdf, xlsx]
   *       - in: query
   *         name: mes
   *         schema:
   *           type: integer
   *         example: 10
   *       - in: query
   *         name: anio
   *         schema:
   *           type: integer
   *         example: 2026
   *       - in: query
   *         name: locale
   *         description: Idioma del reporte (es o en). Sin valor, español.
   *         schema:
   *           type: string
   *           enum: [es, en]
   *     responses:
   *       200:
   *         description: Archivo (PDF o XLSX)
   */
  router.get('/reportes/exportar',    gastoController.exportar);

  return router;
};

module.exports = createGastoRouter;