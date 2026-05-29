# WS Auditoria Bancaria

Web service independiente para recibir eventos de auditoria de la API bancaria y guardarlos en MongoDB.

## Requisitos

- Node.js 18 o superior
- MongoDB local, MongoDB Atlas o MongoDB provisto por Railway

## Variables de entorno

```env
NODE_ENV=production
PORT=3001
MONGODB_URI=mongodb+srv://usuario:password@cluster.mongodb.net/?retryWrites=true&w=majority
MONGODB_DB=auditoria_bancaria
MONGODB_TIMEOUT_MS=10000
```

En Railway, no es necesario definir `PORT`; Railway lo inyecta automaticamente.

## Railway

1. Crear un nuevo servicio desde este directorio `ws-auditoria`.
2. Configurar las variables:
   - `MONGODB_URI`
   - `MONGODB_DB=auditoria_bancaria`
   - `NODE_ENV=production`
3. Desplegar. Railway usara:
   - `npm install`
   - `npm start`
   - health check en `/health`

Cuando Railway entregue la URL publica del WS, actualizar la API bancaria:

```env
WS_AUDITORIA_URL=https://TU-WS-AUDITORIA.up.railway.app/api/auditoria
```

## Comandos

```bash
npm install
npm run dev
npm start
npm run check
```

## Endpoints

| Metodo | Ruta | Descripcion |
| --- | --- | --- |
| GET | `/health` | Health check para Railway |
| POST | `/api/auditoria` | Registrar evento de auditoria |
| GET | `/api/auditoria` | Listar eventos con filtros |
| GET | `/api/auditoria/stats` | Estadisticas generales |
| GET | `/api/auditoria/transferencia/:id` | Historial por transferencia |
| GET | `/api/auditoria/usuario/:id` | Eventos por usuario |
| GET | `/api/auditoria/:id` | Evento por id de MongoDB |

## Payload de registro

```json
{
  "idTransferencia": 42,
  "idUsuario": 7,
  "evento": "TRANSFERENCIA_INTERNA_APROBADA",
  "detalle": {
    "transaction_id": "GTBC6968-260529-A1B2",
    "cuenta_origen": "1234567890",
    "cuenta_destino": "0987654321",
    "monto": 500
  },
  "ipOrigen": "192.168.1.10",
  "userAgent": "Mozilla/5.0",
  "tabla": "transferencias",
  "registroId": 42,
  "operacion": null,
  "timestamp": "2026-05-29T10:30:00.000Z"
}
```
