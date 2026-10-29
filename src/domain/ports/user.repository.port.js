// domain/ports/user.repository.port.js
// Puerto (interfaz) — define QUÉ operaciones existen sobre usuarios.
// El dominio solo conoce este contrato. No sabe si es PostgreSQL, MySQL u otro.

class UserRepositoryPort {
  async findByEmail(email)              { throw new Error('No implementado'); }
  async findById(id)                    { throw new Error('No implementado'); }
  async findAll()                       { throw new Error('No implementado'); }
  async create(email, hashedPassword, username) { throw new Error('No implementado'); }
  async updateProfile(id, campos)       { throw new Error('No implementado'); } // ← nuevo
  async findByUsername(username) { throw new Error('No implementado'); }
  async updateTema(uid, tema) { throw new Error('No implementado'); }
  async setSesionId(uid, sid)   { throw new Error('No implementado'); } // sesión única
  async clearSesionId(uid, sid) { throw new Error('No implementado'); }
}

module.exports = UserRepositoryPort;