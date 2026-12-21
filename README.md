# AERIS — AI-Assisted Emergency Response and Incident Support

AERIS is a disaster-management application for citizen incident reporting and authority coordination. Citizens can submit an emergency report with a device location or a manually selected map location. Authorized personnel can review and track reports, coordinate response status, inspect nearby resources, and view advisory AI analysis.

> **Important:** AERIS is a coordination and reporting application, not an emergency dispatch service. Submitting a report does not guarantee that emergency services have been contacted. If anyone is in immediate danger, contact local emergency services directly.

## Project status

The project has a React/TypeScript frontend, a Java 21/Spring Boot backend, and MongoDB persistence. The former Node/Express server has been removed from the working project. Existing MongoDB collections and document field names are retained for compatibility; deployment against an existing database should be tested against a backup first.

The codebase and automated checks have been exercised locally, including unit/integration tests and frontend checks. Production readiness, real device GPS, external provider availability, SMS delivery, and a production deployment are **not** implied. See [MIGRATION_REPORT.md](./MIGRATION_REPORT.md) for the recorded verification and outstanding checks.

## Features implemented

### Citizen experience

- Multilingual interface in English, Kannada, and Hindi.
- Citizen registration and authentication, with access to the citizen's own incidents.
- Emergency reports with incident type, description, and coordinates.
- Device geolocation with a retry action and an interactive map-pin fallback.
- Report reference/status tracking and incident history.
- Duplicate-report handling in the backend.

### Authority experience

- Protected authority/admin workspace, separated from the public SOS reporting screen.
- Incident overview, summary statistics, search, type/status filters, and status quick filters.
- Incident status updates, response notes, authority assignment, and history.
- Authority account/availability management and escalation rules.
- Notifications and real-time update infrastructure.
- Incident map with status-colored incident markers and distinct resource-type markers. When provider data is available, the map can show up to five nearby shelters, hospitals, fire stations, and police stations per category within the configured search radius.
- Severity and incident analysis details to support human review.

### Backend and integrations

- Java 21, Spring Boot 4, Spring Security, JWT authentication, and MongoDB.
- Asynchronous Ollama incident analysis with validated structured output. Analysis is stored separately from the citizen's submitted details and is advisory; responders must verify reports and decide on actions.
- Reverse geocoding and nearby-resource lookup through configured providers (including optional Geoapify).
- Protected REST endpoints, role-aware data access, rate-limited SOS intake, and a secret-protected inbound SMS webhook endpoint.
- STOMP/SockJS infrastructure for real-time updates.

External-provider results depend on service availability, credentials, network access, and coverage. The application does not fabricate provider data or treat AI output as dispatch instructions.

## Technology stack

| Area | Technologies |
| --- | --- |
| Frontend | React 19, TypeScript, Vite, React Router |
| Maps | Leaflet, React Leaflet, OpenStreetMap tiles |
| Backend | Java 21, Spring Boot 4, Spring Security |
| Database | MongoDB |
| AI | Local Ollama model configured with `OLLAMA_BASE_URL` and `OLLAMA_MODEL` |
| API / updates | REST, OpenAPI/Swagger, STOMP/SockJS |
| Local deployment | Docker Compose |

## Requirements

- Java 21
- Node.js and npm (use a current LTS release compatible with the Vite version in `client/package.json`)
- MongoDB, local or hosted
- Ollama and a model installed locally if AI analysis is required
- Docker Desktop only if using Docker Compose

## Local setup

### 1. Configure environment

From the repository root, copy `.env.example` to `.env` and set the values appropriate for your machine. Keep `.env` private; it is ignored by Git.

At minimum, configure a strong random `JWT_SECRET` (at least 32 bytes) and your MongoDB connection. For AI, keep Ollama running and set `OLLAMA_BASE_URL` to its reachable URL and `OLLAMA_MODEL` to an exact model name installed there. For a fresh database, set all three bootstrap values `AERIS_ADMIN_EMAIL`, `AERIS_ADMIN_PASSWORD`, and `AERIS_ADMIN_PHONE`; the optional `AERIS_ADMIN_NAME` controls the display name. Do not reuse example or QA credentials.

