// domain/avatares.js
// Catálogo de avatares permitidos. Se guardan en users.foto_url como "avatar:<nombre>".
// Los nombres deben ser los mismos que usa el front (lib/domain/avatar_catalog.dart).
const PREFIJO = 'avatar:';

const AVATARES = [
  'cohete', 'huella', 'conejo', 'pajaro', 'flor', 'planta', 'alcancia', 'moneda',
  'estrella', 'rayo', 'diamante', 'medalla', 'fuego', 'control', 'musica', 'mundo',
];

const esAvatar = (valor) => typeof valor === 'string' && valor.startsWith(PREFIJO);

const esAvatarValido = (valor) => esAvatar(valor) && AVATARES.includes(valor.slice(PREFIJO.length));

module.exports = { PREFIJO, AVATARES, esAvatar, esAvatarValido };