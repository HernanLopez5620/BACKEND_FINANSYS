// application/use-cases/login.usecase.js
// Caso de uso: autenticar un usuario existente.

const bcrypt = require('bcryptjs');
const jwt    = require('jsonwebtoken');

class LoginUseCase {
  constructor(userRepository) {
    this.userRepository = userRepository;
  }

  async execute({ email, password }) {
    // 1. Validar datos
    if (!email || !password) {
      const error = new Error('Faltan datos de email o password');
      error.statusCode = 400;
      throw error;
    }

    // 2. Buscar usuario
    const user = await this.userRepository.findByEmail(email);
    if (!user) {
      const error = new Error('Usuario no encontrado');
      error.statusCode = 404;
      throw error;
    }

    // 3. Verificar contraseña
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      const error = new Error('Contraseña incorrecta');
      error.statusCode = 401;
      throw error;
    }

    // 4. Generar JWT
    const token = jwt.sign(
      { uid: user.uid, email: user.email },
      process.env.JWT_SECRET,
      { expiresIn: '1h' }
    );

    return { 
      msg: 'Login exitoso', 
      token,
      user: {
        uid: user.uid,
        email: user.email,
        username: user.username
      }
    };
  }
}

module.exports = LoginUseCase;