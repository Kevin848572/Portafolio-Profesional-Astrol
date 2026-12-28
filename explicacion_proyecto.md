# Arquitectura y Guía del Proyecto: Portafolio-Astro

Este documento concentra el **contexto actualizado** del proyecto: stack, arquitectura, flujo de datos, seguridad, variables de entorno y comandos de desarrollo.

---

## 1. Stack Tecnológico Actual

- **Framework:** Astro (`output: 'hybrid'`) con adaptador `@astrojs/vercel/serverless`
- **Estilos:** Tailwind CSS + CSS Custom Properties (`:root` oscuro y `:root.light` claro)
- **Animaciones y gráficos:** GSAP (`ScrollTrigger`), Lenis (smooth scroll solo desktop) y Chart.js (CDN)
- **Base de datos:** Firebase Cloud Firestore (`src/lib/firebase.js` y `src/lib/db/*`)
- **Notificaciones de contacto (opcional):** Web3Forms (`PUBLIC_WEB3FORMS_KEY`)
- **Autenticación Admin:** JWT HS256 firmado con `node:crypto` + cookie `HttpOnly` (`admin_token`), validación en tiempo constante y `bcryptjs` para usuarios en Firestore
- **Gestor de paquetes:** `pnpm` (`pnpm-lock.yaml`, `pnpm-workspace.yaml`)

---

## 2. Arquitectura General

El proyecto combina una estructura **MVC** (`models`, `controllers`, `views`) con renderizado **SSR en Astro**, una **API REST** y un **panel administrativo protegido**:

```mermaid
flowchart TD
    subgraph Publico["Rutas Públicas SSR (src/pages)"]
        P1["/"]
        P2["/proyectos"]
        P3["/habilidades"]
        P4["/contactar"]
        P5["/panel"]
    end

    subgraph Admin["Panel Admin SSR (src/pages/admin)"]
        A1["/admin/login"]
        A2["/admin (Dashboard)"]
        A3["/admin/proyectos"]
        A4["/admin/habilidades"]
        A5["/admin/experiencia"]
        A6["/admin/perfil"]
        A7["/admin/mensajes"]
    end

    MW["Middleware SSR (src/middleware.ts)"]
    V["Vistas y Componentes (src/views)"]
    C["Controladores (src/controllers)"]
    DB["Repositorios Firestore (src/lib/db)"]
    M["Modelos Fallback (src/models)"]
    API["API REST (src/pages/api/*)"]
    FS[("Firebase Cloud Firestore")]

    Publico --> V --> C --> DB
    DB --> FS
    DB -. "Fallback si vacío/error" .-> M

    Admin --> MW --> API --> DB
    V -. "POST /api/contact" .-> API
```

### Estructura de Carpetas (`src/`)

- **`src/models/`**: datos iniciales estáticos y reglas de validación (`ProfileModel`, `ProjectModel`, `SkillModel`, `ExperienceModel`, `ContactModel`). Sirven como fallback automático si Firestore no está configurado o una colección está vacía.
- **`src/controllers/`**: puente entre vistas y datos (`ProfileController`, `ProjectController`, `SkillController`, `ExperienceController`, `ContactController`). Exponen métodos `*Async()` que leen desde `src/lib/db/*` y normalizan el formato hacia las vistas.
- **`src/lib/firebase.js`**: inicializa Firebase/Firestore leyendo `PUBLIC_FIREBASE_*` (o `FIREBASE_*` sin prefijo) desde `import.meta.env` y `process.env`.
- **`src/lib/db/`**: repositorios CRUD para `profile`, `projects`, `skills` (y `skill_categories`), `experiences` y `users`.
- **`src/lib/auth.ts`**: creación/verificación de tokens JWT HS256 (`AuthError`, `isAuthError()`, verificación de algoritmo y comparación segura `timingSafeEqual`).
- **`src/lib/validate.ts`**: helpers de validación de URLs (`isSafeUrl`) y arreglos de texto (`sanitizeStringArray`).
- **`src/middleware.ts`**: protege `/admin` y `/admin/*` (excepto `/admin/login`) e inyecta cabeceras HTTP de seguridad en todas las respuestas.
- **`src/views/`**: vistas públicas (`HomeView`, `ProjectsView`, `SkillsView`, `ContactView`), layout (`layouts/Layout.astro`) y componentes (`Hero`, `Navbar`, `DeveloperDashboard`, `ProjectShowcase3D`, `ExperienceTimeline`, `Preloader`, `KevinDevLogo`).
- **`src/components/admin/`**: `AdminLayout.astro`, `AdminNavbar.astro` y `AdminSidebar.astro`.
- **`src/pages/`**: rutas públicas SSR (`prerender = false`), rutas `/admin/*` y endpoints `/api/*`.

