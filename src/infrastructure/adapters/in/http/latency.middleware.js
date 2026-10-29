// infrastructure/adapters/in/http/latency.middleware.js
// Guarda logs en BD (tabla logs) Y en archivo (Winston).
// Se registra al TERMINAR la respuesta (evento 'finish'), así también quedan
// registradas las descargas de archivos (PDF/Excel), que no usan res.json.

const db     = require('../../out/postgres/connection.database');
const logger = require('../../../logger/logger');

const latencyMiddleware = (req, res, next) => {
  // El latido de sesión (cada ~20 s) no se registra para no llenar los logs
  if (req.originalUrl.endsWith('/users/session')) return next();

  const inicio = Date.now();
  // Se captura ahora: dentro de un router, req.path puede cambiar después
  const accion = `${req.method} ${req.path}`;

  res.on('finish', () => {
    const duracion  = Date.now() - inicio;
    const userId    = req.uid || null;   // lo asigna verifyToken (o login/registro)
    const metodo    = req.method;
    const ruta      = req.originalUrl;
    const status    = res.statusCode;
    const ip        = req.ip || req.headers['x-forwarded-for'] || 'desconocida';
    const userAgent = (req.headers['user-agent'] || '').slice(0, 255);

    // 1. Guardar en archivo con Winston
    const logData = { userId, metodo, ruta, status, duracion_ms: duracion, ip };

    if (status >= 500) {
      logger.error(`${metodo} ${ruta}`, logData);
    } else if (status >= 400) {
      logger.warn(`${metodo} ${ruta}`, logData);
    } else {
      logger.info(`${metodo} ${ruta}`, logData);
    }

    // 2. Guardar en BD de forma asíncrona
    db.query(
      `INSERT INTO logs
        (user_id, servicio, accion, metodo, ruta, ip, user_agent, status_code, duracion_ms, metadata)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
      [
        userId,
        'api',
        accion.slice(0, 100),
        metodo,
        ruta.slice(0, 255),
        ip,
        userAgent,
        status,
        duracion,
        JSON.stringify({ query: req.query }),
      ]
    ).catch(err => logger.error('Error guardando log en BD', { error: err.message }));
  });

  next();
};

module.exports = latencyMiddleware;