`MONGO_URI` supplies the MongoDB connection URI and `MONGO_DATABASE` selects the database (default: `aeris`). To use existing AERIS data, select its actual database and verify the collection/document compatibility before deployment.

### 2. Start MongoDB and optional Ollama

Start MongoDB using your local installation or hosted instance. To use Ollama, start its service and confirm the model is installed:

```powershell
ollama list
ollama show qwen3.5:4b
```

`qwen3.5:4b` was used for local verification; choose a model that is installed on your own Ollama server.

### 3. Start the Spring Boot backend

In PowerShell:

```powershell
Set-Location backend
.\mvnw.cmd spring-boot:run
```

On macOS/Linux, run `./mvnw spring-boot:run` from `backend/`. The backend defaults to `http://localhost:5000`.

### 4. Start the React frontend

In another terminal:

```powershell
Set-Location client
npm install
npm run dev
```

Vite prints the local frontend URL (normally `http://localhost:5173`). Set `VITE_API_URL` if the backend API is hosted at a different URL; its default is `http://localhost:5000/api`.

## Docker Compose

Configure `.env` first. The Compose backend requires a strong `JWT_SECRET` and a model name in `OLLAMA_MODEL`. Build and start the services from the repository root:

```powershell
docker compose up --build
```

The frontend is exposed on port `5173`, the backend on port `5000`, and MongoDB on port `27017`. Compose persists MongoDB data in the `aeris-mongodb` volume. When Ollama runs on the host, configure `OLLAMA_BASE_URL=http://host.docker.internal:11434` so the backend container can reach it. The selected model must already be installed in that Ollama server.

To stop the Compose services, run `docker compose down`. This preserves the database volume. Do not use `docker compose down -v` unless you intentionally want to delete that local database volume.

## API and documentation

- API base URL: `http://localhost:5000/api`
- OpenAPI JSON: `http://localhost:5000/api-docs`
- Swagger UI: `http://localhost:5000/swagger-ui.html`
- Health check: `GET http://localhost:5000/api/health`

See [API_DOCUMENTATION.md](./API_DOCUMENTATION.md) for endpoint groups, [ARCHITECTURE.md](./ARCHITECTURE.md) for the backend structure and communication model, and [DATABASE_SCHEMA.md](./DATABASE_SCHEMA.md) for MongoDB compatibility notes.

## Tests and checks

Run frontend checks from `client/`:

```powershell
npm run lint
npm run build
```

Run backend tests from `backend/`:

```powershell
.\mvnw.cmd test
```

The current backend suite ran 25 tests: 24 passed and the live Ollama test was skipped because it is opt-in. The live test requires a running Ollama service and installed model. External geocoding, map tiles, SMS providers, and production MongoDB are not substitutes for isolated test environments.

## Security and operations

- Never commit `.env`, passwords, API keys, JWT signing secrets, private keys, or production database exports.
- Use a unique, randomly generated JWT secret for every environment; rotate it if exposed.
- Use HTTPS and restrict CORS, network access, and database credentials appropriately before deployment.
- Configure the inbound SMS webhook secret only when integrating a trusted sender. The endpoint does not itself provide outbound SMS delivery.
- Back up MongoDB before upgrades or connecting to existing production data.
- Treat user reports and AI analysis as sensitive operational data; use access controls and retention practices suitable for your deployment.
- Do not use a local QA database or synthetic test report as a production incident record.

## Repository layout

```text
backend/    Spring Boot application, MongoDB models, APIs, integrations, and tests
client/     React/TypeScript application, pages, maps, and frontend services
docs/       Project documentation and supporting materials
```

## License

See [LICENSE](./LICENSE).
