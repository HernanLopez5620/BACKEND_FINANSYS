// domain/ports/gasto-recurrente.repository.port.js
class GastoRecurrenteRepositoryPort {
  async create(userId, datos)              { throw new Error('No implementado'); }
  async findByUser(userId)                 { throw new Error('No implementado'); }
  async findById(id, userId)               { throw new Error('No implementado'); }
  async update(id, userId, campos)         { throw new Error('No implementado'); }
  async delete(id, userId)                 { throw new Error('No implementado'); }
  async findVencidas(userId, hoy)          { throw new Error('No implementado'); }
  // Inserta los movimientos y adelanta la regla en una sola transacción
  async registrarGeneracion(regla, fechas, proxima, activa) { throw new Error('No implementado'); }
}
module.exports = GastoRecurrenteRepositoryPort;