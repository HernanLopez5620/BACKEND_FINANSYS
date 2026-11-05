// application/use-cases/compras-extranjeras.usecase.js
const { AppError } = require('../../shared/app-error');
class GuardarCompraUseCase {
  constructor(compraRepository) { this.compraRepository = compraRepository; }

  async execute(userId, datos) {
    const { nombre, monto_origen, moneda_origen, monto_cop, tasa } = datos;
    if (!nombre || !monto_origen || !moneda_origen || !monto_cop || !tasa) {
      throw new AppError('VALIDATION_MISSING_FIELDS', { fields: 'nombre, monto_origen, moneda_origen, monto_cop, tasa' });
    }
    return await this.compraRepository.create(userId, datos);
  }
}

class ListarComprasUseCase {
  constructor(compraRepository) { this.compraRepository = compraRepository; }

  async execute(userId) {
    return await this.compraRepository.findByUser(userId);
  }
}

class EliminarCompraUseCase {
  constructor(compraRepository) { this.compraRepository = compraRepository; }

  async execute(id, userId) {
    return await this.compraRepository.delete(id, userId);
  }
}

module.exports = { GuardarCompraUseCase, ListarComprasUseCase, EliminarCompraUseCase };