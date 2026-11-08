// application/use-cases/reset-password.usecase.js
const { AppError } = require('../../shared/app-error');
const bcrypt = require('bcryptjs');
const db = require('../../infrastructure/adapters/out/postgres/connection.database');

class ResetPasswordUseCase {
  constructor(userRepository) {
    this.userRepository = userRepository;
  }

  async execute({ token, password }) {
    if (!token || !password) {
      throw new AppError('VALIDATION_MISSING_FIELDS', { fields: 'token, password' });
    }

    if (password.length < 6) {
      throw new AppError('VALIDATION_PASSWORD_MIN', { min: 6 });
    }

    // Buscar token válido
    const result = await db.query(
      `SELECT * FROM password_reset_tokens 
       WHERE token = $1 AND usado = FALSE AND expires_at > NOW()`,
      [token]
    );

    if (!result.rows[0]) {
      throw new AppError('AUTH_RESET_LINK_INVALID');
    }

    const resetToken = result.rows[0];

    // Hashear nueva contraseña
    const hashed = await bcrypt.hash(password, 10);

    // Actualizar contraseña del usuario
    // Se cierra también cualquier sesión abierta (si alguien más tenía la cuenta, queda fuera)
    await db.query(
      `UPDATE users SET password = $1, sesion_id = NULL WHERE uid = $2`,
      [hashed, resetToken.user_id]
    );

    // Marcar token como usado
    await db.query(
      `UPDATE password_reset_tokens SET usado = TRUE WHERE id = $1`,
      [resetToken.id]
    );

    return { msg: 'Contraseña actualizada correctamente' };
  }
}

module.exports = ResetPasswordUseCase;