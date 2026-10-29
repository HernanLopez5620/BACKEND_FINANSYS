// domain/ports/admin.repository.port.js
// Puerto — operaciones de consulta del panel de administrador.
// Ninguna operación devuelve contraseñas.

class AdminRepositoryPort {
  async resumen()                  { throw new Error('No implementado'); }
  async listarUsuarios(busqueda)   { throw new Error('No implementado'); }
  async listarLogs(filtros)        { throw new Error('No implementado'); }
}

module.exports = AdminRepositoryPort;