// application/use-cases/reset-password.usecase.js
const bcrypt = require('bcryptjs');
const db = require('../../infrastructure/adapters/out/postgres/connection.database');

class ResetPasswordUseCase {
  constructor(userRepository) {
    this.userRepository = userRepository;
  }

  async execute({ token, password }) {
    if (!token || !password) {
      const error = new Error('Token y contraseña son requeridos');
      error.statusCode = 400;
      throw error;
    }

    if (password.length < 6) {
      const error = new Error('La contraseña debe tener mínimo 6 caracteres');
      error.statusCode = 400;
      throw error;
    }

    // Buscar token válido
    const result = await db.query(
      `SELECT * FROM password_reset_tokens 
       WHERE token = $1 AND usado = FALSE AND expires_at > NOW()`,
      [token]
    );

    if (!result.rows[0]) {
      const error = new Error('El enlace es inválido o ha expirado');
      error.statusCode = 400;
      throw error;
    }

    const resetToken = result.rows[0];

    // Hashear nueva contraseña
    const hashed = await bcrypt.hash(password, 10);

    // Actualizar contraseña del usuario
    await db.query(
      `UPDATE users SET password = $1 WHERE uid = $2`,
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