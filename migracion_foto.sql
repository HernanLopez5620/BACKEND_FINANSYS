-- FinanSys — Migración: foto de perfil (la que llega al entrar con Google)
-- Ejecutar UNA vez en pgAdmin (Query Tool) sobre la base jwt_db. Se puede repetir sin problema.
ALTER TABLE users ADD COLUMN IF NOT EXISTS foto_url TEXT;
