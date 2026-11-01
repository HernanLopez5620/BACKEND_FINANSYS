// application/use-cases/backup.usecase.js
// Caso de uso: copia de seguridad (descarga de datos) del usuario autenticado.
// El userId viene del token, nunca del cliente.

const aError = (msg, status = 400) => { const e = new Error(msg); e.statusCode = status; return e; };

class BackupUseCase {
  constructor({ backupRepository }) {
    this.backupRepository = backupRepository;
  }

  async execute({ userId }) {
    const [perfil, categorias, gastos, presupuestos, compras] = await Promise.all([
      this.backupRepository.obtenerPerfil(userId),
      this.backupRepository.obtenerCategorias(userId),
      this.backupRepository.obtenerGastos(userId),
      this.backupRepository.obtenerPresupuestos(userId),
      this.backupRepository.obtenerComprasExtranjeras(userId),
    ]);
    if (!perfil) throw aError('Usuario no encontrado', 404);

    const ahora = new Date();
    const contenido = {
      aplicacion: 'FinanSys',
      version_backup: 1,
      generado_en: ahora.toISOString(),
      aviso: 'Copia de tus datos personales. No incluye contraseñas.',
      perfil,
      resumen: {
        categorias: categorias.length,
        movimientos: gastos.length,
        presupuestos: presupuestos.length,
        compras_extranjeras: compras.length,
      },
      categorias,
      movimientos: gastos,
      presupuestos,
      compras_extranjeras: compras,
    };

    const buffer = Buffer.from(JSON.stringify(contenido, null, 2), 'utf8');
    const p = (n) => String(n).padStart(2, '0');
    const nombreArchivo =
      `FinanSys_backup_${ahora.getUTCFullYear()}-${p(ahora.getUTCMonth() + 1)}-${p(ahora.getUTCDate())}.json`;

    return { buffer, mime: 'application/json; charset=utf-8', nombreArchivo };
  }
}

module.exports = BackupUseCase;
