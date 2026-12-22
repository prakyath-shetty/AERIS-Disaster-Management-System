# AERIS completion and verification report

AERIS is an integrated React/TypeScript frontend with a Java 21/Spring Boot backend and MongoDB persistence. The former Node/Express server has been removed; the frontend and backend use the same REST API and STOMP/WebSocket update channels.

## Completed workflows

- Citizen registration and authentication, SOS submission with GPS coordinates, duplicate-report merging, ownership-aware incident history, and live status updates.
- Authority/admin incident search and filters, status notes, assignment, escalation scheduling, notifications, map views, analytics, account administration, and dispatch availability.
- MongoDB-backed users, incidents, resources, timelines, notifications, and incident audit history.
- Ollama incident analysis returning validated structured JSON: disaster classification, severity, factual summary and description analysis, priority recommendation, resource types, and response actions. Results are stored separately from citizen-reported type and description, and marked advisory for human review.
- JWT-guarded REST and WebSocket subscriptions, role-restricted operational data, reporter-scoped incident access, rate-limited SOS intake, and secret-protected SMS webhook intake.
- Asynchronous Ollama AI analysis, reverse-geocoding, and nearby-resource enrichment with explicit pending/unavailable states and bounded HTTP timeouts.
- Responsive React dashboard, map, authentication, citizen tracking, notification and authority-management screens; English, Kannada and Hindi UI strings.
- Local environment documentation and Docker Compose startup ordering; JWT and first-admin secrets must be configured rather than relying on a known signing-key default.

## Verification performed

- `client`: `npm run build` — passed.
- `client`: `npm run lint` — passed.
- `backend`: `mvn test` — passed; 26 tests, 0 failures/errors, with the opt-in live Ollama test skipped in the normal suite (25 passed, 1 skipped).
- The HTTP/Mongo workflow integration test used a unique temporary database and a test-only administrator account; it verified health, login, citizen/authority registration, role restrictions, SOS duplicate merging, persisted reports, assignment/status/history/timeline, notifications, language preference, authority availability, and that a resolved incident does not absorb a new SOS. External enrichment was mocked for this test and is not counted as an external integration pass.
- `OllamaAiServiceLiveTest` was run separately with the installed `qwen3.5:4b` model and a unique temporary MongoDB database. It verified asynchronous model analysis, schema validation, completion status, persistence/reload of the nested analysis record, and preservation of the original report category and description. External geocoding/resource lookups were mocked in this live-AI test.
- Ollama unit tests cover valid structured responses, invalid responses, HTTP/service unavailability, and timeouts. Enrichment tests verify complete and unavailable states without overwriting citizen details.
- Location-provider tests verify reverse-geocoding and resource JSON decoding through the application-configured mapper.
- WebSocket tests verify that clients cannot publish STOMP messages, citizens cannot subscribe to authority broadcasts, and authorities can subscribe. Live authenticated citizen STOMP delivery was also verified locally using a synthetic report in the isolated test database.
- Browser smoke checks covered the public home, SOS, citizen registration, authority login form, and unauthenticated dashboard redirect. English/Kannada/Hindi screens rendered; no horizontal overflow was found at 390, 768, and 1440 px. SOS submission remained disabled until location was provided.
- Translation-key parity check — 168 keys present in English, Kannada, and Hindi.
- `GET /api/health` returned HTTP 200 in the running workflow integration test. The local MongoDB instance was reachable and the workflow test confirmed persistence in its isolated database.
- Docker Compose configuration parsed successfully when supplied a test-only `JWT_SECRET`. The Docker daemon was unavailable, so containers were not started.

## QA fixes made

- Corrected MongoDB property names to Spring Boot 4's `spring.mongodb.*`. The old `spring.data.mongodb.*` keys caused the runtime to select MongoDB's default `test` database instead of the configured AERIS database. The integration test now asserts its effective database name before writing.
- Configured Ollama from `OLLAMA_BASE_URL` and `OLLAMA_MODEL`; verified `qwen3.5:4b` via the local Ollama API. Requests disable model thinking and require a JSON schema to avoid empty reasoning-only responses. Responses are strictly validated; invalid or unavailable results are not persisted as AI findings.
- Fixed Spring Boot 4 response decoding for Ollama/Nominatim/Geoapify: response bodies are read as text then parsed with the configured Jackson mapper, avoiding Jackson 2/3 `JsonNode` converter incompatibility.
- Added explicit HTTP 403 handling for method-security denials and a focused regression assertion.
- Blocked client-originated STOMP `SEND` frames; the frontend only subscribes and does not need client publish capability.
- Prevented new SOS reports from being merged into already resolved incidents.
- Completed missing SOS and map translations in all three supported languages.
- Removed four known QA-only accounts and the empty QA-created collection left in MongoDB's `test` database by earlier failed test attempts. The current workflow test drops its unique temporary database after execution.

## Remaining integrations and limitations

- Ollama was reachable locally and `/api/tags` verified `qwen3.5:4b` installed. A synthetic incident was analyzed through the backend with the real local model and persisted in an isolated MongoDB database. The dashboard renders the structured analysis; no browser authenticated dashboard session was used to verify it visually.
- Geoapify requires `GEOAPIFY_API_KEY`; a real Geoapify request and Nominatim lookup were not verified. GPS permission and device coordinates were not exercised on a real device.
- No production database or data migration was used. Set `MONGO_DATABASE` to the existing database name when deploying against existing data; the configured default is `aeris`.
- SMS support is an authenticated inbound webhook endpoint, not an outbound SMS provider integration. Configure `SMS_WEBHOOK_SECRET` and a compatible external webhook sender to use it.
- Authenticated workflows were verified through HTTP/Mongo tests and direct STOMP delivery, not fully driven through the browser UI. Map tile/provider interactions and production-like deployment were not exercised end to end.
- Docker container startup could not be verified because the Docker daemon was unavailable. No external Atlas, Geoapify, or SMS provider was exercised.
- These results do not establish production readiness; external-provider, real-device, browser-driven authenticated workflow, and container-runtime verification remain outstanding.
