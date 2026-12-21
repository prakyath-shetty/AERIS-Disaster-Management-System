# MongoDB schema compatibility

The Spring backend retains the existing Mongoose collection names:

- `users`
- `incidents`
- `timelines`
- `resources`
- `emergencyresources`
- `escalationrules`
- `notifications`

Existing documents are reused without field migration. Legacy `source`, `severity`, `status`, `createdAt`, `updatedAt` and location fields are preserved in their existing names.

New incident fields are Java model properties and remain compatible with the existing MongoDB JSON field names.
