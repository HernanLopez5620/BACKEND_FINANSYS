// infrastructure/adapters/out/postgres/importacion.pg.repository.js
const db = require('./connection.database');

class ImportacionPgRepository {
  // Categorías que el usuario puede usar: las generales (user_id NULL) y las suyas
  async categoriasDisponibles(userId) {
    const { rows } = await db.query(
      'SELECT id, nombre FROM categorias WHERE user_id IS NULL OR user_id = $1', [userId]
    );
    return rows;
  }

  // Movimientos que ya existen entre dos fechas, para detectar duplicados
  async existentes(userId, desde, hasta) {
    const { rows } = await db.query(
      `SELECT to_char(fecha, 'YYYY-MM-DD') AS fecha, monto, tipo, categoria_id, descripcion
         FROM gastos
        WHERE user_id = $1 AND fecha BETWEEN $2::date AND $3::date`,
      [userId, desde, hasta]
    );
    return rows;
  }

  // Todo o nada: si una fila falla, no se guarda ninguna
  async insertarVarios(userId, filas) {
    const client = await db.connect();
    try {
      await client.query('BEGIN');
      for (const f of filas) {
        await client.query(
          `INSERT INTO gastos (user_id, categoria_id, monto, descripcion, fecha, tipo)
           VALUES ($1,$2,$3,$4,$5,$6)`,
          [userId, f.categoria_id, f.monto, f.descripcion, f.fecha, f.tipo]
        );
      }
      await client.query('COMMIT');
      return filas.length;
    } catch (e) {
      await client.query('ROLLBACK').catch(() => {});
      throw e;
    } finally {
      client.release();
    }
  }
}

module.exports = ImportacionPgRepository;