// scripts/crear-admin.js
// Crea (o asciende) una cuenta de administrador.
//
// Uso (desde la carpeta raíz del backend, con el .env configurado):
//   node scripts/crear-admin.js correo@dominio.com "UnaClaveSegura123" ["Nombre Completo"] [usuario]
//
// - Si el correo NO existe: crea la cuenta con rol 'admin'.
// - Si el correo YA existe: le da rol 'admin' y actualiza la contraseña.
// La contraseña se guarda con bcrypt; nunca queda en texto plano.

require('dotenv').config();
const bcrypt = require('bcryptjs');
const db     = require('../src/infrastructure/adapters/out/postgres/connection.database');

(async () => {
  const [email, password, nombre = 'Administrador', username = 'admin'] = process.argv.slice(2);

  if (!email || !password) {
    console.error('Uso: node scripts/crear-admin.js correo clave ["Nombre"] [usuario]');
    process.exit(1);
  }
  if (password.length < 8) {
    console.error('La contraseña del administrador debe tener al menos 8 caracteres.');
    process.exit(1);
  }
  if (!/^[a-zA-Z0-9_]{3,20}$/.test(username)) {
    console.error('Usuario inválido: solo letras, números y _ (3-20 caracteres).');
    process.exit(1);
  }

  try {
    const hash = await bcrypt.hash(password, 10);
    const { rows } = await db.query('SELECT uid FROM users WHERE email = $1', [email]);

    if (rows[0]) {
      await db.query(
        `UPDATE users SET rol = 'admin', password = $1, sesion_id = NULL WHERE uid = $2`,
        [hash, rows[0].uid]
      );
      console.log(`[OK] La cuenta ${email} ahora es administradora (contraseña actualizada).`);
    } else {
      await db.query(
        `INSERT INTO users (email, password, nombre, username, rol)
         VALUES ($1, $2, $3, $4, 'admin')`,
        [email, hash, nombre, username]
      );
      console.log(`[OK] Administrador creado: ${email} (usuario: ${username}).`);
    }
  } catch (err) {
    console.error('[ERROR]', err.message);
    process.exitCode = 1;
  } finally {
    // connection.database.js mantiene un cliente abierto, así que db.end() nunca terminaría
    process.exit(process.exitCode || 0);
  }
})();