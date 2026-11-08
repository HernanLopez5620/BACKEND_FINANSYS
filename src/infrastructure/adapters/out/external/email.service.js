// infrastructure/adapters/out/external/email.service.js
// Envío de correos con Resend. Sin RESEND_API_KEY (desarrollo) NO se envía nada:
// el enlace se imprime en la consola del backend para poder probar el flujo.
//
// Variables de entorno:
//   RESEND_API_KEY  clave de Resend (https://resend.com/api-keys)
//   EMAIL_FROM      remitente, ej. "FinanSys <onboarding@resend.dev>"
//   FRONTEND_URL    URL donde corre Flutter, ej. http://localhost:5000
//
// Nota: con el remitente de pruebas (onboarding@resend.dev) Resend solo entrega
// al correo con el que creaste tu cuenta de Resend. Para enviar a cualquier usuario
// hay que verificar un dominio propio en Resend y usarlo en EMAIL_FROM.

const { getT } = require('../../../i18n/i18n');

const MINUTOS_VALIDEZ = 15;

class EmailService {
  constructor() {
    this._client = null; // inyectable en pruebas
  }

  get fromEmail()   { return process.env.EMAIL_FROM || 'FinanSys <onboarding@resend.dev>'; }
  get frontendUrl() { return (process.env.FRONTEND_URL || 'http://localhost:5000').replace(/\/+$/, ''); }

  _getClient() {
    if (this._client) return this._client;
    if (!process.env.RESEND_API_KEY) return null;
    const { Resend } = require('resend');
    this._client = new Resend(process.env.RESEND_API_KEY);
    return this._client;
  }

  buildResetUrl(token) {
    return `${this.frontendUrl}/reset-password?token=${encodeURIComponent(token)}`;
  }

  /**
   * Envía el enlace de recuperación. NUNCA lanza: si el correo falla se registra el error
   * y se devuelve { enviado:false }, para no revelar (ni romper) el flujo de "olvidé mi contraseña".
   */
  async sendPasswordReset(email, token, idioma) {
    const resetUrl = this.buildResetUrl(token);
    const client = this._getClient();

    if (!client) {
      console.log(`[EMAIL] (modo desarrollo, sin RESEND_API_KEY) Recuperación para: ${email}`);
      console.log(`[EMAIL] Enlace: ${resetUrl}`);
      return { enviado: false, modo: 'consola', resetUrl };
    }

    const t = getT(idioma, 'email');
    try {
      const { data, error } = await client.emails.send({
        from: this.fromEmail,
        to: email,
        subject: t('reset.subject'),
        html: this._templateReset(resetUrl, t),
        text: this._textoReset(resetUrl, t),
      });
      if (error) {
        console.error('[EMAIL] Resend rechazó el envío:', error.message || error);
        return { enviado: false, modo: 'resend', error: error.message || String(error) };
      }
      return { enviado: true, modo: 'resend', id: data && data.id };
    } catch (e) {
      console.error('[EMAIL] Error enviando con Resend:', e.message);
      return { enviado: false, modo: 'resend', error: e.message };
    }
  }

  _textoReset(resetUrl, t) {
    return [
      t('reset.heading'), '',
      t('reset.intro'),
      t('reset.instructions', { minutes: MINUTOS_VALIDEZ }), '',
      resetUrl, '',
      t('reset.ignore'),
    ].join('\n');
  }

  _templateReset(resetUrl, t) {
    const year = new Date().getFullYear();
    return `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <div style="background-color: #1F5C2E; padding: 24px; text-align: center;">
          <h1 style="color: white; margin: 0;">FinanSys</h1>
          <p style="color: #a8d5a2; margin: 8px 0 0;">${t('reset.tagline')}</p>
        </div>
        <div style="padding: 32px; background-color: #f9f9f9;">
          <h2 style="color: #1F5C2E;">${t('reset.heading')}</h2>
          <p>${t('reset.intro')}</p>
          <p>${t('reset.instructions', { minutes: MINUTOS_VALIDEZ })}</p>
          <div style="text-align: center; margin: 32px 0;">
            <a href="${resetUrl}"
               style="background-color: #1F5C2E; color: white; padding: 14px 28px;
                      text-decoration: none; border-radius: 8px; font-size: 16px;">
              ${t('reset.button')}
            </a>
          </div>
          <p style="color: #666; font-size: 13px;">${t('reset.linkFallback')}<br>
            <a href="${resetUrl}" style="color: #1F5C2E; word-break: break-all;">${resetUrl}</a></p>
          <p style="color: #666; font-size: 13px;">${t('reset.ignore')}</p>
        </div>
        <div style="padding: 16px; text-align: center; color: #999; font-size: 12px;">
          ${t('reset.footer', { year })}
        </div>
      </div>
    `;
  }
}

module.exports = new EmailService();
module.exports.EmailService = EmailService;
module.exports.MINUTOS_VALIDEZ = MINUTOS_VALIDEZ;