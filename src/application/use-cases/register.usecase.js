// application/use-cases/register.usecase.js
// Caso de uso: registrar un nuevo usuario.
// Solo conoce el puerto — no sabe nada de Express ni de pg.
const { AppError } = require('../../shared/app-error');

const bcrypt = require('bcryptjs');
const jwt    = require('jsonwebtoken');
const crypto = require('crypto');

class RegisterUseCase {
  constructor(userRepository) {
    this.userRepository = userRepository;
  }

  async execute({ email, password, nombre, username }) {
    // 1. Validar datos
    if (!email || !password || !nombre || !username) {
      throw new AppError('VALIDATION_MISSING_FIELDS', { fields: 'email, password, nombre, username' });
    }

    // 2. Validar formato del username
    const regex = /^[a-zA-Z0-9_]{3,20}$/;
    if (!regex.test(username)) {
      throw new AppError('VALIDATION_USERNAME_FORMAT');
    }

    // 3. Verificar que el email no exista
    const existingEmail = await this.userRepository.findByEmail(email);
    if (existingEmail) {
      throw new AppError('CONFLICT_EMAIL_TAKEN');
    }

    // 4. Verificar que el username no exista
    const existingUsername = await this.userRepository.findByUsername(username);
    if (existingUsername) {
      throw new AppError('CONFLICT_USERNAME_TAKEN');
    }

    // 5. Hashear contraseña
    const salt           = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // 6. Crear usuario
    const newUser = await this.userRepository.create(email, hashedPassword, nombre, username);

    // 7. Generar JWT con sesión única
    const sid = crypto.randomUUID();
    await this.userRepository.setSesionId(newUser.uid, sid);

    const token = jwt.sign(
      { uid: newUser.uid, email: newUser.email, sid },
      process.env.JWT_SECRET,
      { expiresIn: '24h' }
    );

    return { user: newUser.toSafeObject(), token };
  }
}

module.exports = RegisterUseCase;