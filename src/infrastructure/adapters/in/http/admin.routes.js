// infrastructure/adapters/in/http/admin.routes.js
// Todas las rutas exigen sesión válida Y rol de administrador.

const { Router }       = require('express');
const { verifyToken }  = require('./jwt.middleware');
const { requireAdmin } = require('./Admin.middleware');

const createAdminRouter = (adminController) => {
  const router = Router();

  router.use(verifyToken);
  router.use(requireAdmin);

  /**
   * @swagger
   * /api/v1/admin/resumen:
   *   get:
   *     summary: Indicadores generales (solo administradores)
   *     tags: [Admin]
   *     security:
   *       - bearerAuth: []
   */
  router.get('/resumen', adminController.resumen);

  /**
   * @swagger
   * /api/v1/admin/usuarios:
   *   get:
   *     summary: Lista de usuarios, sin contraseñas (solo administradores)
   *     tags: [Admin]
   *     security:
   *       - bearerAuth: []
   *     parameters:
   *       - in: query
   *         name: q
   *         schema:
   *           type: string
   *         description: Busca por nombre, usuario o correo
   */
  router.get('/usuarios', adminController.usuarios);

  /**
   * @swagger
   * /api/v1/admin/logs:
   *   get:
   *     summary: Registro de actividad, de todos o de un usuario (solo administradores)
   *     tags: [Admin]
   *     security:
   *       - bearerAuth: []
   *     parameters:
   *       - in: query
   *         name: uid
   *         schema:
   *           type: integer
   *       - in: query
   *         name: metodo
   *         schema:
   *           type: string
   *           enum: [GET, POST, PUT, DELETE]
   *       - in: query
   *         name: errores
   *         schema:
   *           type: boolean
   *       - in: query
   *         name: page
   *         schema:
   *           type: integer
   *       - in: query
   *         name: limit
   *         schema:
   *           type: integer
   */
  router.get('/logs', adminController.logs);

  /**
   * @swagger
   * /api/v1/admin/estadisticas:
   *   get:
   *     summary: Estadísticas para las gráficas del panel (solo administradores)
   *     tags: [Admin]
   *     security:
   *       - bearerAuth: []
   *     parameters:
   *       - in: query
   *         name: dias
   *         schema:
   *           type: integer
   *           enum: [7, 30, 90]
   *         description: Rango en días (por defecto 30)
   */
  router.get('/estadisticas', adminController.estadisticas);

  /**
   * @swagger
   * /api/v1/admin/estadisticas/exportar:
   *   get:
   *     summary: Descarga las estadísticas con sus gráficas en PDF o Excel (solo administradores)
   *     tags: [Admin]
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
   *         name: dias
   *         schema:
   *           type: integer
   *           enum: [7, 30, 90]
   *       - in: query
   *         name: idioma
   *         schema:
   *           type: string
   *           enum: [es, en, pt]
   *     responses:
   *       200:
   *         description: Archivo PDF o XLSX
   */
  router.get('/estadisticas/exportar', adminController.exportarEstadisticas);

  return router;
};

module.exports = createAdminRouter;