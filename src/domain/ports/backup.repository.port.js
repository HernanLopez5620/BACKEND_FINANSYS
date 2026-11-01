// domain/ports/backup.repository.port.js
// Puerto: lectura de TODOS los datos de UN usuario (para su copia de seguridad).
// Nunca devuelve contraseña, sesión, ni tokens.

class BackupRepositoryPort {
  async obtenerPerfil(userId)          { throw new Error('No implementado'); }
  async obtenerCategorias(userId)      { throw new Error('No implementado'); }
  async obtenerGastos(userId)          { throw new Error('No implementado'); }
  async obtenerPresupuestos(userId)    { throw new Error('No implementado'); }
  async obtenerComprasExtranjeras(userId) { throw new Error('No implementado'); }
}

module.exports = BackupRepositoryPort;
