// src/index.js
// Punto de entrada — solo arranca el servidor.

require('dotenv').config();
const app  = require('./app');

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`[SERVER] Servidor andando en puerto ${PORT}`);
});
