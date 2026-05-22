// application/use-cases/login.usecase.js
// Caso de uso: autenticar un usuario existente.

const bcrypt = require('bcryptjs');
const jwt    = require('jsonwebtoken');

class LoginUseCase {
  constructor(userRepository) {
    this.userRepository = userRepository;
  }

  async execute({ email, password }) {
    if (!email || !password) {
      const error = new Error('Faltan datos de email o password');
      error.statusCode = 400;
      throw error;
    }

    // Busca por email o username
    const user = email.includes('@')
      ? await this.userRepository.findByEmail(email)
      : await this.userRepository.findByUsername(email);

    if (!user) {
      const error = new Error('Usuario no encontrado');
      error.statusCode = 404;
      throw error;
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      const error = new Error('Contraseña incorrecta');
      error.statusCode = 401;
      throw error;
    }

   const token = jwt.sign(
      { uid: user.uid, email: user.email },
      process.env.JWT_SECRET,
      { expiresIn: '24h' } // ← cambiar de '1h' a '24h'
    );

    return {
      msg: 'Login exitoso',
      token,
      user: {
        uid:      user.uid,
        email:    user.email,
        nombre:   user.nombre,   // ← nuevo
        username: user.username
      }
    };
  }
}

module.exports = LoginUseCase;
