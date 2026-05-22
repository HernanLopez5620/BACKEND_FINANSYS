// domain/entities/user.entity.js
// Entidad pura — no depende de Express, pg, ni nada externo

class User {
  constructor({ id, uid, email, nombre, username, password, activo, created_at }) {
    this.uid        = uid || id;
    this.email      = email;
    this.nombre     = nombre;     // ← nombre real (Juan Carlos)
    this.username   = username;   // ← usuario de login (JuanCa123)
    this.password   = password;
    this.activo     = activo;
    this.created_at = created_at;
  }

  toSafeObject() {
    const { password, ...safe } = this;
    return safe;
  }
}
module.exports = User;
