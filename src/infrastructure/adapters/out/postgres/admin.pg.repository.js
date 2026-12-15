// infrastructure/adapters/out/postgres/admin.pg.repository.js
// Adaptador de SALIDA — consultas del panel de administrador sobre PostgreSQL.
// Las columnas se listan explícitamente: NUNCA se selecciona password ni sesion_id.

const AdminRepositoryPort = require('../../../../domain/ports/admin.repository.port');
const db                  = require('./connection.database');

// Convierte lo que escribió el admin en un patrón para ILIKE ('%texto%'),
// escapando los comodines (\ % _) para que se busquen como texto normal.
const patronLike = (texto) =>
  texto ? `%${texto.replace(/[\\%_]/g, (c) => '\\' + c)}%` : null;

class AdminPgRepository extends AdminRepositoryPort {

  async resumen() {
    const { rows } = await db.query(`
      SELECT
        (SELECT COUNT(*) FROM users)::int                                            AS total_usuarios,
        (SELECT COUNT(*) FROM users WHERE sesion_id IS NOT NULL)::int                AS sesiones_abiertas,
        (SELECT COUNT(*) FROM users WHERE created_at > NOW() - INTERVAL '7 days')::int AS nuevos_7d,
        (SELECT COUNT(DISTINCT user_id) FROM logs
           WHERE user_id IS NOT NULL
             AND created_at > NOW() - INTERVAL '24 hours')::int                      AS activos_24h,
        (SELECT COUNT(*) FROM logs
           WHERE created_at > NOW() - INTERVAL '24 hours')::int                      AS requests_24h,
        (SELECT COUNT(*) FROM logs
           WHERE created_at > NOW() - INTERVAL '24 hours' AND status_code >= 400)::int AS errores_24h
    `);
    return rows[0];
  }

  async listarUsuarios(busqueda) {
    const patron = patronLike(busqueda);

    const { rows } = await db.query(
      `SELECT u.uid, u.email, u.nombre, u.username, u.rol, u.activo, u.created_at,
              (u.sesion_id IS NOT NULL)                                  AS sesion_abierta,
              (l.ultima_actividad > NOW() - INTERVAL '10 minutes')       AS en_linea,
              l.ultima_actividad,
              COALESCE(l.total_acciones, 0)::int                         AS total_acciones
         FROM users u
         LEFT JOIN (
           SELECT user_id, MAX(created_at) AS ultima_actividad, COUNT(*) AS total_acciones
             FROM logs
            WHERE user_id IS NOT NULL
            GROUP BY user_id
         ) l ON l.user_id = u.uid
        WHERE ($1::text IS NULL
               OR u.email    ILIKE $1
               OR u.nombre   ILIKE $1
               OR u.username ILIKE $1)
        ORDER BY l.ultima_actividad DESC NULLS LAST, u.created_at DESC`,
      [patron]
    );
    return rows;
  }

  // filtros: { uid, q, metodo, soloErrores, page, limit }
  //   q = texto a buscar en el nombre, el usuario o el correo de quien hizo la acción
  async listarLogs({ uid, q, metodo, soloErrores, page, limit }) {
    const where  = [];
    const params = [];

    if (uid)         { params.push(uid);    where.push(`l.user_id = $${params.length}`); }
    if (metodo)      { params.push(metodo); where.push(`l.metodo = $${params.length}`); }
    if (soloErrores) { where.push('l.status_code >= 400'); }
    if (q) {
      params.push(patronLike(q));
      const n = params.length;
      where.push(`(u.username ILIKE $${n} OR u.nombre ILIKE $${n} OR u.email ILIKE $${n})`);
    }

    const cond = where.length ? `WHERE ${where.join(' AND ')}` : '';

    // El JOIN con users también va en el conteo: la búsqueda filtra por columnas de users.
    const total = await db.query(
      `SELECT COUNT(*)::int AS total
         FROM logs l
         LEFT JOIN users u ON u.uid = l.user_id
         ${cond}`,
      params
    );

    const datos = await db.query(
      `SELECT l.id, l.user_id, u.username, u.email,
              l.accion, l.metodo, l.ruta, l.ip, l.user_agent,
              l.status_code, l.duracion_ms, l.created_at
         FROM logs l
         LEFT JOIN users u ON u.uid = l.user_id
         ${cond}
        ORDER BY l.created_at DESC, l.id DESC
        LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
      [...params, limit, (page - 1) * limit]
    );

    return { total: total.rows[0].total, page, limit, logs: datos.rows };
  }
}

module.exports = AdminPgRepository;