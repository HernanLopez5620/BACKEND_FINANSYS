// infrastructure/adapters/out/postgres/backup.pg.repository.js
// Adaptador de SALIDA: lee los datos de un usuario. Todas las consultas filtran
// por user_id; las columnas se listan una a una (nunca SELECT *) para que
// password, sesion_id u otros campos internos jamás salgan en el archivo.

const BackupRepositoryPort = require('../../../../domain/ports/backup.repository.port');
const db = require('./connection.database');

// 42P01 = la tabla no existe (instalaciones sin ese módulo): se devuelve lista vacía
const opcional = async (promesa) => {
  try { return (await promesa).rows; }
  catch (e) { if (e.code === '42P01') return []; throw e; }
};

class BackupPgRepository extends BackupRepositoryPort {
  async obtenerPerfil(userId) {
    const r = await db.query(
      `SELECT uid, email, nombre, username, tema, rol, created_at
         FROM users WHERE uid = $1`, [userId]);
    return r.rows[0] || null;
  }

  async obtenerCategorias(userId) {
    // Solo las categorías creadas por el usuario (las globales no son suyas)
    const r = await db.query(
      `SELECT id, nombre, icono, color, tipo, created_at
         FROM categorias WHERE user_id = $1 ORDER BY id`, [userId]);
    return r.rows;
  }

  async obtenerGastos(userId) {
    // fecha como texto YYYY-MM-DD: evita corrimientos de zona horaria
    const r = await db.query(
      `SELECT g.id, to_char(g.fecha, 'YYYY-MM-DD') AS fecha, g.tipo, g.monto,
              g.descripcion, g.categoria_id, c.nombre AS categoria, g.created_at
         FROM gastos g
         LEFT JOIN categorias c ON c.id = g.categoria_id
        WHERE g.user_id = $1
        ORDER BY g.fecha, g.id`, [userId]);
    return r.rows;
  }

  async obtenerPresupuestos(userId) {
    return opcional(db.query(
      `SELECT p.id, p.mes, p.anio, p.monto_limite, p.categoria_id,
              c.nombre AS categoria
         FROM presupuestos p
         LEFT JOIN categorias c ON c.id = p.categoria_id
        WHERE p.user_id = $1
        ORDER BY p.anio, p.mes, p.id`, [userId]));
  }

  async obtenerComprasExtranjeras(userId) {
    return opcional(db.query(
      `SELECT id, nombre, monto_origen, moneda_origen, monto_cop, tasa, created_at
         FROM compras_extranjeras WHERE user_id = $1 ORDER BY id`, [userId]));
  }
}

module.exports = BackupPgRepository;
