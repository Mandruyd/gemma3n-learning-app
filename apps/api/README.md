# Rate Limiting API Service

This Express.js service provides rate limiting functionality for the learning app using Redis.

## Development

```bash
# From the root of the monorepo
pnpm dev:api

# Or run all services
pnpm dev
```

## API Endpoints

### Health Check
```
GET /health
```

Returns the health status of the API and Redis connection.

### Rate Limit Check
```
POST /rate-limit/check
```

Body:
```json
{
  "identifier": "user-id-or-hash",
  "endpoint": "auth:chat",
  "limit": 30,
  "window": 60
}
```

Response:
```json
{
  "success": true,
  "limit": 30,
  "remaining": 29,
  "reset": 1703001234567
}
```

## Environment Variables

- `API_PORT` - Port to run the API on (default: 3003)
- `REDIS_URL` - Redis connection URL (default: redis://localhost:6379)
- `WEB_URL` - Web app URL for CORS (default: http://localhost:3001)
