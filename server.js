require('dotenv').config();

const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const connectDB = require('./config/database');
const auditoriaRoutes = require('./routes/auditoriaRoutes');
const logger = require('./middleware/logger');

const app = express();
const PORT = process.env.PORT || 3001;
const HOST = '0.0.0.0';

function getMongoStatus() {
  const estados = {
    0: 'desconectado',
    1: 'conectado',
    2: 'conectando',
    3: 'desconectando'
  };

  return {
    estado: estados[mongoose.connection.readyState] || 'desconocido',
    db: mongoose.connection.name || process.env.MONGODB_DB || 'auditoria_bancaria'
  };
}

app.set('trust proxy', 1);
app.use(cors());
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(logger);

app.get('/health', (req, res) => {
  const mongodb = getMongoStatus();

  res.status(mongodb.estado === 'conectado' ? 200 : 503).json({
    success: mongodb.estado === 'conectado',
    service: 'ws-auditoria',
    status: mongodb.estado === 'conectado' ? 'ok' : 'degraded',
    timestamp: new Date().toISOString(),
    mongodb
  });
});

app.use('/api/auditoria', auditoriaRoutes);

app.get('/', (req, res) => {
  res.json({
    servicio: 'WS Auditoria Bancaria',
    version: '1.0.0',
    estado: 'activo',
    timestamp: new Date().toISOString(),
    mongodb: getMongoStatus(),
    endpoints: {
      health: 'GET /health',
      registrar: 'POST /api/auditoria',
      listar: 'GET /api/auditoria',
      estadisticas: 'GET /api/auditoria/stats',
      porTransferencia: 'GET /api/auditoria/transferencia/:id',
      porUsuario: 'GET /api/auditoria/usuario/:id',
      porId: 'GET /api/auditoria/:id'
    }
  });
});

app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: 'Ruta no encontrada',
    path: req.originalUrl
  });
});

app.use((err, req, res, next) => {
  console.error('Error no manejado:', err);
  res.status(500).json({
    success: false,
    message: 'Error interno del servidor',
    error: process.env.NODE_ENV === 'development' ? err.message : undefined
  });
});

connectDB()
  .then(() => {
    app.listen(PORT, HOST, () => {
      console.log(`WS Auditoria Bancaria escuchando en puerto ${PORT}`);
      console.log(`Entorno: ${process.env.NODE_ENV || 'development'}`);
      console.log(`MongoDB DB: ${mongoose.connection.name || process.env.MONGODB_DB || 'auditoria_bancaria'}`);
    });
  })
  .catch(error => {
    console.error('No se pudo iniciar el WS de auditoria:', error.message);
    process.exit(1);
  });

process.on('SIGTERM', async () => {
  await mongoose.connection.close();
  process.exit(0);
});

module.exports = app;
