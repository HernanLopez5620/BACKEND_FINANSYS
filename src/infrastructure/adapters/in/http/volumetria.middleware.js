// infrastructure/adapters/in/http/volumetria.middleware.js
// Factor 3 — Registra y controla el número de requests por usuario por día

const db = require('../../out/postgres/connection.database');

const LIMITE_DIARIO = parseInt(process.env.VOLUMETRIA_LIMITE_DIARIO) || 500;

const volumetriaMiddleware = (servicio) => async (req, res, next) => {
  const userId = req.uid || null;
  if (!userId) return next();

  const hoy = new Date().toISOString().slice(0, 10);

  try {
    // Verificar límite
    const { rows } = await db.query(
      'SELECT total_requests FROM volumetria WHERE user_id = $1 AND servicio = $2 AND fecha = $3',
      [userId, servicio, hoy]
    );

    const total = rows[0]?.total_requests || 0;

    if (total >= LIMITE_DIARIO) {
      return res.status(429).json({
        ok: false,
        msg: `Límite diario alcanzado (${LIMITE_DIARIO} requests). Intenta mañana.`,
      });
    }

    // Interceptar respuesta para registrar resultado
    const originalJson = res.json.bind(res);
    res.json = function (body) {
      const exitosa = res.statusCode < 400 ? 1 : 0;

      db.query(
        `INSERT INTO volumetria (user_id, servicio, fecha, total_requests, requests_exitosas, requests_fallidas)
         VALUES ($1, $2, $3, 1, $4, $5)
         ON CONFLICT (user_id, servicio, fecha)
         DO UPDATE SET
           total_requests    = volumetria.total_requests + 1,
           requests_exitosas = volumetria.requests_exitosas + $4,
           requests_fallidas = volumetria.requests_fallidas + $5`,
        [userId, servicio, hoy, exitosa, 1 - exitosa]
      ).catch(err => console.error('[VOLUMETRIA] Error:', err.message));

      return originalJson(body);
    };

    next();
  } catch (err) {
    console.error('[VOLUMETRIA] Error verificando límite:', err.message);
    next();
  }
};

module.exports = volumetriaMiddleware;
