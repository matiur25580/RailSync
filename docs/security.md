# Security baseline

- Helmet applies baseline HTTP security headers.
- CORS is restricted to the configured client origin.
- JSON request bodies are capped at 1 MB.
- Environment variables are validated at startup; secrets must not be committed.
- MongoDB connection errors prevent API startup.
- API errors return generic messages and do not expose stack traces to clients.

## Before production
Implement authenticated identity, division/tenant-scoped authorization, RBAC, rate limits, structured redacted logs, request correlation, secret rotation, TLS, backup/restore validation, security testing and incident response. M1 has no authenticated operational APIs or live train-control integration.
