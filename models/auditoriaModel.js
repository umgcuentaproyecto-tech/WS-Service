const mongoose = require('mongoose');

/**
 * Schema de Auditoría
 *
 * Captura todos los eventos emitidos por la API bancaria:
 *  - Transferencias (internas, interbancarias)
 *  - Depósitos y retiros (TRANSACCION_DEPOSITO, TRANSACCION_RETIRO)
 *  - Accesos al sistema (LOGIN_EXITOSO, LOGIN_FALLIDO)
 *  - CRUD sobre entidades (USUARIOS_CREADO, CLIENTES_ACTUALIZADO, etc.)
 */

// Sub-schema flexible para el detalle del evento
const DetalleSchema = new mongoose.Schema({}, {
  strict: false,   // Acepta cualquier campo adicional
  _id: false
});

const AuditoriaSchema = new mongoose.Schema(
  {
    // ── Identificadores relacionados ──────────────────────────────────────
    idTransferencia: {
      type: Number,
      default: null,
      index: true
    },
    idUsuario: {
      type: Number,
      default: null,
      index: true
    },
    nombreUsuario: {
      type: String,
      default: null,
      trim: true,
      index: true
    },

    // ── Clasificación del evento ──────────────────────────────────────────
    /**
     * Tipo de evento. Ejemplos:
     *   TRANSFERENCIA_INTERNA_APROBADA
     *   TRANSFERENCIA_INTERBANCARIA_PENDIENTE
     *   TRANSFERENCIA_INTERBANCARIA_RECIBIDA_APROBADA
     *   TRANSFERENCIA_INTERBANCARIA_APROBADA
     *   TRANSFERENCIA_INTERBANCARIA_RECHAZADA
     *   TRANSACCION_DEPOSITO
     *   TRANSACCION_RETIRO
     *   LOGIN_EXITOSO
     *   LOGIN_FALLIDO
     *   USUARIOS_CREADO / USUARIOS_ACTUALIZADO / USUARIOS_ELIMINADO
     *   CLIENTES_CREADO / CLIENTES_ACTUALIZADO / CLIENTES_ELIMINADO
     *   CUENTAS_CREADO  / CUENTAS_ACTUALIZADO  / CUENTAS_ELIMINADO
     */
    evento: {
      type: String,
      required: [true, 'El campo "evento" es obligatorio'],
      trim: true,
      index: true
    },

    /**
     * Categoría derivada automáticamente del evento para facilitar filtros:
     *   TRANSFERENCIA | TRANSACCION | ACCESO | CRUD | OTRO
     */
    categoria: {
      type: String,
      enum: ['TRANSFERENCIA', 'TRANSACCION', 'ACCESO', 'CRUD', 'OTRO'],
      index: true
    },

    // ── Tabla / recurso afectado (para eventos CRUD) ──────────────────────
    tabla: {
      type: String,
      default: null,
      trim: true
    },
    registroId: {
      type: mongoose.Schema.Types.Mixed, // Puede ser Number o String
      default: null
    },
    operacion: {
      type: String,
      enum: ['CREATE', 'UPDATE', 'DELETE', 'LOGIN', 'DEPOSITO', 'RETIRO', null],
      default: null
    },

    // ── Detalle libre del evento ──────────────────────────────────────────
    detalle: {
      type: DetalleSchema,
      default: {}
    },

    // ── Contexto de la solicitud ──────────────────────────────────────────
    ipOrigen: {
      type: String,
      default: null,
      trim: true
    },
    userAgent: {
      type: String,
      default: null,
      trim: true
    },

    // ── Timestamp del evento (enviado por la API, o NOW si no viene) ──────
    timestamp: {
      type: Date,
      default: Date.now,
      index: true
    },
    fechaGuatemala: {
      type: String,
      default: null,
      trim: true
    },
    zonaHoraria: {
      type: String,
      default: 'America/Guatemala',
      trim: true
    }
  },
  {
    collection: 'auditoria',
    // Guarda también createdAt / updatedAt automáticos del lado de Mongo
    timestamps: { createdAt: 'registradoEn', updatedAt: false }
  }
);

// ── Índices compuestos para consultas frecuentes ────────────────────────────
AuditoriaSchema.index({ categoria: 1, timestamp: -1 });
AuditoriaSchema.index({ evento: 1, timestamp: -1 });
AuditoriaSchema.index({ idTransferencia: 1, timestamp: -1 });
AuditoriaSchema.index({ idUsuario: 1, timestamp: -1 });

// ── Lógica pre-save: derivar categoría automáticamente ──────────────────────
AuditoriaSchema.pre('save', function (next) {
  const ev = (this.evento || '').toUpperCase();

  if (ev.startsWith('TRANSFERENCIA')) {
    this.categoria = 'TRANSFERENCIA';
  } else if (ev.startsWith('TRANSACCION')) {
    this.categoria = 'TRANSACCION';
  } else if (ev.startsWith('LOGIN')) {
    this.categoria = 'ACCESO';
  } else if (
    ev.endsWith('_CREADO') ||
    ev.endsWith('_ACTUALIZADO') ||
    ev.endsWith('_ELIMINADO')
  ) {
    this.categoria = 'CRUD';
  } else {
    this.categoria = 'OTRO';
  }

  next();
});

// ── Método de instancia: representación limpia ───────────────────────────────
AuditoriaSchema.methods.toSummary = function () {
  return {
    id: this._id,
    evento: this.evento,
    categoria: this.categoria,
    timestamp: this.timestamp,
    fechaGuatemala: this.fechaGuatemala,
    idTransferencia: this.idTransferencia,
    idUsuario: this.idUsuario,
    nombreUsuario: this.nombreUsuario
  };
};

module.exports = mongoose.model('Auditoria', AuditoriaSchema);
