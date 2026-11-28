# AURA Store — Full-Stack E-Commerce Monorepo (TP3-4)

Full-stack MERN e-commerce platform (Storefront SSR + REST API + Admin Dashboard + MongoDB) adapted from [Cezerin2](https://github.com/Cezerin2/Cezerin2) and aligned with the **AURA Store** (IBM Design Language & Carbon v11) branding from `tpdev2`.

## Monorepo Structure

- `src/server` — Express/Koa REST API, AJAX endpoints, MongoDB integration, and database setup/seeding (`setup.ts`)
- `src/store` — React Server-Side Rendered (SSR) storefront
- `src/admin` — React Admin Dashboard for managing products, categories, orders, customers, and theme settings
- `src/client` — JavaScript/TypeScript client SDK for the REST API
- `theme` — AURA Store storefront theme (IBM Carbon `#0f62fe` accent, flat `0px` geometry, AURA Store logo & catalog settings)
- `config/` — Server, store, and admin configuration files (`server.yml`, `store.yml`, `admin.yml`)

## Requirements

- **Node.js** (LTS)
- **Yarn**
- **MongoDB** (running locally on `127.0.0.1:27017` or configured via `DB_URL`)

## Quick Start

```bash
# 1. Install dependencies
yarn install

# 2. Seed MongoDB with AURA Store categories, products, and pages
yarn setup <admin-email@example.com> http://localhost:3000

# 3. Build & start the full-stack app
yarn build
yarn start
```

- **Storefront:** `http://localhost:3000`
- **API Server:** `http://localhost:3001/api/v1`
- **Admin Dashboard:** `http://localhost:3000/admin`
