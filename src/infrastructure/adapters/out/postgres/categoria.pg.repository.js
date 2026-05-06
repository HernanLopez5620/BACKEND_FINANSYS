// infrastructure/adapters/out/postgres/categoria.pg.repository.js
const db = require('./connection.database');

class CategoriaPgRepository {
  async findAll(userId) {
    const { rows } = await db.query(
      'SELECT * FROM categorias WHERE user_id IS NULL OR user_id = $1 ORDER BY nombre',
      [userId]
    );
    return rows;
  }

  async create(userId, nombre, icono, color, tipo) {
    const { rows } = await db.query(
      `INSERT INTO categorias (user_id, nombre, icono, color, tipo)
       VALUES ($1, $2, $3, $4, $5) RETURNING *`,
      [userId, nombre, icono || 'tag', color || '#1D9E75', tipo || 'gasto']
    );
    return rows[0];
  }
}

module.exports = CategoriaPgRepository;
