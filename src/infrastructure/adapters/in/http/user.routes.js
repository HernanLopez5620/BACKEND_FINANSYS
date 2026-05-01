// infrastructure/adapters/in/http/user.routes.js
// Las rutas reciben el controlador ya construido desde container.js

const { Router }      = require('express');
const { verifyToken } = require('./jwt.middleware');

const createUserRouter = (userController) => {
  const router = Router();

  /**
   * @swagger
   * /api/v1/users/register:
   *   post:
   *     summary: Registrar un nuevo usuario
   *     tags: [Usuarios]
   *     security: []
   *     requestBody:
   *       required: true
   *       content:
   *         application/json:
   *           schema:
   *             type: object
   *             required: [email, password, username]
   *             properties:
   *               email:
   *                 type: string
   *                 example: usuario@gmail.com
   *               password:
   *                 type: string
   *                 example: "123456"
   *               username:
   *                 type: string
   *                 example: carlos
   *     responses:
   *       201:
   *         description: Usuario creado exitosamente
   *       409:
   *         description: El usuario ya existe
   */
  router.post('/register', userController.register);

  /**
   * @swagger
   * /api/v1/users/login:
   *   post:
   *     summary: Iniciar sesión
   *     tags: [Usuarios]
   *     security: []
   *     requestBody:
   *       required: true
   *       content:
   *         application/json:
   *           schema:
   *             type: object
   *             required: [email, password]
   *             properties:
   *               email:
   *                 type: string
   *                 example: usuario@gmail.com
   *               password:
   *                 type: string
   *                 example: "123456"
   *     responses:
   *       200:
   *         description: Login exitoso, devuelve JWT
   *       401:
   *         description: Credenciales incorrectas
   */
  router.post('/login', userController.login);

  /**
   * @swagger
   * /api/v1/users/profile:
   *   get:
   *     summary: Obtener perfil del usuario autenticado
   *     tags: [Usuarios]
   *     security:
   *       - bearerAuth: []
   *     responses:
   *       200:
   *         description: Perfil del usuario
   *       401:
   *         description: Token inválido
   */
  router.get('/profile', verifyToken, userController.profile);

  /**
   * @swagger
   * /api/v1/users:
   *   get:
   *     summary: Listar todos los usuarios
   *     tags: [Usuarios]
   *     security:
   *       - bearerAuth: []
   *     responses:
   *       200:
   *         description: Lista de usuarios
   */
  router.get('/', userController.getUsers);

  router.get('/test', (req, res) => res.json({ ok: true, msg: 'Ruta funciona' }));

  return router;
};

module.exports = createUserRouter;
