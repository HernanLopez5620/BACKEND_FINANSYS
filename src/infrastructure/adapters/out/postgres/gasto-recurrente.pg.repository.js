// infrastructure/adapters/out/postgres/gasto-recurrente.pg.repository.js
const Port = require('../../../../domain/ports/gasto-recurrente.repository.port');
const db   = require('./connection.database');

// Las fechas salen como texto 'YYYY-MM-DD' (sin conversión de zona horaria)
const COLUMNAS = `r.id, r.categoria_id, r.monto, r.descripcion, r.tipo, r.frecuencia, r.activo,
  to_char(r.fecha_inicio,  'YYYY-MM-DD') AS fecha_inicio,
  to_char(r.proxima_fecha, 'YYYY-MM-DD') AS proxima_fecha,
  to_char(r.fecha_fin,     'YYYY-MM-DD') AS fecha_fin`;

class GastoRecurrentePgRepository extends Port {

  async create(userId, d) {
    const { rows } = await db.query(
      `INSERT INTO gastos_recurrentes
         (user_id, categoria_id, monto, descripcion, tipo, frecuencia, fecha_inicio, proxima_fecha, fecha_fin)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$7,$8)
       RETURNING id`,
      [userId, d.categoria_id, d.monto, d.descripcion, d.tipo, d.frecuencia, d.fecha_inicio, d.fecha_fin]
    );
    return this.findById(rows[0].id, userId);
  }

  async findByUser(userId) {
    const { rows } = await db.query(
      `SELECT ${COLUMNAS}, c.nombre AS categoria, c.icono, c.color
         FROM gastos_recurrentes r
         JOIN categorias c ON c.id = r.categoria_id
        WHERE r.user_id = $1
        ORDER BY r.activo DESC, r.proxima_fecha ASC, r.id ASC`,
      [userId]
    );
    return rows;
  }

  async findById(id, userId) {
    const { rows } = await db.query(
      `SELECT ${COLUMNAS}, c.nombre AS categoria, c.icono, c.color
         FROM gastos_recurrentes r
         JOIN categorias c ON c.id = r.categoria_id
        WHERE r.id = $1 AND r.user_id = $2`,
      [id, userId]
    );
    return rows[0] || null;
  }

  async update(id, userId, c) {
    const { rowCount } = await db.query(
      `UPDATE gastos_recurrentes SET
         categoria_id  = COALESCE($3, categoria_id),
         monto         = COALESCE($4, monto),
         descripcion   = COALESCE($5, descripcion),
         tipo          = COALESCE($6, tipo),
         frecuencia    = COALESCE($7, frecuencia),
         proxima_fecha = COALESCE($8::date, proxima_fecha),
         fecha_fin     = CASE WHEN $9::boolean THEN $10::date ELSE fecha_fin END,
         activo        = COALESCE($11, activo)
       WHERE id = $1 AND user_id = $2`,
      [id, userId, c.categoria_id ?? null, c.monto ?? null, c.descripcion ?? null, c.tipo ?? null,
       c.frecuencia ?? null, c.proxima_fecha ?? null,
       c.fecha_fin !== undefined, c.fecha_fin ?? null, c.activo ?? null]
    );
    return rowCount > 0 ? this.findById(id, userId) : null;
  }

  async delete(id, userId) {
    const { rowCount } = await db.query(
      'DELETE FROM gastos_recurrentes WHERE id = $1 AND user_id = $2', [id, userId]
    );
    return rowCount > 0;
  }

  async findVencidas(userId, hoy) {
    const { rows } = await db.query(
      `SELECT r.user_id, ${COLUMNAS}
         FROM gastos_recurrentes r
        WHERE r.user_id = $1 AND r.activo = TRUE AND r.proxima_fecha <= $2::date`,
      [userId, hoy]
    );
    return rows;
  }

  /**
   * Una transacción por regla. El UPDATE exige que `proxima_fecha` siga siendo la que leímos:
   * si dos peticiones procesan a la vez, solo una gana y no se duplican movimientos.
   * Devuelve cuántos movimientos se crearon.
   */
  async registrarGeneracion(regla, fechas, proxima, activa) {
    const client = await db.connect();
    try {
      await client.query('BEGIN');
      const upd = await client.query(
        `UPDATE gastos_recurrentes SET proxima_fecha = $3::date, activo = $4
          WHERE id = $1 AND user_id = $5 AND proxima_fecha = $2::date AND activo = TRUE`,
        [regla.id, regla.proxima_fecha, proxima, activa, regla.user_id]
      );
      if (upd.rowCount === 0) { await client.query('ROLLBACK'); return 0; }
      for (const fecha of fechas) {
        await client.query(
          `INSERT INTO gastos (user_id, categoria_id, monto, descripcion, fecha, tipo, recurrente_id)
           VALUES ($1,$2,$3,$4,$5,$6,$7)`,
          [regla.user_id, regla.categoria_id, regla.monto, regla.descripcion, fecha, regla.tipo, regla.id]
        );
      }
      await client.query('COMMIT');
      return fechas.length;
    } catch (e) {
      await client.query('ROLLBACK').catch(() => {});
      throw e;
    } finally {
      client.release();
    }
  }
}

module.exports = GastoRecurrentePgRepository;