const mongoose = require('mongoose');

const connectDB = async () => {
  const uri = process.env.MONGODB_URI;
  const dbName = process.env.MONGODB_DB || 'auditoria_bancaria';

  if (!uri) {
    throw new Error('La variable MONGODB_URI es obligatoria');
  }

  await mongoose.connect(uri, {
    dbName,
    serverSelectionTimeoutMS: Number(process.env.MONGODB_TIMEOUT_MS || 10000)
  });

  console.log(`MongoDB conectado: ${mongoose.connection.host}`);
  console.log(`Base de datos: ${mongoose.connection.name}`);

  mongoose.connection.on('disconnected', () => {
    console.warn('MongoDB desconectado. Mongoose intentara reconectar.');
  });

  mongoose.connection.on('reconnected', () => {
    console.log('MongoDB reconectado');
  });
};

module.exports = connectDB;
