// infrastructure/adapters/in/http/service-token.middleware.js
// Factor 2 — Genera un token de un solo uso por cada llamada a un servicio

const jwt    = require('jsonwebtoken');
const { v4: uuidv4 } = require('uuid');
const db     = require('../../out/postgres/connection.database');

const EXPIRACION_SEGUNDOS = 30;

// Genera y guarda un service-token en BD
const generarServiceToken = async (userId, servicio, ip) => {
  const jti    = uuidv4();
  const expira = new Date(Date.now() + EXPIRACION_SEGUNDOS * 1000);

  const token = jwt.sign(
    { sub: userId, servicio, jti },
    process.env.JWT_SECRET + '_service',
    { expiresIn: EXPIRACION_SEGUNDOS }
  );

  await db.query(
    `INSERT INTO tokens_servicio (token, user_id, servicio, ip_origen, expires_at)
     VALUES ($1, $2, $3, $4, $5)`,
    [token, userId, servicio, ip, expira]
  );

  return token;
};

// Middleware: genera service-token y lo adjunta al request
const serviceTokenMiddleware = (servicio) => async (req, res, next) => {
  try {
    const token = await generarServiceToken(
      req.uid || null,
      servicio,
      req.ip || 'desconocida'
    );
    req.serviceToken = token;
    next();
  } catch (err) {
    console.error('[SERVICE TOKEN] Error generando token:', err.message);
    next(); // no bloquea si falla
  }
};

module.exports = serviceTokenMiddleware;
