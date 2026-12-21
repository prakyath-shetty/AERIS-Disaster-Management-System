# AERIS architecture

React communicates with Spring Boot through REST APIs and STOMP/SockJS.

Spring Boot is organized into:

- `controller` - HTTP endpoints
- `service` - application workflows
- `repository` - MongoDB persistence
- `model` - MongoDB documents
- `dto` - validated request bodies
- `security` - JWT and Spring Security
- `integration` - Ollama and location providers
- `exception` - centralized API errors

MongoDB is the shared persistence layer. External AI and geolocation integrations have explicit unavailable/error behavior rather than fabricated output.
