// application/use-cases/login.usecase.js
// Caso de uso: autenticar un usuario existente.

const bcrypt = require('bcryptjs');
const jwt    = require('jsonwebtoken');
const crypto = require('crypto');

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

    // Sesión única: este login invalida cualquier sesión anterior de la cuenta
    const sid = crypto.randomUUID();
    await this.userRepository.setSesionId(user.uid, sid);

    const token = jwt.sign(
      { uid: user.uid, email: user.email, sid },
      process.env.JWT_SECRET,
      { expiresIn: '24h' }
    );

    return {
      msg: 'Login exitoso',
      token,
      user: {
        uid:      user.uid,
        email:    user.email,
        nombre:   user.nombre,   // ← nuevo
        username: user.username,
        tema:     user.tema || 'claro',
        rol:      user.rol  || 'usuario',
      }
    };
  }
}

module.exports = LoginUseCase;