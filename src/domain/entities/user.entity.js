// domain/entities/user.entity.js
// Entidad pura — no depende de Express, pg, ni nada externo

class User {
  constructor({ id, uid, email, nombre, username, password, activo, tema, created_at, sesion_id, rol }) {
    this.uid        = uid || id;
    this.email      = email;
    this.nombre     = nombre;
    this.username   = username;
    this.password   = password;
    this.activo     = activo;
    this.tema       = tema || 'claro'; // ← nuevo
    this.created_at = created_at;
    this.rol        = rol || 'usuario';
    this.sesion_id  = sesion_id || null; // sesión única activa (nunca se expone)
  }

  toSafeObject() {
    const { password, sesion_id, ...safe } = this;
    return safe;
  }
}

module.exports = User;