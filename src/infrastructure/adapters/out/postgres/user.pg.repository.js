// infrastructure/adapters/out/postgres/user.pg.repository.js
// Adaptador de SALIDA — implementa UserRepositoryPort usando PostgreSQL.
// Si mañana cambiamos a MySQL, solo tocamos este archivo.

const UserRepositoryPort = require('../../../../domain/ports/user.repository.port');
const User               = require('../../../../domain/entities/user.entity');
const db                 = require('./connection.database');

class UserPgRepository extends UserRepositoryPort {

  async findByEmail(email) {
    const result = await db.query('SELECT * FROM users WHERE email = $1', [email]);
    if (!result.rows[0]) return null;
    return new User(result.rows[0]);
  }

  async findByUsername(username) {
    const result = await db.query(
      'SELECT * FROM users WHERE username = $1',
      [username]
    );
    if (!result.rows[0]) return null;
    return new User(result.rows[0]);
  }

  async findById(id) {
    const result = await db.query('SELECT * FROM users WHERE uid = $1', [id]);
    if (!result.rows[0]) return null;
    return new User(result.rows[0]);
  }

  async findAll() {
    const result = await db.query(
      'SELECT uid, email, nombre, username FROM users'
    );
    return result.rows;
  }

  async create(email, hashedPassword, nombre, username) {
    const result = await db.query(
      `INSERT INTO users (email, password, nombre, username) 
       VALUES ($1, $2, $3, $4) RETURNING *`,
      [email, hashedPassword, nombre, username]
    );
    return new User(result.rows[0]);
  }

  async updateProfile(uid, { nombre, username, password }) {
    const fields = [];
    const values = [];
    let i = 1;

    if (nombre) {
      fields.push(`nombre = $${i++}`);
      values.push(nombre);
    }

    if (username) {
      // Validar formato
      const regex = /^[a-zA-Z0-9_]{3,20}$/;
      if (!regex.test(username)) {
        const error = new Error('Username inválido: solo letras, números y _ (3-20 caracteres)');
        error.statusCode = 400;
        throw error;
      }
      fields.push(`username = $${i++}`);
      values.push(username);
    }

    if (password) {
      const bcrypt = require('bcryptjs');
      const hashed = await bcrypt.hash(password, 10);
      fields.push(`password = $${i++}`);
      values.push(hashed);
    }

    if (fields.length === 0) return null;

    values.push(uid);
    const result = await db.query(
      `UPDATE users SET ${fields.join(', ')} WHERE uid = $${i} 
       RETURNING uid, email, nombre, username, activo, created_at`,
      values
    );
    return result.rows[0];
  }
}

module.exports = UserPgRepository;