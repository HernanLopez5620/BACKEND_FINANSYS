// shared/app-error.js
// Errores de la API con CÓDIGO ESTABLE. El cliente traduce el código (ARB en Flutter).
// La respuesta ya no incluye texto: solo `code` y `params`. El texto en español de
// error-codes.json queda como mensaje interno (logs y pruebas).
//
//   throw new AppError('AUTH_WRONG_PASSWORD');
//   throw new AppError('VALIDATION_MISSING_FIELDS', { fields: 'email, password' });
//
// Respuesta: { ok:false, code, params }

const CATALOGO = require('./error-codes.json');

const interpolar = (texto, params) =>
  texto.replace(/\{(\w+)\}/g, (_, k) => (params && params[k] !== undefined ? params[k] : `{${k}}`));

class AppError extends Error {
  constructor(code, params = {}) {
    const def = CATALOGO[code] || CATALOGO.INTERNAL_ERROR;
    super(interpolar(def.msg, params));
    this.name       = 'AppError';
    this.code       = CATALOGO[code] ? code : 'INTERNAL_ERROR';
    this.params     = params;
    this.statusCode = def.status;
  }
}

// Respuesta de error uniforme. Errores no controlados → 500 genérico (no se filtra e.message).
const sendError = (res, err) => {
  if (err instanceof AppError) {
    return res.status(err.statusCode).json({ ok: false, code: err.code, params: err.params });
  }
  console.error('[API] Error no controlado:', err && err.message);
  const e = new AppError('INTERNAL_ERROR');
  return res.status(500).json({ ok: false, code: e.code, params: {} });
};

// Para middlewares / rutas que responden sin lanzar.
const sendCode = (res, code, params = {}) => sendError(res, new AppError(code, params));

module.exports = { AppError, sendError, sendCode, CATALOGO };