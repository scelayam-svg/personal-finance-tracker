# Personal Finance Tracker

Aplicación web para el seguimiento de finanzas personales: cuentas en múltiples monedas, transacciones, presupuestos por categoría, gastos fijos con generación automática de movimientos, y un asistente que analiza el comportamiento financiero del usuario y genera consejos.

**Demo pública:** https://personal-finance-tracker-nine-lac.vercel.app
**Repositorio:** https://github.com/scelayam-svg/personal-finance-tracker

Para probar la aplicación, registrate con cualquier email y contraseña desde la pantalla de registro — no hay credenciales de demo compartidas, cada persona que la prueba usa su propia cuenta aislada.

---

## El problema que resuelve

Llevar el control de las finanzas personales en Costa Rica implica un problema que la mayoría de las apps de finanzas (pensadas para un solo país, una sola moneda) no resuelven bien: **manejar simultáneamente colones y dólares** sin perder precisión ni comparabilidad. Esta aplicación permite:

- Registrar cuentas en CRC o USD indistintamente.
- Ver el panorama financiero completo convertido a una moneda base, sin perder el registro del monto y la tasa de cambio originales.
- Planificar gastos fijos recurrentes (alquiler, servicios, suscripciones) y que el sistema genere automáticamente las transacciones reales cuando corresponde, en vez de solo proyectar.
- Recibir alertas automáticas cuando el comportamiento de gasto se desvía de lo normal.

---

## Arquitectura

```
┌─────────────────┐         ┌──────────────────┐         ┌─────────────────┐
│  React + Vite    │ ──────▶ │  Express + TS     │ ──────▶ │  PostgreSQL      │
│  (Vercel)         │  HTTPS  │  (Fly.io, Docker)  │  Prisma │  (Neon)           │
└─────────────────┘         └──────────────────┘         └─────────────────┘
```

- **Frontend**: React 19 + TypeScript, servido como estático en Vercel, con PWA instalable.
- **Backend**: API REST con Express + TypeScript, contenerizado con Docker, corriendo en Fly.io.
- **Base de datos**: PostgreSQL administrado por Neon (serverless, con pooling de conexiones).

El backend está estructurado por módulos (`auth`, `accounts`, `categories`, `transactions`, `budgets`, `fixed-expenses`, `insights`), cada uno separado en capas: `routes` → `controller` → `service`. La lógica de negocio vive en los `service`, sin dependencia de Express, lo que la hace testeable de forma aislada.

---

## Stack tecnológico

**Backend**
- Node.js, Express, TypeScript
- Prisma ORM sobre PostgreSQL
- JWT (access token) + refresh tokens en cookie `httpOnly` (rotación de sesión sin re-login)
- bcrypt para hashing de contraseñas
- Zod para validación de entrada en cada endpoint
- Jest para tests unitarios
- helmet + rate limiting (express-rate-limit) como capas de seguridad HTTP

**Frontend**
- React + TypeScript + Vite
- React Router
- Axios con interceptores (adjunta el access token, reintenta automáticamente tras un refresh)
- Recharts para visualización de datos
- lucide-react para iconografía
- vite-plugin-pwa (manifest + service worker)

**Infraestructura**
- Docker (imagen del backend)
- Fly.io (hosting del backend, siempre activo, sin cold starts)
- Vercel (hosting del frontend)
- Neon (PostgreSQL serverless, sin expiración en el plan gratuito)

---

## Funcionalidades

