// application/use-cases/forgot-password.usecase.js
const { AppError } = require('../../shared/app-error');
const { v4: uuidv4 } = require('uuid');
const db = require('../../infrastructure/adapters/out/postgres/connection.database');
const emailService = require('../../infrastructure/adapters/out/external/email.service');
const { MINUTOS_VALIDEZ } = emailService;

class ForgotPasswordUseCase {
  constructor(userRepository) {
    this.userRepository = userRepository;
  }

  async execute({ email, idioma } = {}) {
    if (!email) {
      throw new AppError('VALIDATION_MISSING_FIELDS', { fields: 'email' });
    }

    // Buscar usuario — si no existe respondemos igual por seguridad
    // (no revelar si el email está registrado o no)
    const user = await this.userRepository.findByEmail(email);

    // Límite anti-spam: si ya se pidió un enlace hace menos de 1 minuto no se manda otro
    // (el token vive 15 min, así que "vence en más de 14 min" = "creado hace menos de 1 min")
    const reciente = user && (await db.query(
      `SELECT 1 FROM password_reset_tokens
        WHERE user_id = $1 AND usado = FALSE AND expires_at > NOW() + INTERVAL '14 minutes'
        LIMIT 1`,
      [user.uid]
    )).rows.length > 0;

    if (user && !reciente) {
      // Invalidar tokens anteriores del mismo usuario
      await db.query(
        `UPDATE password_reset_tokens SET usado = TRUE 
         WHERE user_id = $1 AND usado = FALSE`,
        [user.uid]
      );

      // Generar token único
      const token = uuidv4();
      const expiresAt = new Date(Date.now() + MINUTOS_VALIDEZ * 60 * 1000);

      // Guardar token en BD
      await db.query(
        `INSERT INTO password_reset_tokens (user_id, token, expires_at)
         VALUES ($1, $2, $3)`,
        [user.uid, token, expiresAt]
      );

      // Enviar email
      await emailService.sendPasswordReset(email, token, idioma);
    }

    // Siempre respondemos lo mismo por seguridad
    return {
      msg: 'Si el correo está registrado recibirás un enlace para restablecer tu contraseña.'
    };
  }
}

module.exports = ForgotPasswordUseCase;