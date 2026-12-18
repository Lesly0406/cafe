# Publicación y entrega

## GitHub
1. Crea un repositorio nuevo en GitHub llamado `cafe-control`.
2. Abre una terminal en la carpeta raíz del proyecto.
3. Ejecuta:
```bash
git init
git add .
git commit -m "Sistema CaféControl"
git branch -M main
git remote add origin https://github.com/TU-USUARIO/cafe-control.git
git push -u origin main
```
4. Copia la dirección del repositorio y envíala por el medio solicitado por tu docente.

## Hosting gratuito
Una opción académica es desplegar frontend y backend en servicios con planes gratuitos o créditos gratuitos, y usar PostgreSQL administrado. La disponibilidad y límites cambian:
- Frontend: Vercel o Netlify (directorio `frontend`, comando `npm run build`, salida `dist`).
- Backend: Render (directorio `backend`, build `npm install && npm run build`, start `npm run start`).
- Base de datos: PostgreSQL administrado compatible con Render u otro proveedor.

Variables del backend: `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`, `JWT_SECRET`, `FRONTEND_URL`.
Variable del frontend: `VITE_API_URL=https://TU-API/api`.
En el backend configura `FRONTEND_URL` con el dominio del frontend. No publiques secretos en GitHub.

## Docker
Desde la raíz:
```bash
docker compose up --build
```
Para detener:
```bash
docker compose down
```
Para detener y borrar también los datos de la base:
```bash
docker compose down -v
```

## Kubernetes
Los manifiestos están en `k8s/`. Construye las imágenes y publícalas en un registro, modifica los nombres de imagen y aplica:
```bash
kubectl apply -f k8s/
kubectl get pods
kubectl get services
```
Los manifiestos son una base para demostración local. Antes de producción configura Secrets, almacenamiento persistente, Ingress/TLS, probes y réplicas.
