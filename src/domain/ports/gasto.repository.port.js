// domain/ports/gasto.repository.port.js
class GastoRepositoryPort {
  async findByUser(userId, filtros)               { throw new Error('No implementado'); }
  async findById(id, userId)                      { throw new Error('No implementado'); }
  async create(userId, categoriaId, monto, descripcion, fecha, tipo) { throw new Error('No implementado'); }
  async update(id, userId, campos)                { throw new Error('No implementado'); }
  async delete(id, userId)                        { throw new Error('No implementado'); }
  async resumenMes(userId, mes, anio)             { throw new Error('No implementado'); }
  async porCategoria(userId, mes, anio)           { throw new Error('No implementado'); }
  async comparacionMensual(userId)                { throw new Error('No implementado'); }
}

module.exports = GastoRepositoryPort;
