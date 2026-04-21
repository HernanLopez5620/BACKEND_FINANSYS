// infrastructure/adapters/in/http/latency.middleware.js
// Mide la latencia de cada endpoint y la guarda en la tabla logs

const db = require('../../out/postgres/connection.database');

const latencyMiddleware = async (req, res, next) => {
  const inicio = Date.now();

  // Intercepta res.json para capturar el momento exacto de respuesta
  const originalJson = res.json.bind(res);

  res.json = function (body) {
    const duracion = Date.now() - inicio;
    const usuarioId = req.uid || null;

    // Guardar en tabla logs de forma asíncrona (no bloquea la respuesta)
    db.query(
      `INSERT INTO logs
        (user_id, servicio, accion, metodo, ruta, ip, user_agent, status_code, duracion_ms, metadata)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
      [
        usuarioId,
        'api',
        `${req.method} ${req.path}`,
        req.method,
        req.originalUrl,
        req.ip || req.headers['x-forwarded-for'] || 'desconocida',
        req.headers['user-agent'] || '',
        res.statusCode,
        duracion,
        JSON.stringify({ query: req.query, body: req.body }),
      ]
    ).catch(err => console.error('[LOGS] Error guardando log:', err.message));

    // Mostrar latencia en consola durante desarrollo
    console.log(`[LATENCIA] ${req.method} ${req.originalUrl} → ${res.statusCode} | ${duracion}ms`);

    return originalJson(body);
  };

  next();
};

module.exports = latencyMiddleware;
