# Architecture

```mermaid
flowchart LR
    U[Browser] --> CF[CloudFront]
    CF --> S3[S3 Static Frontend]
    U -->|HTTPS| API[App Runner Container]
    API --> SVC[Service Layer]
    SVC --> REPO[Repository Layer]
    REPO --> RDS[(Amazon RDS Postgres)]
    API --> CW[CloudWatch Logs]
    API --> SM[AWS Secrets Manager]
```

## Key decisions

- `controller/handler -> service -> repository` is preserved in code.
- DTO/validation lives apart from domain model.
- Error responses always use:
  `{ "code": "...", "message": "...", "details": [...] }`
- API key is injected via environment variable and can be sourced from Secrets Manager in AWS.
- The frontend is stateless and keeps `API URL` + `API Key` in localStorage for MVP use.