- **Autenticación**: registro, login, sesión persistente vía refresh token, logout con revocación.
- **Cuentas**: múltiples cuentas por usuario, en colones o dólares, de tipo efectivo/banco/tarjeta.
- **Categorías**: categorías globales predefinidas + categorías personalizadas por usuario.
- **Transacciones**: ingresos y gastos, con conversión automática a moneda base al momento de creación (guardando el monto original, el monto convertido, y la tasa usada — nunca se recalcula retroactivamente), filtros por cuenta/categoría/fecha, paginación, exportación a CSV.
- **Presupuestos**: límite mensual por categoría, con cálculo de porcentaje usado contra las transacciones reales del período.
- **Gastos fijos e ingresos recurrentes**: registro de gastos e ingresos mensuales/quincenales; un job (disparado al cargar el Dashboard) genera automáticamente la transacción real correspondiente cuando corresponde según la frecuencia configurada, evitando duplicados.
- **Dashboard**: resumen del mes, balance por cuenta, gráfico de gasto por categoría (pie chart + ranking de barras), últimas transacciones, y un panel de consejos financieros generado por reglas.
- **Asistente financiero (basado en reglas)**: compara el gasto del mes contra el mes anterior (general y por categoría), alerta sobre presupuestos cerca de agotarse o excedidos, y advierte si el compromiso de ingreso en gastos fijos supera un umbral saludable.
- **PWA**: instalable desde el navegador en escritorio o celular, sin pasar por App Store/Google Play.

---

## Decisiones técnicas y por qué

**Conversión de moneda inmutable, no recalculada.** Cada transacción guarda `amount` (monto original), `amountInBaseCurrency` (convertido) y `exchangeRateUsed` (la tasa exacta usada). Esto sigue el mismo principio que un sistema contable real: el historial no cambia si la tasa de cambio se mueve después. La tasa se obtiene de una API pública con caché en memoria (1 hora) y un valor de respaldo hardcodeado si la API externa falla — el sistema se degrada con gracia en vez de romperse.

**Ownership validation a nivel de query, no solo de UI.** Cada consulta a un recurso (cuenta, transacción, presupuesto, etc.) filtra simultáneamente por el `id` del recurso y el `userId` del usuario autenticado. Un usuario no puede acceder a datos de otro ni adivinando IDs.

**Refresh tokens en cookie `httpOnly` en vez de JWT único en `localStorage`.** El access token vive en memoria (15 minutos de vida) y nunca toca `localStorage`, reduciendo la superficie de ataque ante XSS. El refresh token vive en una cookie `httpOnly`, `Secure`, `SameSite=None` (necesaria porque frontend y backend están en dominios distintos), y se valida contra un registro en base de datos que permite revocación real en logout — algo que un JWT autocontenido no permite hacer antes de su expiración natural.

**Monolito modular en vez de microservicios.** Se evaluó conscientemente un split en múltiples servicios (por ejemplo, separar el motor de conversión de moneda o el asistente de insights), pero para el volumen de datos y tráfico de este proyecto, la complejidad operativa de microservicios (orquestación, comunicación entre servicios, despliegues coordinados) no se justifica. Un monolito bien organizado en módulos con límites claros es la decisión más madura a esta escala.

**Fly.io + Neon en vez de un único proveedor gratuito con más fricción.** Se probó primero con Render (gratis), pero su free tier apaga el servicio tras inactividad (cold start de 30-50 segundos) y expira bases de datos gratuitas a los 30 días. Se evaluó también Oracle Cloud Free Tier (verdaderamente gratis y siempre activo), pero su proceso de verificación de cuenta rechazó el registro repetidamente sin causa clara. La combinación final — Fly.io (backend siempre activo) + Neon (Postgres sin expiración) — resuelve el problema real de tener una demo funcional de forma permanente, sin costo.

**Job de generación automática disparado por el cliente, no por un cron server-side.** Sin un scheduler dedicado disponible en el plan gratuito de hosting, el chequeo de "¿hay gastos fijos pendientes de generar?" se dispara cada vez que el usuario carga la pantalla de Gastos Fijos. Es idempotente (no duplica transacciones) y suficiente para el patrón de uso esperado de una app personal.

**Asistente de insights basado en reglas, no en un LLM.** Se evaluó usar un modelo de lenguaje para generar los consejos financieros, pero las comparaciones (variación de gasto mes a mes, umbrales de presupuesto, porcentaje de ingreso comprometido) son determinísticas y no requieren razonamiento generativo. Usar un LLM ahí agregaría latencia, costo, y una dependencia externa sin mejorar la calidad del resultado. Queda documentado como posible extensión futura: un endpoint que tome el resumen financiero estructurado del usuario y se lo pase a un LLM para generar consejos en lenguaje más natural o detectar patrones no cubiertos por las reglas actuales.

