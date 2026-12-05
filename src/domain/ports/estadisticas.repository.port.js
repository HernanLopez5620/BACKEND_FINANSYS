// domain/ports/estadisticas.repository.port.js
// Puerto — consultas estadísticas del panel de administrador (solo lectura).
// Ninguna operación devuelve contraseñas ni datos privados de los movimientos.

class EstadisticasRepositoryPort {
  // Devuelve { semanas, actividad, movimientos, categorias, sesiones, porUsuario }
  async obtener(dias, minutosInactividad) { throw new Error('No implementado'); }
}

module.exports = EstadisticasRepositoryPort;