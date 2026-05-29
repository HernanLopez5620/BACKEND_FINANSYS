// src/index.js
// Punto de entrada — solo arranca el servidor.

require('dotenv').config();
console.log('JWT_SECRET:', process.env.JWT_SECRET);
const app  = require('./app');

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`[SERVER] Servidor andando en puerto ${PORT}`);
});
