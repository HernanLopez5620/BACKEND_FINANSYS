// infrastructure/adapters/out/external/email.service.js
// Servicio de envío de emails con Resend

class EmailService {
  constructor() {
    this.fromEmail = 'FinanSys <onboarding@resend.dev>';
    this.frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000';
  }

  async sendPasswordReset(email, token) {
    const resetUrl = `${this.frontendUrl}/reset-password?token=${token}`;

    // Por ahora solo logueamos — cuando tengamos la API key activamos Resend
    console.log(`[EMAIL] Enviando recuperación de contraseña a: ${email}`);
    console.log(`[EMAIL] Link de recuperación: ${resetUrl}`);
    console.log(`[EMAIL] Token: ${token}`);

    // TODO: descomentar cuando tengamos API key de Resend
    /*
    const { Resend } = require('resend');
    const resend = new Resend(process.env.RESEND_API_KEY);
    await resend.emails.send({
      from: this.fromEmail,
      to: email,
      subject: 'Recuperación de contraseña — FinanSys',
      html: this._templateReset(resetUrl),
    });
    */

    return { ok: true, msg: 'Email enviado', resetUrl };
  }

  _templateReset(resetUrl) {
    return `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <div style="background-color: #1F5C2E; padding: 24px; text-align: center;">
          <h1 style="color: white; margin: 0;">FinanSys</h1>
          <p style="color: #a8d5a2; margin: 8px 0 0;">Tus finanzas bajo control</p>
        </div>
        <div style="padding: 32px; background-color: #f9f9f9;">
          <h2 style="color: #1F5C2E;">Recuperación de contraseña</h2>
          <p>Recibimos una solicitud para restablecer tu contraseña.</p>
          <p>Haz clic en el botón para crear una nueva contraseña. Este enlace expira en <strong>15 minutos</strong>.</p>
          <div style="text-align: center; margin: 32px 0;">
            <a href="${resetUrl}" 
               style="background-color: #1F5C2E; color: white; padding: 14px 28px; 
                      text-decoration: none; border-radius: 8px; font-size: 16px;">
              Restablecer contraseña
            </a>
          </div>
          <p style="color: #666; font-size: 13px;">
            Si no solicitaste este cambio, ignora este mensaje. Tu contraseña no cambiará.
          </p>
        </div>
        <div style="padding: 16px; text-align: center; color: #999; font-size: 12px;">
          © 2026 FinanSys — Todos los derechos reservados
        </div>
      </div>
    `;
  }
}

module.exports = new EmailService();