---

## Lo que se evaluó y se descartó conscientemente

- **Parser de correos bancarios con NLP/LLM** para importar transacciones automáticamente: interesante como idea, pero sobre-ingeniería para el problema — un parser de reglas simples resolvería la mayoría de los casos sin necesitar un modelo de lenguaje en el flujo crítico.
- **Redis** para cache/rate-limiting/sesiones: herramienta válida en general, pero no resuelve ningún problema real a la escala actual del proyecto (rate limiting en memoria es suficiente para un solo proceso).
- **AWS Lambda / arquitectura serverless completa**: el objetivo de "escalar a cero" ya está cubierto por Fly.io sin la complejidad adicional de gestionar funciones serverless por separado.

---

## Seguridad

- Contraseñas hasheadas con bcrypt, nunca almacenadas ni transmitidas en texto plano.
- Autenticación JWT de corta duración + refresh tokens revocables almacenados (hasheados) en base de datos.
- Validación de entrada con Zod en todos los endpoints.
- Prisma como ORM parametrizado (sin concatenación manual de SQL, sin superficie de inyección SQL clásica).
- Cabeceras de seguridad HTTP vía `helmet`.
- Rate limiting (10 intentos / 15 min por IP) en los endpoints de autenticación.
- CORS restringido a orígenes explícitamente permitidos, con soporte de credenciales para las cookies de sesión.
- Todo el tráfico corre sobre HTTPS (Vercel, Fly.io y Neon proveen TLS por defecto); la conexión a la base de datos fuerza `sslmode=require`.
- Secretos y credenciales fuera del repositorio, gestionados como variables de entorno en cada proveedor.

**Limitaciones conocidas, documentadas conscientemente:**
- No hay verificación de email al registrarse.
- El refresh token no rota en cada uso (se reutiliza hasta su expiración de 7 días o revocación manual); una rotación en cada refresh sería una mejora de seguridad adicional.
- El asistente de insights (Nivel 1, basado en reglas) no incluye todavía la variante con LLM generativo planteada como extensión futura.

---

## Cómo correrlo localmente

### Requisitos
- Node.js 20+
- Docker (para PostgreSQL local) o una base de datos PostgreSQL accesible (Neon, por ejemplo)

### Backend

```bash
cd backend
npm install
cp .env.example .env
# completar DATABASE_URL, DIRECT_URL y JWT_SECRET en .env
# generar un JWT_SECRET seguro con:
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"

npx prisma migrate dev
npx prisma db seed   # crea las categorías globales
npm run dev          # http://localhost:4000
```

Si no tenés una base PostgreSQL a mano, podés levantar una local con Docker:

```bash
docker compose up -d   # usa el docker-compose.yml incluido en backend/
```

### Frontend

```bash
cd frontend
npm install
cp .env.example .env
# VITE_API_URL=http://localhost:4000/api
npm run dev             # http://localhost:5173
```

### Tests

```bash
cd backend
npm test
```

---

## Estructura del repositorio

```
personal-finance-tracker/
├── backend/
│   ├── prisma/               # schema y migraciones
│   ├── src/
│   │   ├── modules/          # un módulo por dominio (auth, accounts, transactions, ...)
│   │   ├── middlewares/      # auth, manejo de errores
│   │   ├── utils/            # jwt, password, currency
│   │   └── lib/              # instancia de Prisma
│   └── Dockerfile
└── frontend/
    ├── src/
    │   ├── pages/             # una pantalla por ruta
    │   ├── components/        # Layout, ProtectedRoute, Skeleton
    │   ├── services/          # cliente HTTP por dominio
    │   ├── context/           # AuthContext
    │   └── hooks/
    └── vite.config.ts
```

---

## Nota sobre el estado de la infraestructura gratuita

Este proyecto corre íntegramente sobre planes gratuitos (Neon, Fly.io, Vercel). Neon no expira en su plan gratuito; Fly.io no tiene cold starts en el plan usado. Si en algún momento la demo pública no responde, es probable que se deba a un cambio en las políticas de free tier de alguno de estos proveedores, no a un problema del código en sí.