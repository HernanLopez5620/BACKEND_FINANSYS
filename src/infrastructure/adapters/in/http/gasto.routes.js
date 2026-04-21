// infrastructure/adapters/in/http/gasto.routes.js
const { Router }              = require('express');
const { verifyToken }         = require('./jwt.middleware');
const serviceToken            = require('./service-token.middleware');
const volumetria              = require('./volumetria.middleware');

const createGastoRouter = (gastoController) => {
  const router = Router();

  // Todas las rutas requieren JWT + service-token + volumetría
  router.use(verifyToken);
  router.use(serviceToken('gastos'));
  router.use(volumetria('gastos'));

  router.get('/',                    gastoController.listar);
  router.post('/',                   gastoController.crear);
  router.put('/:id',                 gastoController.actualizar);
  router.delete('/:id',              gastoController.eliminar);
  router.get('/reportes/resumen',    gastoController.resumen);
  router.get('/reportes/categorias', gastoController.porCategoria);
  router.get('/reportes/comparacion',gastoController.comparacion);

  return router;
};

module.exports = createGastoRouter;
