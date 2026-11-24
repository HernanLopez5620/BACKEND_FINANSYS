// application/use-cases/login.usecase.js
// Caso de uso: autenticar un usuario existente.
const { AppError } = require('../../shared/app-error');

const bcrypt = require('bcryptjs');
const jwt    = require('jsonwebtoken');
const crypto = require('crypto');

class LoginUseCase {
  constructor(userRepository) {
    this.userRepository = userRepository;
  }

  async execute({ email, password }) {
    if (!email || !password) {
      throw new AppError('VALIDATION_MISSING_FIELDS', { fields: 'email, password' });
    }

    // Busca por email o username
    const user = email.includes('@')
      ? await this.userRepository.findByEmail(email)
      : await this.userRepository.findByUsername(email);

    if (!user) {
      throw new AppError('AUTH_USER_NOT_FOUND');
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      throw new AppError('AUTH_WRONG_PASSWORD');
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
        foto_url: user.foto_url || null,
        rol:      user.rol  || 'usuario',
      }
    };
  }
}

module.exports = LoginUseCase;