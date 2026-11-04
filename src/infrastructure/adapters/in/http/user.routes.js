// infrastructure/adapters/in/http/user.routes.js
// Las rutas reciben el controlador ya construido desde container.js

// infrastructure/adapters/in/http/user.routes.js
const { Router }      = require('express');
const { verifyToken } = require('./jwt.middleware');
const { requireAdmin } = require('./Admin.middleware');

const createUserRouter = (userController) => {
  const router = Router();

  router.post('/register',          userController.register);
  router.post('/login',             userController.login);
  router.post('/google',            userController.loginGoogle);
  router.post('/logout',            verifyToken, userController.logout);
  router.get('/session',            verifyToken, userController.session);
  router.get('/backup',             verifyToken, userController.backup);
  router.get('/profile',            verifyToken, userController.profile);
  router.put('/profile',            verifyToken, userController.updateProfile);
  router.put('/tema',               verifyToken, userController.updateTema);
  router.get('/check-username/:username', userController.checkUsername);
  router.post('/forgot-password',   userController.forgotPassword);
  router.post('/reset-password',    userController.resetPassword);
  // Antes era pública (filtraba correos de todos los usuarios): ahora solo administradores
  router.get('/',                   verifyToken, requireAdmin, userController.getUsers);

  return router;
};

module.exports = createUserRouter;