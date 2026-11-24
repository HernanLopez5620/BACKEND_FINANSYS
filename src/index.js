// src/index.js
// Punto de entrada — solo arranca el servidor.

require('dotenv').config();

// El secreto firma todas las sesiones: nunca se imprime, y sin él el servidor no arranca.
if (!process.env.JWT_SECRET) {
  console.error('[SERVER] Falta JWT_SECRET en el archivo .env. El servidor no puede iniciar.');
  process.exit(1);
}
if (process.env.JWT_SECRET.length < 32) {
  console.warn('[SERVER] Aviso: JWT_SECRET es corto (menos de 32 caracteres). Usa uno largo y aleatorio.');
}
const app  = require('./app');

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`[SERVER] Servidor andando en puerto ${PORT}`);
});