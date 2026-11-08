// src/app.js
const { sendError, sendCode } = require('./shared/app-error');
require('dotenv').config();
const express              = require('express');
const cors                 = require('cors');
const swaggerUi            = require('swagger-ui-express');
const swaggerSpec          = require('./infrastructure/swagger/swagger');
const { userRouter, gastoRouter, adminRouter } = require('./infrastructure/container');
const latencyMiddleware    = require('./infrastructure/adapters/in/http/latency.middleware');
const categoriaRoutes      = require('./infrastructure/adapters/in/http/categoria.routes');
const presupuestoRoutes    = require('./infrastructure/adapters/in/http/presupuesto.routes');
const exchangeRateRoutes   = require('./infrastructure/adapters/in/http/exchange-rate.routes');
const gastosRecurrentesRoutes = require('./infrastructure/adapters/in/http/gastos-recurrentes.routes');
const compraExtranjeraRoutes = require('./infrastructure/adapters/in/http/compra-extranjera.routes'); // ← nuevo

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(latencyMiddleware);

// Swagger
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));

// Rutas
app.use('/api/v1/users',               userRouter);
app.use('/api/v1/gastos',              gastoRouter);
app.use('/api/v1/admin',               adminRouter);
app.use('/api/v1/categorias',          categoriaRoutes);
app.use('/api/v1/presupuestos',        presupuestoRoutes);
app.use('/api/v1/divisas',             exchangeRateRoutes);
app.use('/api/v1/compras-extranjeras', compraExtranjeraRoutes);
app.use('/api/v1/gastos-recurrentes',  gastosRecurrentesRoutes);

app.get('/health', (req, res) => res.json({ ok: true, servicio: 'finansys-api' }));
app.use((req, res) => sendCode(res, 'NOT_FOUND_ROUTE'));
app.use((err, req, res, next) => {
  console.error('[APP] Error:', err);
  sendError(res, err);
});

module.exports = app;