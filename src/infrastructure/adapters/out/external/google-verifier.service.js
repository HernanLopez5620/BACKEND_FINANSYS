// infrastructure/adapters/out/external/google-verifier.service.js
// Adaptador de SALIDA: valida el ID token con las claves públicas de Google.
// Comprueba firma, vencimiento y que el token fue emitido PARA ESTA aplicación
// (audience = GOOGLE_CLIENT_ID). No necesita ningún "secreto" de Google.
const { AppError } = require('../../../../shared/app-error');

const { OAuth2Client } = require('google-auth-library');
const GoogleVerifierPort = require('../../../../domain/ports/google-verifier.port');

class GoogleVerifierService extends GoogleVerifierPort {
  constructor(clientId = process.env.GOOGLE_CLIENT_ID) {
    super();
    this.clientId = clientId;
    this.client = clientId ? new OAuth2Client(clientId) : null;
  }

  async verificar(idToken) {
    if (!this.client) {
      throw new AppError('AUTH_GOOGLE_NOT_CONFIGURED');
    }
    try {
      const ticket = await this.client.verifyIdToken({ idToken, audience: this.clientId });
      const p = ticket.getPayload();
      return {
        email: (p.email || '').toLowerCase(),
        emailVerified: p.email_verified === true,
        nombre: p.name || p.given_name || '',
        foto: p.picture || null,
        sub: p.sub,
      };
    } catch (_) {
      throw new AppError('AUTH_GOOGLE_TOKEN_INVALID');
    }
  }
}

module.exports = GoogleVerifierService;