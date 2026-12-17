# TerajuWorks

Independent repository for the TerajuWorks application, extracted from `terajuciptabina-eng/terajuciptabina`.

## Migration baseline
- Source repository: `terajuciptabina-eng/terajuciptabina`
- Source branch: `main`
- Source commit: `45f81a0abc6a038a07d3d1935735cc8c0a4d6c9e`
- Application source is preserved under `TerajuWorks/` so existing relative asset and navigation paths remain stable.
- API handlers are under `api/`; application data is under `data/`.

## Important
This repository is being separated in stages. Do not change production API endpoints, secrets, payment callbacks, data ownership, or deploy configuration until the independent backend and regression checks are completed. The original repository remains unchanged.

## Deployment
GitHub Pages can serve the static application from `/TerajuWorks/` using the root redirect. API routes require a serverless deployment configured for `api/` and the existing environment variables. GitHub Pages alone cannot run API functions.

## Preserve
- BuildPlanner V2 and RenovationPlanner V2
- Homeowner and Contractor workspaces
- Cost estimates, quotations, PDF engine
- Calculation rules and country/rate configuration
- Project control, work programme, progress, S-curve
- Admin modules and contractor market
