// infrastructure/adapters/in/http/user.routes.js
// Las rutas reciben el controlador ya construido desde container.js

// infrastructure/adapters/in/http/user.routes.js
const { Router }      = require('express');
const { verifyToken } = require('./jwt.middleware');

const createUserRouter = (userController) => {
  const router = Router();

  router.post('/register', userController.register);
  router.post('/login',    userController.login);
  router.get('/profile',   verifyToken, userController.profile);
  router.put('/profile',   verifyToken, userController.updateProfile); // ← nuevo
  router.get('/',          userController.getUsers);
  router.get('/test',      (req, res) => res.json({ ok: true, msg: 'Ruta funciona' }));
  router.post('/forgot-password', userController.forgotPassword);
  router.post('/reset-password',  userController.resetPassword);

  return router;
};

module.exports = createUserRouter;