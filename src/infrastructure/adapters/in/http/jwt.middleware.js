// infrastructure/adapters/in/http/jwt.middleware.js
// Valida el JWT y además comprueba que la sesión (sid) siga siendo LA ACTIVA.
// Sesión única: cada login genera un sid nuevo y reemplaza al anterior (como WhatsApp Web).

const jwt = require('jsonwebtoken');
const db  = require('../../out/postgres/connection.database');

const verifyToken = async (req, res, next) => {
  const header = req.headers.authorization;

  if (!header) {
    return res.status(401).json({ ok: false, error: 'Token no encontrado', msg: 'Token no encontrado' });
  }

  const token = header.split(' ')[1];

  let decoded;
  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET);
  } catch (error) {
    return res.status(401).json({ ok: false, error: 'Token inválido', msg: 'Token inválido' });
  }

  try {
    const { rows } = await db.query('SELECT sesion_id, rol FROM users WHERE uid = $1', [decoded.uid]);

    if (!rows[0]) {
      return res.status(401).json({ ok: false, error: 'Token inválido', msg: 'Token inválido' });
    }

    const sesionActiva = rows[0].sesion_id;

    // Token sin sid (emitido antes de activar la sesión única) o sesión cerrada
    if (!decoded.sid || !sesionActiva) {
      return res.status(401).json({
        ok: false,
        code: 'SESION_CERRADA',
        msg: 'Tu sesión ya no es válida. Inicia sesión de nuevo.',
      });
    }

    // Se abrió otra sesión con esta cuenta: la anterior queda invalidada
    if (decoded.sid !== sesionActiva) {
      return res.status(401).json({
        ok: false,
        code: 'SESION_REEMPLAZADA',
        msg: 'Tu cuenta se abrió en otra ventana o dispositivo, por eso se cerró esta sesión.',
      });
    }

    req.email = decoded.email;
    req.uid   = decoded.uid;
    req.sid   = decoded.sid;
    req.rol   = rows[0].rol || 'usuario';
    next();
  } catch (error) {
    console.error('[JWT] Error verificando la sesión:', error.message);
    return res.status(500).json({ ok: false, msg: 'Error verificando la sesión' });
  }
};

module.exports = { verifyToken };