// domain/ports/google-verifier.port.js
// Puerto: verifica un ID token de Google y devuelve los datos del usuario de Google.
// Debe lanzar un error si el token es falso, está vencido o es de otra aplicación.

class GoogleVerifierPort {
  // → { email, emailVerified, nombre, sub }
  async verificar(idToken) { throw new Error('No implementado'); }
}

module.exports = GoogleVerifierPort;
