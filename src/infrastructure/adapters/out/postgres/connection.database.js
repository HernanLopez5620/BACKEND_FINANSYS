// infrastructure/adapters/out/postgres/connection.database.js
// Igual que tu conexión original, solo movida al lugar correcto.

require('dotenv').config();
const { Pool } = require('pg');

const db = new Pool({
  host:     process.env.DB_HOST     || 'localhost',
  user:     process.env.DB_USER     || 'postgres',
  password: process.env.DB_PASSWORD || 'crmh1320',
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
