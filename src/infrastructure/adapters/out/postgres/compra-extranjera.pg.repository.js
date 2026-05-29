// infrastructure/adapters/out/postgres/compra-extranjera.pg.repository.js
const CompraExtranjeraRepositoryPort = require('../../../../domain/ports/compra-extranjera.repository.port');
const db = require('./connection.database');

class CompraExtranjerapgRepository extends CompraExtranjeraRepositoryPort {

  async create(userId, { nombre, monto_origen, moneda_origen, monto_cop, tasa }) {
    const result = await db.query(
      `INSERT INTO compras_extranjeras 
        (user_id, nombre, monto_origen, moneda_origen, monto_cop, tasa)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [userId, nombre, monto_origen, moneda_origen, monto_cop, tasa]
    );
    return result.rows[0];
  }

  async findByUser(userId) {
    const result = await db.query(
      `SELECT * FROM compras_extranjeras 
       WHERE user_id = $1 
       ORDER BY created_at DESC`,
      [userId]
    );
    return result.rows;
  }

  async delete(id, userId) {
    await db.query(
      `DELETE FROM compras_extranjeras WHERE id = $1 AND user_id = $2`,
      [id, userId]
    );
  }
}

module.exports = CompraExtranjerapgRepository;

