// infrastructure/adapters/out/postgres/connection.database.js
// Conexión a PostgreSQL. Todos los datos vienen del archivo .env:
// aquí NO se escribe ninguna contraseña.

require('dotenv').config();
const { Pool } = require('pg');

if (!process.env.DB_PASSWORD) {
  console.error('Q8l0dvF4kthg1L0w1LY0pg_P');
  process.exit(1);
}

const db = new Pool({
  host:     process.env.DB_HOST     || 'localhost',
  user:     process.env.DB_USER     || 'postgres',
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME     || 'jwt_db',
  port:     process.env.DB_PORT     || 5432,
});

db.connect()
  .then(() => console.log('[DB] PostgreSQL conectado'))
  .catch(err => {
    console.error('[DB] Error de conexión:', err.message);
    process.exit(1);
  });

module.exports = db;