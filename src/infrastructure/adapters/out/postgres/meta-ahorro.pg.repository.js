// infrastructure/adapters/out/postgres/meta-ahorro.pg.repository.js
const Port = require('../../../../domain/ports/meta-ahorro.repository.port');
const db   = require('./connection.database');

const SELECT_META = `
  SELECT m.id, m.nombre, m.icono, m.monto_objetivo,
         to_char(m.fecha_limite, 'YYYY-MM-DD') AS fecha_limite,
         to_char(m.created_at,   'YYYY-MM-DD') AS creada,
         COALESCE((SELECT SUM(a.monto) FROM aportes_meta a WHERE a.meta_id = m.id), 0) AS ahorrado
    FROM metas_ahorro m`;

class MetaAhorroPgRepository extends Port {

  async create(userId, d) {
    const { rows } = await db.query(
      `INSERT INTO metas_ahorro (user_id, nombre, icono, monto_objetivo, fecha_limite)
       VALUES ($1,$2,$3,$4,$5) RETURNING id`,
      [userId, d.nombre, d.icono, d.monto_objetivo, d.fecha_limite]
    );
    return this.findById(rows[0].id, userId);
  }

  async findByUser(userId) {
    const { rows } = await db.query(`${SELECT_META} WHERE m.user_id = $1 ORDER BY m.id DESC`, [userId]);
    return rows;
  }

  async findById(id, userId) {
    const { rows } = await db.query(`${SELECT_META} WHERE m.id = $1 AND m.user_id = $2`, [id, userId]);
    return rows[0] || null;
  }

  // `fecha_limite` solo se toca si viene en `c` (así se puede quitar con null)
  async update(id, userId, c) {
    const { rowCount } = await db.query(
      `UPDATE metas_ahorro SET
         nombre         = COALESCE($3, nombre),
         icono          = COALESCE($4, icono),
         monto_objetivo = COALESCE($5, monto_objetivo),
         fecha_limite   = CASE WHEN $6 THEN $7::date ELSE fecha_limite END
       WHERE id = $1 AND user_id = $2`,
      [id, userId, c.nombre ?? null, c.icono ?? null, c.monto_objetivo ?? null,
       c.fecha_limite !== undefined, c.fecha_limite ?? null]
    );
    return rowCount > 0 ? this.findById(id, userId) : null;
  }

  async delete(id, userId) {
    const { rowCount } = await db.query('DELETE FROM metas_ahorro WHERE id = $1 AND user_id = $2', [id, userId]);
    return rowCount > 0;
  }

  // Un solo INSERT que solo entra si el total resultante no queda por debajo de cero
  async addAporte(metaId, userId, d) {
    const { rows } = await db.query(
      `INSERT INTO aportes_meta (meta_id, user_id, monto, fecha, nota)
       SELECT m.id, m.user_id, $3::numeric, $4::date, $5
         FROM metas_ahorro m
        WHERE m.id = $1 AND m.user_id = $2
          AND COALESCE((SELECT SUM(a.monto) FROM aportes_meta a WHERE a.meta_id = m.id), 0) + $3::numeric >= 0
       RETURNING id`,
      [metaId, userId, d.monto, d.fecha, d.nota]
    );
    return rows[0] ? { id: rows[0].id } : null;
  }

  async findAportes(metaId, userId) {
    const { rows } = await db.query(
      `SELECT id, monto, nota, to_char(fecha, 'YYYY-MM-DD') AS fecha
         FROM aportes_meta
        WHERE meta_id = $1 AND user_id = $2
        ORDER BY fecha DESC, id DESC
        LIMIT 100`,
      [metaId, userId]
    );
    return rows;
  }

  async findAporte(aporteId, metaId, userId) {
    const { rows } = await db.query(
      'SELECT id, monto FROM aportes_meta WHERE id = $1 AND meta_id = $2 AND user_id = $3',
      [aporteId, metaId, userId]
    );
    return rows[0] || null;
  }

  async deleteAporte(aporteId, metaId, userId) {
    const { rowCount } = await db.query(
      `DELETE FROM aportes_meta a
        WHERE a.id = $1 AND a.meta_id = $2 AND a.user_id = $3
          AND COALESCE((SELECT SUM(x.monto) FROM aportes_meta x WHERE x.meta_id = $2), 0) - a.monto >= 0`,
      [aporteId, metaId, userId]
    );
    return rowCount > 0;
  }
}

module.exports = MetaAhorroPgRepository;