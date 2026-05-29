const Auditoria = require('../models/auditoriaModel');

// ─────────────────────────────────────────────────────────────────────────────
// POST /api/auditoria
// Recibe un evento de la API bancaria y lo persiste en MongoDB
// ─────────────────────────────────────────────────────────────────────────────
exports.registrar = async (req, res) => {
  try {
    const {
      idTransferencia,
      idUsuario,
      nombreUsuario,
      evento,
      detalle,
      ipOrigen,
      userAgent,
      tabla,
      registroId,
      operacion,
      timestamp,
      fechaGuatemala,
      zonaHoraria
    } = req.body;

    if (!evento) {
      return res.status(400).json({
        success: false,
        message: 'El campo "evento" es obligatorio'
      });
    }

    const registro = new Auditoria({
      idTransferencia: idTransferencia ?? null,
      idUsuario:       idUsuario       ?? null,
      nombreUsuario:   nombreUsuario   || null,
      evento:          evento.trim(),
      detalle:         detalle         || {},
      ipOrigen:        ipOrigen        || req.ip || null,
      userAgent:       userAgent       || req.headers['user-agent'] || null,
      tabla:           tabla           || null,
      registroId:      registroId      ?? null,
      operacion:       operacion       || null,
      timestamp:       timestamp ? new Date(timestamp) : new Date(),
      fechaGuatemala:  fechaGuatemala  || null,
      zonaHoraria:     zonaHoraria     || 'America/Guatemala'
    });

    await registro.save();

    return res.status(201).json({
      success: true,
      message: 'Evento de auditoría registrado',
      data: {
        id:        registro._id,
        evento:    registro.evento,
        categoria: registro.categoria,
        timestamp: registro.timestamp,
        fechaGuatemala: registro.fechaGuatemala
      }
    });
  } catch (error) {
    console.error('Error al registrar auditoría:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Error interno al registrar auditoría',
      error:   error.message
    });
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// GET /api/auditoria
// Lista todos los eventos con filtros y paginación
// Query params: categoria, evento, idTransferencia, idUsuario,
//               desde, hasta, page, limit
// ─────────────────────────────────────────────────────────────────────────────
exports.listar = async (req, res) => {
  try {
    const {
      categoria,
      evento,
      idTransferencia,
      idUsuario,
      desde,
      hasta,
      page  = 1,
      limit = 50
    } = req.query;

    const filtro = {};

    if (categoria)      filtro.categoria      = categoria.toUpperCase();
    if (evento)         filtro.evento         = { $regex: evento, $options: 'i' };
    if (idTransferencia) filtro.idTransferencia = Number(idTransferencia);
    if (idUsuario)       filtro.idUsuario       = Number(idUsuario);

    if (desde || hasta) {
      filtro.timestamp = {};
      if (desde) filtro.timestamp.$gte = new Date(desde);
      if (hasta) filtro.timestamp.$lte = new Date(hasta);
    }

    const pageNum  = Math.max(1, parseInt(page));
    const limitNum = Math.min(200, Math.max(1, parseInt(limit)));
    const skip     = (pageNum - 1) * limitNum;

    const [total, registros] = await Promise.all([
      Auditoria.countDocuments(filtro),
      Auditoria.find(filtro)
        .sort({ timestamp: -1 })
        .skip(skip)
        .limit(limitNum)
        .lean()
    ]);

    return res.status(200).json({
      success:   true,
      total,
      page:      pageNum,
      limit:     limitNum,
      totalPages: Math.ceil(total / limitNum),
      data:      registros
    });
  } catch (error) {
    console.error('Error al listar auditoría:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Error al obtener registros de auditoría',
      error:   error.message
    });
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// GET /api/auditoria/:id
// Obtiene un registro por su _id de MongoDB
// ─────────────────────────────────────────────────────────────────────────────
exports.obtenerPorId = async (req, res) => {
  try {
    const registro = await Auditoria.findById(req.params.id).lean();

    if (!registro) {
      return res.status(404).json({
        success: false,
        message: 'Registro de auditoría no encontrado'
      });
    }

    return res.status(200).json({ success: true, data: registro });
  } catch (error) {
    if (error.name === 'CastError') {
      return res.status(400).json({
        success: false,
        message: 'ID de registro inválido'
      });
    }
    return res.status(500).json({
      success: false,
      message: 'Error al obtener registro',
      error:   error.message
    });
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// GET /api/auditoria/transferencia/:idTransferencia
// Historial completo de eventos de una transferencia
// ─────────────────────────────────────────────────────────────────────────────
exports.porTransferencia = async (req, res) => {
  try {
    const idTransferencia = Number(req.params.idTransferencia);

    if (isNaN(idTransferencia)) {
      return res.status(400).json({
        success: false,
        message: 'idTransferencia debe ser numérico'
      });
    }

    const registros = await Auditoria.find({ idTransferencia })
      .sort({ timestamp: 1 })
      .lean();

    return res.status(200).json({
      success:       true,
      idTransferencia,
      total:         registros.length,
      data:          registros
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Error al buscar por transferencia',
      error:   error.message
    });
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// GET /api/auditoria/usuario/:idUsuario
// Todos los eventos de un usuario (accesos, CRUD, transferencias)
// ─────────────────────────────────────────────────────────────────────────────
exports.porUsuario = async (req, res) => {
  try {
    const idUsuario = Number(req.params.idUsuario);

    if (isNaN(idUsuario)) {
      return res.status(400).json({
        success: false,
        message: 'idUsuario debe ser numérico'
      });
    }

    const registros = await Auditoria.find({ idUsuario })
      .sort({ timestamp: -1 })
      .lean();

    return res.status(200).json({
      success:   true,
      idUsuario,
      total:     registros.length,
      data:      registros
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Error al buscar por usuario',
      error:   error.message
    });
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// GET /api/auditoria/stats
// Estadísticas generales para dashboards
// ─────────────────────────────────────────────────────────────────────────────
exports.estadisticas = async (req, res) => {
  try {
    const { desde, hasta } = req.query;

    const matchFecha = {};
    if (desde || hasta) {
      matchFecha.timestamp = {};
      if (desde) matchFecha.timestamp.$gte = new Date(desde);
      if (hasta) matchFecha.timestamp.$lte = new Date(hasta);
    }

    const [porCategoria, porEvento, ultimosAccesos, totalGeneral] =
      await Promise.all([
        // Conteo por categoría
        Auditoria.aggregate([
          { $match: matchFecha },
          { $group: { _id: '$categoria', total: { $sum: 1 } } },
          { $sort: { total: -1 } }
        ]),

        // Top 10 eventos más frecuentes
        Auditoria.aggregate([
          { $match: matchFecha },
          { $group: { _id: '$evento', total: { $sum: 1 } } },
          { $sort: { total: -1 } },
          { $limit: 10 }
        ]),

        // Últimos 5 accesos al sistema
        Auditoria.find({
          ...matchFecha,
          categoria: 'ACCESO'
        })
          .sort({ timestamp: -1 })
          .limit(5)
          .select('evento idUsuario nombreUsuario ipOrigen timestamp fechaGuatemala detalle')
          .lean(),

        // Total de registros
        Auditoria.countDocuments(matchFecha)
      ]);

    return res.status(200).json({
      success: true,
      data: {
        totalRegistros: totalGeneral,
        porCategoria:   porCategoria.map(c => ({ categoria: c._id, total: c.total })),
        topEventos:     porEvento.map(e => ({ evento: e._id, total: e.total })),
        ultimosAccesos
      }
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Error al obtener estadísticas',
      error:   error.message
    });
  }
};
