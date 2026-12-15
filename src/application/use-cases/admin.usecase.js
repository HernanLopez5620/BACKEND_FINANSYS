// application/use-cases/admin.usecase.js
// Casos de uso del panel de administrador (solo lectura).
const { AppError } = require('../../shared/app-error');

class ResumenAdminUseCase {
  constructor(adminRepository) { this.adminRepository = adminRepository; }
  async execute() { return this.adminRepository.resumen(); }
}

class ListarUsuariosAdminUseCase {
  constructor(adminRepository) { this.adminRepository = adminRepository; }
  async execute({ q } = {}) {
    const busqueda = (q || '').toString().trim().slice(0, 100);
    return this.adminRepository.listarUsuarios(busqueda || null);
  }
}

class ListarLogsAdminUseCase {
  constructor(adminRepository) { this.adminRepository = adminRepository; }

  async execute({ uid, q, metodo, errores, page, limit } = {}) {
    const metodos = ['GET', 'POST', 'PUT', 'DELETE'];
    const m = (metodo || '').toString().toUpperCase();

    const uidNum = uid !== undefined && uid !== '' ? parseInt(uid, 10) : null;
    if (uid !== undefined && uid !== '' && Number.isNaN(uidNum)) {
      throw new AppError('VALIDATION_INVALID_UID');
    }

    // Búsqueda por persona (nombre, usuario o correo): sin espacios sobrantes, máx. 100 letras.
    const busqueda = (q || '').toString().trim().slice(0, 100);

    return this.adminRepository.listarLogs({
      uid:         uidNum,
      q:           busqueda || null,
      metodo:      metodos.includes(m) ? m : null,
      soloErrores: errores === 'true' || errores === true,
      page:        Math.max(parseInt(page, 10)  || 1, 1),
      limit:       Math.min(Math.max(parseInt(limit, 10) || 30, 1), 100),
    });
  }
}

module.exports = { ResumenAdminUseCase, ListarUsuariosAdminUseCase, ListarLogsAdminUseCase };