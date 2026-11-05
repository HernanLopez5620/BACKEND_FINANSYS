// application/use-cases/forgot-password.usecase.js
const { AppError } = require('../../shared/app-error');
const { v4: uuidv4 } = require('uuid');
const db = require('../../infrastructure/adapters/out/postgres/connection.database');
const emailService = require('../../infrastructure/adapters/out/external/email.service');

class ForgotPasswordUseCase {
  constructor(userRepository) {
    this.userRepository = userRepository;
  }

  async execute({ email }) {
    if (!email) {
      throw new AppError('VALIDATION_MISSING_FIELDS', { fields: 'email' });
    }

    // Buscar usuario — si no existe respondemos igual por seguridad
    // (no revelar si el email está registrado o no)
    const user = await this.userRepository.findByEmail(email);

    if (user) {
      // Invalidar tokens anteriores del mismo usuario
      await db.query(
        `UPDATE password_reset_tokens SET usado = TRUE 
         WHERE user_id = $1 AND usado = FALSE`,
        [user.uid]
      );

      // Generar token único
      const token = uuidv4();
      const expiresAt = new Date(Date.now() + 15 * 60 * 1000); // 15 minutos

      // Guardar token en BD
      await db.query(
        `INSERT INTO password_reset_tokens (user_id, token, expires_at)
         VALUES ($1, $2, $3)`,
        [user.uid, token, expiresAt]
      );

      // Enviar email
      await emailService.sendPasswordReset(email, token);
    }

    // Siempre respondemos lo mismo por seguridad
    return {
      msg: 'Si el correo está registrado recibirás un enlace para restablecer tu contraseña.'
    };
  }
}

module.exports = ForgotPasswordUseCase;