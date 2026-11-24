-- FinanSys — Migración: metas de ahorro
-- Ejecutar UNA vez en pgAdmin (Query Tool) sobre la base jwt_db. Se puede repetir sin problema.
-- Detecta solo el tipo de users.uid (INTEGER o UUID) para que la llave foránea coincida.

DO $$
DECLARE
  t_user text;
BEGIN
  SELECT format_type(a.atttypid, a.atttypmod) INTO t_user
    FROM pg_attribute a
   WHERE a.attrelid = 'users'::regclass AND a.attname = 'uid' AND NOT a.attisdropped;

  EXECUTE format($f$
    CREATE TABLE IF NOT EXISTS metas_ahorro (
      id             SERIAL PRIMARY KEY,
      user_id        %s NOT NULL REFERENCES users(uid) ON DELETE CASCADE,
      nombre         VARCHAR(100) NOT NULL,
      icono          VARCHAR(8)   NOT NULL DEFAULT '🎯',
      monto_objetivo NUMERIC(14,2) NOT NULL CHECK (monto_objetivo > 0),
      fecha_limite   DATE,
      created_at     TIMESTAMP NOT NULL DEFAULT NOW()
    )$f$, t_user);

  -- Aportes (monto positivo) y retiros (monto negativo) de cada meta
  EXECUTE format($f$
    CREATE TABLE IF NOT EXISTS aportes_meta (
      id         SERIAL PRIMARY KEY,
      meta_id    INTEGER NOT NULL REFERENCES metas_ahorro(id) ON DELETE CASCADE,
      user_id    %s NOT NULL REFERENCES users(uid) ON DELETE CASCADE,
      monto      NUMERIC(14,2) NOT NULL CHECK (monto <> 0),
      fecha      DATE NOT NULL DEFAULT CURRENT_DATE,
      nota       VARCHAR(255) NOT NULL DEFAULT '',
      created_at TIMESTAMP NOT NULL DEFAULT NOW()
    )$f$, t_user);
END $$;

CREATE INDEX IF NOT EXISTS idx_metas_user  ON metas_ahorro (user_id);
CREATE INDEX IF NOT EXISTS idx_aportes_meta ON aportes_meta (meta_id, fecha DESC);