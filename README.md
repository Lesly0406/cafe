# CaféControl – Sistema Integral de Gestión de Cafetería

## Objetivo
Desarrollar un sistema web para organizar una cafetería, administrar productos, pedidos, usuarios y ventas, y generar información estadística y reportes PDF. El sistema incorpora autenticación, permisos, controles de acceso y auditoría.

## Tecnologías
- Frontend: React + Vite
- Backend: NestJS + TypeORM
- Base de datos: PostgreSQL
- Seguridad: JWT, bcrypt, CAPTCHA matemático, bloqueo temporal por intentos fallidos
- Documentación: Swagger
- Reportes: PDFKit
- Gráficos: Recharts
- Contenedores: Docker Compose y manifiestos Kubernetes

## Requisitos
Node.js 20+, npm y Docker Desktop. Para desarrollo local también se puede usar PostgreSQL instalado.

## Inicio rápido con Docker
Desde la carpeta raíz:
```bash
docker compose up --build
```
- Frontend: http://localhost:5173
- API: http://localhost:3000/api
- Swagger: http://localhost:3000/api/docs
- PostgreSQL: localhost:5432

La base se crea automáticamente. Para crear el primer usuario:
1. Abre la pantalla de registro.
2. Registra un usuario con el rol `ADMIN`.
3. Inicia sesión y administra el sistema.

> En una instalación real, el registro público nunca debe permitir elegir ADMIN. Para la demostración académica se habilita esa opción; antes de publicar, limita el alta de administradores a un proceso privado.