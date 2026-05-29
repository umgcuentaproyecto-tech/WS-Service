const express = require('express');
const router  = express.Router();
const ctrl    = require('../controllers/auditoriaController');

/**
 * @route   POST /api/auditoria
 * @desc    Registrar un nuevo evento de auditoría
 * @access  Interno (llamado por la API bancaria)
 * @body    { idTransferencia, idUsuario, evento, detalle, ipOrigen,
 *            userAgent, tabla, registroId, operacion, timestamp }
 */
router.post('/', ctrl.registrar);

/**
 * @route   GET /api/auditoria
 * @desc    Listar eventos con filtros y paginación
 * @query   categoria | evento | idTransferencia | idUsuario |
 *          desde | hasta | page | limit
 */
router.get('/', ctrl.listar);

/**
 * @route   GET /api/auditoria/stats
 * @desc    Estadísticas generales (por categoría, top eventos, últimos accesos)
 * @query   desde | hasta
 */
router.get('/stats', ctrl.estadisticas);

/**
 * @route   GET /api/auditoria/transferencia/:idTransferencia
 * @desc    Historial de eventos de una transferencia específica
 */
router.get('/transferencia/:idTransferencia', ctrl.porTransferencia);

/**
 * @route   GET /api/auditoria/usuario/:idUsuario
 * @desc    Todos los eventos asociados a un usuario
 */
router.get('/usuario/:idUsuario', ctrl.porUsuario);

/**
 * @route   GET /api/auditoria/:id
 * @desc    Obtener un evento por su _id de MongoDB
 */
router.get('/:id', ctrl.obtenerPorId);

module.exports = router;
