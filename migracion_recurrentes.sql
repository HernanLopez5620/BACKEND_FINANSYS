-- FinanSys — Migración: gastos recurrentes
-- Ejecutar UNA vez en pgAdmin (Query Tool) sobre la base jwt_db. Se puede repetir sin problema.
-- Detecta solo el tipo de users.uid y categorias.id (INTEGER o UUID) para que las llaves foráneas coincidan.

DO $$
DECLARE
  t_user text;
  t_cat  text;
BEGIN
  SELECT format_type(a.atttypid, a.atttypmod) INTO t_user
    FROM pg_attribute a
   WHERE a.attrelid = 'users'::regclass AND a.attname = 'uid' AND NOT a.attisdropped;
  SELECT format_type(a.atttypid, a.atttypmod) INTO t_cat
    FROM pg_attribute a
   WHERE a.attrelid = 'categorias'::regclass AND a.attname = 'id' AND NOT a.attisdropped;

  EXECUTE format($f$
    CREATE TABLE IF NOT EXISTS gastos_recurrentes (
      id            SERIAL PRIMARY KEY,
      user_id       %s NOT NULL REFERENCES users(uid) ON DELETE CASCADE,
      categoria_id  %s NOT NULL REFERENCES categorias(id),
      monto         NUMERIC(14,2) NOT NULL CHECK (monto > 0),
      descripcion   VARCHAR(255) NOT NULL DEFAULT '',
      tipo          VARCHAR(10)  NOT NULL DEFAULT 'gasto'   CHECK (tipo IN ('gasto','ingreso')),
      frecuencia    VARCHAR(10)  NOT NULL                   CHECK (frecuencia IN ('semanal','mensual','anual')),
      fecha_inicio  DATE NOT NULL,
      proxima_fecha DATE NOT NULL,
      fecha_fin     DATE,
      activo        BOOLEAN NOT NULL DEFAULT TRUE,
      created_at    TIMESTAMP NOT NULL DEFAULT NOW()
    )$f$, t_user, t_cat);
END $$;

CREATE INDEX IF NOT EXISTS idx_gr_user_proxima ON gastos_recurrentes (user_id, activo, proxima_fecha);

-- Cada movimiento generado recuerda de qué regla vino (si se borra la regla, el movimiento se conserva)
ALTER TABLE gastos ADD COLUMN IF NOT EXISTS recurrente_id INTEGER REFERENCES gastos_recurrentes(id) ON DELETE SET NULL;