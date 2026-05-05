// application/use-cases/gastos/gastos.usecase.js
// Todos los casos de uso de gastos en un solo archivo
 
class CrearGastoUseCase {
  constructor(gastoRepository) { this.gastoRepository = gastoRepository; }
 
  async execute({ userId, categoria_id, monto, descripcion, fecha, tipo = 'gasto' }) {
    if (!monto || !fecha) {
      const error = new Error('monto y fecha son requeridos');
      error.statusCode = 400;
      throw error;
    }
 
    if (!categoria_id) {
      if (tipo === 'ingreso') categoria_id = 6;
      else if (tipo === 'ahorro') categoria_id = 7;
      else {
        const error = new Error('categoria_id es requerido para gastos');
        error.statusCode = 400;
        throw error;
      }
    }
 
    return await this.gastoRepository.create(userId, categoria_id, monto, descripcion, fecha, tipo);
  }
}
 
class ListarGastosUseCase {
  constructor(gastoRepository) { this.gastoRepository = gastoRepository; }
 
  async execute(userId, filtros) {
    return await this.gastoRepository.findByUser(userId, filtros);
  }
}
 
class EliminarGastoUseCase {
  constructor(gastoRepository) { this.gastoRepository = gastoRepository; }
 
  async execute(id, userId) {
    const gasto = await this.gastoRepository.findById(id, userId);
    if (!gasto) {
      const error = new Error('Gasto no encontrado');
      error.statusCode = 404;
      throw error;
    }
    return await this.gastoRepository.delete(id, userId);
  }
}
 
class ActualizarGastoUseCase {
  constructor(gastoRepository) { this.gastoRepository = gastoRepository; }
 
  async execute(id, userId, campos) {
    const gasto = await this.gastoRepository.findById(id, userId);
    if (!gasto) {
      const error = new Error('Gasto no encontrado');
      error.statusCode = 404;
      throw error;
    }
    return await this.gastoRepository.update(id, userId, campos);
  }
}
 
class ResumenMesUseCase {
  constructor(gastoRepository) { this.gastoRepository = gastoRepository; }

  async execute(userId, mes, anio) {
    const rows = await this.gastoRepository.resumenMes(userId, mes, anio);
    const resumen = { ingresos: 0, gastos: 0, ahorro: 0 };
    rows.forEach(r => {
      if (r.tipo === 'ingreso') resumen.ingresos = Number(r.total);
      if (r.tipo === 'gasto')   resumen.gastos   = Number(r.total);
      if (r.tipo === 'ahorro')  resumen.ahorro   = Number(r.total);
    });
    resumen.balance = resumen.ingresos - resumen.gastos;
    return resumen;
  }
}
 
class PorCategoriaUseCase {
  constructor(gastoRepository) { this.gastoRepository = gastoRepository; }
 
  async execute(userId, mes, anio) {
    return await this.gastoRepository.porCategoria(userId, mes, anio);
  }
}
 
class ComparacionMensualUseCase {
  constructor(gastoRepository) { this.gastoRepository = gastoRepository; }
 
  async execute(userId) {
    return await this.gastoRepository.comparacionMensual(userId);
  }
}
 
module.exports = {
  CrearGastoUseCase,
  ListarGastosUseCase,
  EliminarGastoUseCase,
  ActualizarGastoUseCase,
  ResumenMesUseCase,
  PorCategoriaUseCase,
  ComparacionMensualUseCase,
};
 