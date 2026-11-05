// infrastructure/adapters/in/http/jwt.middleware.js
// Valida el JWT y además comprueba que la sesión (sid) siga siendo LA ACTIVA.
// Sesión única: cada login genera un sid nuevo y reemplaza al anterior (como WhatsApp Web).
const { sendCode } = require('../../../../shared/app-error');

const jwt = require('jsonwebtoken');
const db  = require('../../out/postgres/connection.database');

const verifyToken = async (req, res, next) => {
  const header = req.headers.authorization;

  if (!header) {
    return sendCode(res, 'AUTH_TOKEN_MISSING');
  }

  const token = header.split(' ')[1];

  let decoded;
  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET);
  } catch (error) {
    return sendCode(res, 'AUTH_TOKEN_INVALID');
  }

  try {
    const { rows } = await db.query('SELECT sesion_id, rol FROM users WHERE uid = $1', [decoded.uid]);

    if (!rows[0]) {
      return sendCode(res, 'AUTH_TOKEN_INVALID');
    }

    const sesionActiva = rows[0].sesion_id;

    // Token sin sid (emitido antes de activar la sesión única) o sesión cerrada
    if (!decoded.sid || !sesionActiva) {
      return sendCode(res, 'SESION_CERRADA');
    }

    // Se abrió otra sesión con esta cuenta: la anterior queda invalidada
    if (decoded.sid !== sesionActiva) {
      return sendCode(res, 'SESION_REEMPLAZADA');
    }

    req.email = decoded.email;
    req.uid   = decoded.uid;
    req.sid   = decoded.sid;
    req.rol   = rows[0].rol || 'usuario';
    next();
  } catch (error) {
    console.error('[JWT] Error verificando la sesión:', error.message);
    return sendCode(res, 'AUTH_SESSION_CHECK_FAILED');
  }
};

module.exports = { verifyToken };