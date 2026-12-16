// infrastructure/adapters/out/postgres/user.pg.repository.js
// Adaptador de SALIDA — implementa UserRepositoryPort usando PostgreSQL.
// Si mañana cambiamos a MySQL, solo tocamos este archivo.
const { AppError } = require('../../../../shared/app-error');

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

  // foto_url: undefined = no tocar · null = quitar · texto = guardar (ya validado en el caso de uso)
  async updateProfile(uid, { nombre, username, password, foto_url }) {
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
        throw new AppError('VALIDATION_USERNAME_FORMAT');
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

    if (foto_url !== undefined) {
      fields.push(`foto_url = $${i++}`);
      values.push(foto_url);
    }

    if (fields.length === 0) return null;

    values.push(uid);
    const result = await db.query(
      `UPDATE users SET ${fields.join(', ')} WHERE uid = $${i} 
       RETURNING uid, email, nombre, username, activo, tema, rol, created_at, foto_url`,
      values
    );
    return result.rows[0];
  }

  // Sesión única: guardar el sid activo reemplaza (y por tanto invalida) al anterior
  async setFoto(uid, fotoUrl) {
    await db.query('UPDATE users SET foto_url = $1 WHERE uid = $2', [fotoUrl, uid]);
  }

  async setSesionId(uid, sid) {
    await db.query('UPDATE users SET sesion_id = $1 WHERE uid = $2', [sid, uid]);
  }

  // Solo borra la sesión si sigue siendo la misma (no cierra una sesión más nueva)
  async clearSesionId(uid, sid) {
    await db.query(
      'UPDATE users SET sesion_id = NULL WHERE uid = $1 AND sesion_id = $2',
      [uid, sid]
    );
  }

  async updateTema(uid, tema) {
    const result = await db.query(
      `UPDATE users SET tema = $1 WHERE uid = $2
       RETURNING uid, email, nombre, username, activo, tema, rol, created_at`,
      [tema, uid]
    );
    return result.rows[0];
  }
}

module.exports = UserPgRepository;