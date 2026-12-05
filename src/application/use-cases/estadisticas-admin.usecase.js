// application/use-cases/estadisticas-admin.usecase.js
// Caso de uso del dashboard estadístico del administrador (solo lectura).

const {
  normalizarDias, armarEstadisticas, MINUTOS_INACTIVIDAD_SESION,
} = require('../../domain/services/estadisticas');

class EstadisticasAdminUseCase {
  constructor(estadisticasRepository) { this.estadisticasRepository = estadisticasRepository; }

  async execute({ dias } = {}) {
    const rango = normalizarDias(dias);
    const datos = await this.estadisticasRepository.obtener(rango, MINUTOS_INACTIVIDAD_SESION);
    return armarEstadisticas({ dias: rango, ...datos });
  }
}

module.exports = { EstadisticasAdminUseCase };