
const UserRepositoryPort = require('../../../../domain/ports/user.repository.port');
const User               = require('../../../../domain/entities/user.entity');
const db                 = require('./connection.database');

class UserPgRepository extends UserRepositoryPort {

  async findByEmail(email) {
    const result = await db.query(
      'SELECT * FROM users WHERE email = $1',
      [email]
    );
    if (!result.rows[0]) return null;
    return new User(result.rows[0]);
  }

  async findById(id) {
    const result = await db.query(
      'SELECT * FROM users WHERE id = $1',
      [id]
    );
    if (!result.rows[0]) return null;
    return new User(result.rows[0]);
  }

  async findAll() {
    const result = await db.query(
      'SELECT id, email, username FROM users'
    );
    return result.rows;
  }

  async create(email, hashedPassword, username) {
    const result = await db.query(
      'INSERT INTO users (email, password, username) VALUES ($1, $2, $3) RETURNING *',
      [email, hashedPassword, username]
    );
    console.log('ROW:', result.rows[0]);
    return new User(result.rows[0]);
  }
}

module.exports = UserPgRepository;
