# Cloud ToDo API + Web Client (MVP)

Покрито:
- REST API для задач
- PostgreSQL-схема та міграції
- X-API-Key auth
- простий Vanilla JS frontend
- Dockerfiles і docker-compose для локального запуску
- unit та integration тести
- OpenAPI spec
- GitHub Actions для lint/test/build/push

## Локальний запуск

1. Створіть файл `backend/.env` за зразком `backend/.env.example`.
2. Запустіть:
   ```bash
   docker compose up --build
   ```
3. Застосуйте міграції:
   ```bash
   docker compose exec backend npm run migrate
   ```

Після цього:
- API: `http://localhost:8080`
- Frontend: `http://localhost:3000`

## Змінні середовища

Backend:
- `PORT`
- `DATABASE_URL`
- `API_KEY`
- `ALLOWED_ORIGINS`
- `LOG_LEVEL`

Frontend:
- `API_URL`
- `API_KEY`

## Міграції

SQL-моделі лежать у `backend/migrations/`.
Скрипт:
```bash
cd backend
npm run migrate
```

## OpenAPI

Специфікація: `backend/openapi.yaml`

## AWS розгортання

- Backend: AWS App Runner, образ з ECR
- DB: Amazon RDS Postgres
- Secrets: AWS Secrets Manager
- Frontend: S3 static hosting + CloudFront
- Logs: CloudWatch Logs

## Архітектура

Див. `docs/ARCHITECTURE.md`
