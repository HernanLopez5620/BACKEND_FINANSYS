// infrastructure/adapters/out/postgres/estadisticas.pg.repository.js
// Adaptador de SALIDA — estadísticas del panel de administrador sobre PostgreSQL.
// Solo se agregan cifras; nunca se selecciona password ni sesion_id.

const EstadisticasRepositoryPort = require('../../../../domain/ports/estadisticas.repository.port');
const db                         = require('./connection.database');

class EstadisticasPgRepository extends EstadisticasRepositoryPort {

  async obtener(dias, minutosInactividad) {
    const [semanas, actividad, movimientos, categorias, sesiones, porUsuario] = await Promise.all([
      this.#usuariosPorSemana(dias),
      this.#actividadPorDia(dias),
      this.#movimientos(dias),
      this.#categoriasTop(dias),
      this.#resumenSesiones(dias, minutosInactividad),
      this.#sesionPorUsuario(dias, minutosInactividad),
    ]);
    return { semanas, actividad, movimientos, categorias, sesiones, porUsuario };
  }

  // Registros nuevos por semana (semanas que empiezan en lunes), con ceros incluidos.
  async #usuariosPorSemana(dias) {
    const { rows } = await db.query(
      `SELECT to_char(s.semana, 'YYYY-MM-DD') AS semana,
              COUNT(u.uid)::int               AS total
         FROM generate_series(
                date_trunc('week', CURRENT_DATE - ($1::int - 1)),
                date_trunc('week', CURRENT_DATE),
                INTERVAL '1 week') AS s(semana)
         LEFT JOIN users u
                ON date_trunc('week', u.created_at) = s.semana
        GROUP BY s.semana
        ORDER BY s.semana`,
      [dias]
    );
    return rows;
  }

  // Peticiones, errores y usuarios activos por día, con ceros incluidos.
  async #actividadPorDia(dias) {
    const { rows } = await db.query(
      `SELECT to_char(d.dia, 'YYYY-MM-DD')                              AS dia,
              COUNT(l.id)::int                                          AS peticiones,
              COUNT(l.id) FILTER (WHERE l.status_code >= 400)::int      AS errores,
              COUNT(DISTINCT l.user_id)::int                            AS usuarios_activos
         FROM generate_series(CURRENT_DATE - ($1::int - 1), CURRENT_DATE, INTERVAL '1 day') AS d(dia)
         LEFT JOIN logs l ON l.created_at::date = d.dia::date
        GROUP BY d.dia
        ORDER BY d.dia`,
      [dias]
    );
    return rows;
  }

  // Movimientos (de todos los usuarios) con fecha dentro del período.
  async #movimientos(dias) {
    const { rows } = await db.query(
      `SELECT COUNT(*)::int                                              AS total,
              COUNT(*) FILTER (WHERE tipo = 'gasto')::int                AS gastos,
              COUNT(*) FILTER (WHERE tipo = 'ingreso')::int              AS ingresos,
              COALESCE(SUM(monto) FILTER (WHERE tipo = 'gasto'), 0)      AS monto_gastos,
              COALESCE(SUM(monto) FILTER (WHERE tipo = 'ingreso'), 0)    AS monto_ingresos
         FROM gastos
        WHERE fecha >= CURRENT_DATE - ($1::int - 1)
          AND fecha <= CURRENT_DATE`,
      [dias]
    );
    return rows[0];
  }

  // Categorías más usadas (agrupadas por nombre, sumando a todos los usuarios).
  async #categoriasTop(dias) {
    const { rows } = await db.query(
      `SELECT c.nombre,
              MAX(c.icono)      AS icono,
              COUNT(g.id)::int  AS movimientos,
              SUM(g.monto)      AS monto
         FROM gastos g
         JOIN categorias c ON c.id = g.categoria_id
        WHERE g.fecha >= CURRENT_DATE - ($1::int - 1)
          AND g.fecha <= CURRENT_DATE
        GROUP BY c.nombre
        ORDER BY COUNT(g.id) DESC, c.nombre
        LIMIT 8`,
      [dias]
    );
    return rows;
  }

  // Sesiones estimadas a partir del registro de actividad: si pasan más de
  // `minutosInactividad` sin actividad, la siguiente acción abre una sesión nueva.
  // La duración de una sesión es del primer al último movimiento registrado.
  static #SESIONES_CTE = `
    ev AS (
      SELECT user_id, created_at,
             CASE WHEN LAG(created_at) OVER w IS NULL
                    OR created_at - LAG(created_at) OVER w > ($2::int * INTERVAL '1 minute')
                  THEN 1 ELSE 0 END AS nueva
        FROM logs
       WHERE user_id IS NOT NULL
         AND created_at >= CURRENT_DATE - ($1::int - 1)
      WINDOW w AS (PARTITION BY user_id ORDER BY created_at)
    ),
    grp AS (
      SELECT user_id, created_at,
             SUM(nueva) OVER (PARTITION BY user_id ORDER BY created_at
                              ROWS UNBOUNDED PRECEDING) AS sid
        FROM ev
    ),
    ses AS (
      SELECT user_id, sid,
             EXTRACT(EPOCH FROM (MAX(created_at) - MIN(created_at))) / 60.0 AS minutos
        FROM grp
       GROUP BY user_id, sid
    )`;

  // Total de sesiones y promedio (solo de las que duraron más de 0: una sesión
  // con una única acción no tiene duración medible).
  async #resumenSesiones(dias, minutosInactividad) {
    const { rows } = await db.query(
      `WITH ${EstadisticasPgRepository.#SESIONES_CTE}
       SELECT COUNT(*)::int                                  AS total,
              COUNT(*) FILTER (WHERE minutos > 0)::int       AS medibles,
              COALESCE(AVG(minutos) FILTER (WHERE minutos > 0), 0) AS promedio_min
         FROM ses`,
      [dias, minutosInactividad]
    );
    return rows[0];
  }

  // Tiempo de sesión de cada usuario (los 10 con más tiempo).
  async #sesionPorUsuario(dias, minutosInactividad) {
    const { rows } = await db.query(
      `WITH ${EstadisticasPgRepository.#SESIONES_CTE}
       SELECT u.uid, u.username,
              COUNT(*)::int                                          AS sesiones,
              COALESCE(SUM(s.minutos), 0)                            AS minutos_total,
              COALESCE(AVG(s.minutos) FILTER (WHERE s.minutos > 0), 0) AS promedio_min
         FROM ses s
         JOIN users u ON u.uid = s.user_id
        GROUP BY u.uid, u.username
        ORDER BY COALESCE(SUM(s.minutos), 0) DESC, u.username
        LIMIT 10`,
      [dias, minutosInactividad]
    );
    return rows;
  }
}

module.exports = EstadisticasPgRepository;