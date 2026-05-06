// domain/entities/user.entity.js
// Entidad pura — no depende de Express, pg, ni nada externo

class User {
  constructor({ id, uid, email, username, password, created_at }) {
    this.uid        = uid || id; // acepta ambos nombres de columna
    this.email      = email;
    this.username   = username;
    this.password   = password;   // hash
    this.created_at = created_at;
  }

  // Devuelve el usuario sin el campo password (para respuestas HTTP)
  toSafeObject() {
    const { password, ...safe } = this; // uid queda incluido
    return safe;
  }
}

module.exports = User;