// infrastructure/adapters/out/postgres/gasto.pg.repository.js
const GastoRepositoryPort = require('../../../../domain/ports/gasto.repository.port');
const Gasto               = require('../../../../domain/entities/gasto.entity');
const db                  = require('./connection.database');

class GastoPgRepository extends GastoRepositoryPort {

  async findByUser(userId, { mes, anio, tipo, limite = 50, pagina = 1 } = {}) {
  let sql = `
    SELECT g.id, g.monto, g.descripcion, g.fecha, g.tipo,
           c.nombre AS categoria, c.icono, c.color
    FROM gastos g
    JOIN categorias c ON c.id = g.categoria_id
    WHERE g.user_id = $1
    `;
    const params = [userId];
    let i = 2;

    if (mes && anio) { 
      sql += ` AND EXTRACT(MONTH FROM g.fecha) = $${i++} AND EXTRACT(YEAR FROM g.fecha) = $${i++}`; 
      params.push(mes, anio); 
    }
    if (tipo) { 
      sql += ` AND g.tipo = $${i++}`; 
      params.push(tipo); 
    }

    sql += ` ORDER BY g.fecha DESC, g.id DESC LIMIT $${i++} OFFSET $${i++}`;
    params.push(parseInt(limite), (parseInt(pagina) - 1) * parseInt(limite));

    const { rows } = await db.query(sql, params);
    return rows;
  }

  async findById(id, userId) {
    const { rows } = await db.query(
      'SELECT * FROM gastos WHERE id = $1 AND user_id = $2',
      [id, userId]
    );
    return rows[0] ? new Gasto(rows[0]) : null;
  }

  async create(userId, categoriaId, monto, descripcion, fecha, tipo) {
    const { rows } = await db.query(
      `INSERT INTO gastos (user_id, categoria_id, monto, descripcion, fecha, tipo)
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
      [userId, categoriaId, monto, descripcion || '', fecha, tipo]
    );
    return new Gasto(rows[0]);
  }

  async update(id, userId, { categoria_id, monto, descripcion, fecha, tipo }) {
    const { rows } = await db.query(
      `UPDATE gastos SET
         categoria_id = COALESCE($1, categoria_id),
         monto        = COALESCE($2, monto),
         descripcion  = COALESCE($3, descripcion),
         fecha        = COALESCE($4, fecha),
         tipo         = COALESCE($5, tipo),
         updated_at   = NOW()
       WHERE id = $6 AND user_id = $7 RETURNING *`,
      [categoria_id, monto, descripcion, fecha, tipo, id, userId]
    );
    return rows[0] ? new Gasto(rows[0]) : null;
  }

  async delete(id, userId) {
    const { rowCount } = await db.query(
      'DELETE FROM gastos WHERE id = $1 AND user_id = $2',
      [id, userId]
    );
    return rowCount > 0;
  }

  async resumenMes(userId, mes, anio) {
    const { rows } = await db.query(
      `SELECT tipo, SUM(monto) AS total
       FROM gastos
       WHERE user_id = $1
         AND EXTRACT(MONTH FROM fecha) = $2
         AND EXTRACT(YEAR FROM fecha)  = $3
       GROUP BY tipo`,
      [userId, mes, anio]
    );
    return rows;
  }

  async porCategoria(userId, mes, anio) {
    const { rows } = await db.query(
      `SELECT c.nombre, c.icono, c.color, SUM(g.monto) AS total
       FROM gastos g
       JOIN categorias c ON c.id = g.categoria_id
       WHERE g.user_id = $1 AND g.tipo = 'gasto'
         AND EXTRACT(MONTH FROM g.fecha) = $2
         AND EXTRACT(YEAR FROM g.fecha)  = $3
       GROUP BY c.id
       ORDER BY total DESC`,
      [userId, mes, anio]
    );
    return rows;
  }

  async comparacionMensual(userId) {
    const { rows } = await db.query(
      `SELECT EXTRACT(YEAR FROM fecha)  AS anio,
              EXTRACT(MONTH FROM fecha) AS mes,
              SUM(CASE WHEN tipo='gasto'   THEN monto ELSE 0 END) AS gastos,
              SUM(CASE WHEN tipo='ingreso' THEN monto ELSE 0 END) AS ingresos
       FROM gastos
       WHERE user_id = $1
         AND fecha >= NOW() - INTERVAL '6 months'
       GROUP BY anio, mes
       ORDER BY anio, mes`,
      [userId]
    );
    return rows;
  }
}

module.exports = GastoPgRepository;
