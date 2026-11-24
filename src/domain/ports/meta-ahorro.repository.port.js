// domain/ports/meta-ahorro.repository.port.js
class MetaAhorroRepositoryPort {
  async create(userId, datos)                 { throw new Error('No implementado'); }
  async findByUser(userId)                    { throw new Error('No implementado'); }
  async findById(id, userId)                  { throw new Error('No implementado'); }
  async update(id, userId, campos)            { throw new Error('No implementado'); }
  async delete(id, userId)                    { throw new Error('No implementado'); }
  // Devuelve el aporte creado, o null si el retiro dejaría la meta en negativo
  async addAporte(metaId, userId, datos)      { throw new Error('No implementado'); }
  async findAportes(metaId, userId)           { throw new Error('No implementado'); }
  async findAporte(aporteId, metaId, userId)  { throw new Error('No implementado'); }
  // Devuelve false si al quitarlo la meta quedaría en negativo
  async deleteAporte(aporteId, metaId, userId) { throw new Error('No implementado'); }
}
module.exports = MetaAhorroRepositoryPort;