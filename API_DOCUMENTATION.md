# API Documentation

Swagger/OpenAPI is generated at `/swagger-ui.html` and `/api-docs`.

## Public endpoints

- `POST /api/incident/sos`
- `POST /api/auth/citizen/register`
- `POST /api/auth/login`
- `POST /api/sms/receive`
- `GET /api/health`

## Protected incident endpoints

- `GET /api/incident`
- `GET /api/incident/{id}`
- `PATCH|PUT /api/incident/{id}/status`
- `GET /api/timeline/{incidentId}`
- `GET /api/dashboard/stats`
- `GET /api/resources`
- `GET /api/resource`

## Protected administration endpoints

- `POST /api/auth/register`
- `GET /api/auth/authorities`
- `DELETE /api/auth/authorities/{id}`
- `POST /api/escalation/rules`
- `POST /api/resources`
- `PATCH /api/resources/dispatch/{resourceId}/{incidentId}`
- `PATCH /api/resources/release/{resourceId}`
