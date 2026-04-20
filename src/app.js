
const express          = require('express');
const cors             = require('cors');
const { userRouter }   = require('./infrastructure/container');

const app = express();

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Rutas
app.use('/api/v1/users', userRouter);

// Health check
app.get('/health', (req, res) => res.json({ ok: true, servicio: 'finansys-api' }));

// Manejo de rutas no encontradas
app.use((req, res) => {
  res.status(404).json({ ok: false, msg: 'Ruta no encontrada' });
});

// Manejo global de errores
app.use((err, req, res, next) => {
  console.error('[APP] Error no controlado:', err);
  res.status(500).json({ ok: false, msg: 'Error interno del servidor' });
});

module.exports = app;
