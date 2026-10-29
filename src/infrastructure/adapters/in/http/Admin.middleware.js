// infrastructure/adapters/in/http/admin.middleware.js
// Autorización: solo cuentas con rol 'admin'. Va SIEMPRE después de verifyToken,
// que lee el rol de la base de datos en cada petición (no del token), así que
// quitarle el rol a una cuenta surte efecto de inmediato.

const requireAdmin = (req, res, next) => {
  if (req.rol !== 'admin') {
    return res.status(403).json({ ok: false, msg: 'Acceso solo para administradores' });
  }
  next();
};

module.exports = { requireAdmin };