---

## 3. Endpoints API (`src/pages/api/`)

| Ruta | Métodos | Auth | Descripción |
| :--- | :--- | :--- | :--- |
| `/api/auth/login` | `POST` | Pública (rate limit) | Valida credenciales y emite cookie `HttpOnly` `admin_token` |
| `/api/auth/logout` | `POST` | Pública | Elimina la cookie `admin_token` |
| `/api/auth/me` | `GET` | Requiere sesión | Devuelve el usuario autenticado |
| `/api/contact` | `POST` | Pública | Valida, guarda en Firestore (`contacts`) y opcionalmente envía por Web3Forms |
| `/api/messages` | `GET`, `DELETE` | Requiere sesión | Lista o elimina mensajes de contacto (`?id=`) |
| `/api/profile` | `GET`, `PUT` | `PUT` requiere sesión | Lee o actualiza `profile/main` |
| `/api/projects` | `GET`, `POST` | `POST` requiere sesión | Lista o crea proyectos |
| `/api/projects/featured` | `GET` | Pública | Lista proyectos destacados |
| `/api/projects/[id]` | `GET`, `PUT`, `DELETE` | `PUT`/`DELETE` requieren sesión | Obtiene, edita o elimina un proyecto |
| `/api/skills` | `GET`, `POST` | `POST` requiere sesión | Lista categorías con skills o crea una skill |
| `/api/skills/flat` | `GET` | Pública | Lista plana de skills |
| `/api/skills/categories` | `POST` | Requiere sesión | Crea una categoría de skills |
| `/api/skills/[id]` | `GET`, `PUT`, `DELETE` | `PUT`/`DELETE` requieren sesión | Obtiene, edita o elimina una skill |
| `/api/experiences` | `GET`, `POST` | `POST` requiere sesión | Lista o crea experiencias |
| `/api/experiences/[id]` | `GET`, `PUT`, `DELETE` | `PUT`/`DELETE` requieren sesión | Obtiene, edita o elimina una experiencia |

---

## 4. Variables de Entorno

Usa `.env.example` como plantilla (no subas `.env` ni `.env.local` a Git):

- `PUBLIC_FIREBASE_API_KEY`, `PUBLIC_FIREBASE_AUTH_DOMAIN`, `PUBLIC_FIREBASE_PROJECT_ID`, `PUBLIC_FIREBASE_STORAGE_BUCKET`, `PUBLIC_FIREBASE_MESSAGING_SENDER_ID`, `PUBLIC_FIREBASE_APP_ID`: configuración de Firebase Firestore.
- `PUBLIC_WEB3FORMS_KEY` *(opcional)*: notificaciones por correo desde `/api/contact`.
- `ADMIN_USERNAME`, `ADMIN_PASSWORD`: credenciales del administrador principal (en **producción** son obligatorias; no existe fallback `admin`/`admin123`).
- `JWT_SECRET_KEY`: clave secreta de al menos 16 caracteres para firmar JWT (obligatoria en producción).

---

## 5. Seguridad Implementada

- Cookie `admin_token` con `HttpOnly`, `SameSite=Lax` y `Secure` en producción (no se almacena en `localStorage`).
- Middleware SSR bloquea `/admin` y `/admin/*` sin sesión válida.
- Errores de autenticación devuelven `401` (`AuthError`) y los endpoints no filtran detalles internos en `500`.
- Rate limit en memoria en `/api/auth/login`.
- Validación de URLs seguras (`isSafeUrl`) en APIs y escape HTML en vistas dinámicas/admin.
- Cabeceras HTTP de seguridad (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`, `Strict-Transport-Security` en prod).

---

## 6. Comandos Principales

```bash
# Instalar dependencias
corepack pnpm install

# Desarrollo (http://localhost:4321)
corepack pnpm dev

# Build de producción (incluye fix-vercel-runtime.mjs)
corepack pnpm build

# Previsualizar build
corepack pnpm preview
```

> **Nota sobre Node/Vercel:** `scripts/fix-vercel-runtime.mjs` ajusta automáticamente el runtime generado por `@astrojs/vercel` de `nodejs18.x` a `nodejs20.x`.
