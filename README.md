# TerajuWorks — Frontend

The standalone static frontend repository for **TerajuWorks**, the construction planning and project-management technology product developed by Teraju Ciptabina Resources.

- **Production:** https://terajuworks.hellogomogie.com/
- **Repository:** https://github.com/terajuciptabina-eng/Terajuworks
- **Production branch:** `main`
- **Hosting:** GitHub Pages
- **Custom domain:** `CNAME` → `terajuworks.hellogomogie.com`
- **Backend source:** https://github.com/terajuciptabina-eng/terajuciptabina
- **API:** https://api.hellogomogie.com
- **Authentication:** https://auth.hellogomogie.com

This repository contains the browser-facing application: HTML pages, CSS, JavaScript, images and shared frontend components. It is deliberately a static frontend. Authentication, authorization, database operations, payment callbacks and private file operations are handled by the Cloudflare backend; do not add Vercel/serverless API routes to this repository.

## 1. Product overview

TerajuWorks connects construction cost planning to project execution and control:

`Project setup → Build / Renovation planning → Cost estimate → Contract / Invoice → Work Program → Progress → S-Curve → Project Insight`

The application has two workspaces:

- **Homeowner:** guided planning and cost visibility with controlled, primarily read-only access to protected construction data.
- **Contractor:** estimating and project execution workspace with the editing and project-control capabilities permitted by the account role.

The application supports country-aware context and rate/cost configuration. Do not assume every market uses Malaysian Ringgit; currency and market presentation must follow the selected country context.

## 2. Main application areas

### Public entry and account access

| Page | Responsibility |
|---|---|
| `index.html` | Product landing page and entry to the application |
| `activate-account.html` | Account activation |
| `verify-email.html` | Email verification |
| `reset-password.html` | Password reset |
| `homeowner.html` | Homeowner workspace |
| `contractor.html` | Contractor workspace |

Authentication is provided by the Auth Worker at `https://auth.hellogomogie.com`. Browser requests that rely on a signed-in user must preserve the existing session-cookie flow and send credentials with requests where required. Never place server secrets or proxy credentials in frontend JavaScript.

### Planning and estimating

| Page / module | Responsibility |
|---|---|
| `buildplanner-v2.html` | New-build planning and cost estimation |
| `renovationplanner-v2.html` | Renovation planning and cost estimation |
| `floor-plan-import.html` | Floor-plan import workflow |
| `quotations.html` | Cost Estimate history and saved estimate access |
| `contract.html` | Contract / invoice workflow |
| `calculation-rules.html` | Calculation-rules interface |

**BuildPlanner V2** uses built-up area and RM/sqft for new construction. It must not be forced into the renovation Existing/New area model.

**RenovationPlanner V2** keeps existing and new work/area values separate. Its renovation budget is generated or regenerated explicitly after the user changes the relevant room/area inputs; do not silently change that interaction model.

Simple Cost Estimate remains free. Detail Cost Estimate is a paid account-level entitlement priced at **RM9.90 for 30 days**, with manual renewal and no automatic debit. One active entitlement is shared by BuildPlanner and RenovationPlanner for the same account. Payment confirmation and entitlement activation are verified server-side; browser storage or URL parameters are not an entitlement source.

### Project execution and control

| Page | Responsibility |
|---|---|
| `work-program.html` | Work-programme planning based on the confirmed estimate |
| `progress.html` | Project progress updates |
| `s-curve.html` | Planned-versus-actual progress curve |
| `project-insight.html` | Project performance and insight view |

The confirmed estimate is the source for downstream project-control data. Preserve the estimate snapshot/version relationship so the Work Program and later progress records remain traceable to the accepted estimate.

### Admin Control

The Admin Control entry page is `admin.html`. The admin pages are separate modules rather than one monolithic screen.

| Page | Responsibility |
|---|---|
| `admin.html` | Admin Control landing page |
| `admin-insights.html` | Admin insights dashboard |
| `admin-database.html` | Admin data / database interface |
| `admin-calculation-rules.html` | Calculation-rule administration |
| `admin-rate-management.html` | Rate management |
| `admin-rate-comparison.html` | Rate comparison |
| `admin-contractor-market.html` | Contractor market administration |
| `admin-contractor-market-app.html` | Contractor market app view |
| `admin-quotation.html` | Quotation administration |
| `admin-quotation-app.html` | Quotation app view |
| `admin-class-slots.html` | Archicad class slot management |
| `admin-class-registration.html` | Class registration management |
| `admin-development-log.html` | Development history |
| `admin-legacy-migration.html` | Controlled legacy migration tools |
| `admin-payment-methods.html` | Detail Cost Estimate ToyyibPay environment settings |

The Payment Methods page controls the **Sandbox / Live environment for Detail Cost Estimate only**. Sandbox is the default. Live requires explicit Admin confirmation and dedicated Detail Cost Estimate Live credentials. Archicad Class payments retain their separate existing ToyyibPay credentials and payment flow; do not reuse or overwrite those credentials when changing Detail Cost Estimate settings.

## 3. Frontend architecture and important shared files

The application is implemented as static HTML with browser JavaScript and shared CSS/JS modules.

| File | Responsibility |
|---|---|
| `workspace-context.js` | Resolves the current workspace context |
| `project-control-api.js` | Shared project-control API client |
| `account-action.js` | Account-related browser actions |
| `country-context.js` | Country/market context |
| `cost-per-sqft.js` | Cost-per-area presentation and calculation helpers |
| `renovation-planner-v2-engine.js` | RenovationPlanner calculation engine |
| `renovation-calculation-rules.js` | Renovation calculation rules |
| `quotation-records.js` | Estimate/quotation record handling |
| `quotation-document-engine.js` | Quotation document generation |
| `quotation-quantity-fix.js` | Quotation quantity handling |
| `project-control-card-pdf.js` | Project-control PDF output |
| `buildplanner-state-persistence.js` | BuildPlanner state persistence |
| `buildplanner-payment.js` | Existing BuildPlanner payment-related frontend integration |
| `contractor-detailed-quotation.js` | Contractor detailed quotation integration |
| `contractor-master-bridge.js` | Contractor master-data bridge |
| `contractor-local-storage.js` | Legacy/local browser state integration; do not treat it as authoritative server entitlement |
| `state-rate-gate.js` | State/rate access controls |
| `state-rate-resolver.js` | State/rate resolution |
| `state-rate-record-bridge.js` | Rate record integration |
| `location-autocomplete.js` | Location autocomplete |
| `floor-plan-import-receiver.js` | Floor-plan import receiver |
| `auth-github.js` | Controlled GitHub integration used by supported admin/master-data flows |

Shared presentation and UI components live in `shared/`, including admin branding, loading states, calculation-rules UI, preview branding, workspace theme, brand lockup and button feedback.

Other assets:
- `assets/` — application assets.
- `images/` — image and brand assets.
- `data/` — static/reference data used by frontend modules.
- `bim/` — BIM-related frontend resources.
- `TerajuWorks/` — additional product module/assets retained in a nested directory. Check the actual page imports and deployment paths before editing a nested copy; the root-level pages listed above are the root entry points served by the configured GitHub Pages site.
- `admin/` — additional admin entry resource.

## 4. Production architecture

```text
Browser
  ├── GitHub Pages
  │     └── terajuworks.hellogomogie.com
  │
  ├── Auth Worker
  │     └── auth.hellogomogie.com
  │           ├── Session and account authentication
  │           └── Authenticated API proxy
  │
  └── API Worker
        └── api.hellogomogie.com
              ├── Cloudflare D1: terajuworks-auth
              └── Cloudflare R2: terajuworks-private-documents
```

| Layer | Production responsibility |
|---|---|
| GitHub Pages | Serves static frontend files only |
| Cloudflare Auth Worker | Account authentication, session handling, OAuth and authenticated API proxy |
| Cloudflare API Worker | Server-side application logic, authorization checks, data operations and payment verification |
| Cloudflare D1 | Account, quotation, project-control, rate, calculation-rule, contractor-market, class, admin and subscription records |
| Cloudflare R2 | Private documents and uploaded files |
| ToyyibPay | Payment gateway for supported payment flows |
| Resend | Transactional email delivery |

GitHub is the source-code and deployment control plane, not the live application database. Production records are stored in D1; private files are stored in R2.

The backend source and deployment workflows are maintained in `terajuciptabina-eng/terajuciptabina`, principally under `workers/api/`, `workers/auth/` and `.github/workflows/`. Read the relevant Worker README before changing backend contracts.

## 5. Authentication, security and data rules

- Preserve the existing Auth Worker session and cookie model.
- Send authenticated requests through the supported Auth/API endpoints; do not call protected backend operations with invented identity fields.
- The backend derives the account identity and role from the authenticated session/proxy context.
- Never trust localStorage, sessionStorage, query parameters or client-submitted account IDs as proof of entitlement or ownership.
- Never expose `AUTH_PROXY_SECRET`, admin keys, OAuth secrets, email API keys or ToyyibPay credentials in frontend source.
- Keep Homeowner and Contractor workspace authorization separate.
- Preserve country/market isolation and currency handling.
- Keep private uploads in the protected storage flow; do not publish private documents as static assets.
- Do not remove or bypass server-side payment verification.

## 6. Payment behaviour

### Detail Cost Estimate

- Price: RM9.90 / 30 days.
- Manual renewal; no auto debit.
- Shared account entitlement across BuildPlanner and RenovationPlanner.
- Simple Cost Estimate remains free.
- Sandbox is the default payment environment.
- Live activation requires explicit Admin confirmation and dedicated Live credentials.
- The selected environment is stored and enforced by the backend, not merely by a frontend toggle.

### Archicad Class

Archicad Class payment remains a separate payment flow with its existing credentials and handling. Do not repurpose the class payment credentials for Detail Cost Estimate, or alter class payment behaviour while implementing planner subscriptions.

## 7. Development and release workflow

1. Confirm the actual source file and trace how the page loads its scripts and shared modules.
2. Make changes on a feature branch; keep `main` as the production source branch.
3. Fix the underlying source rather than layering patches or creating competing copies.
4. Preserve the existing Homeowner/Contractor separation, planner calculation rules, estimate history, PDF output, payment return flow and project-control data relationships.
5. Run the available frontend syntax checks and relevant backend regression tests when changing API contracts.
6. For backend changes, use the tests and deployment workflows in the backend repository. Do not assume a frontend-only commit deploys a Worker.
7. Merge only after relevant checks pass.
8. Verify the production page and the affected authenticated workflow after GitHub Pages / Worker deployment completes.

This repository currently has a minimal `package.json` with `type: module`; it does not define a frontend build or test script. The frontend is served as static files. Do not invent a build command or introduce a build system without an explicit architectural reason.

Useful backend regression command (run from the backend repository after checking out that repository):

```bash
node --test tests/terajuworks-api-worker.test.js
```

## 8. Non-goals and protected boundaries

- This is not the Teraju Ciptabina Resources corporate website repository.
- Do not move the corporate website or change its domain from this repository.
- Do not reintroduce Vercel or Vercel serverless functions.
- Do not move the `latest-working` baseline unless explicitly requested.
- Do not merge frontend work into the backend repository just because both are part of the same product.
- Do not change production payment mode to Live without explicit approval.
- Do not alter Archicad Class payment configuration while changing Detail Cost Estimate.

## 9. Related repositories and addresses

| Purpose | Repository / URL |
|---|---|
| TerajuWorks frontend (this repository) | https://github.com/terajuciptabina-eng/Terajuworks |
| TerajuWorks backend and Worker source | https://github.com/terajuciptabina-eng/terajuciptabina |
| TerajuWorks production frontend | https://terajuworks.hellogomogie.com/ |
| Auth gateway | https://auth.hellogomogie.com |
| API | https://api.hellogomogie.com |
| Teraju Ciptabina Resources corporate website | https://terajuciptabina.hellogomogie.com/ |

## 10. Documentation boundaries

- This README documents the TerajuWorks frontend, its pages, shared modules, production architecture and frontend/backend boundaries.
- The backend repository README documents the company website repository and its co-located Worker source.
- `workers/api/README.md` documents API routes, bindings, secrets and API deployment.
- `workers/auth/README.md` documents authentication, session handling, proxy behaviour and Auth Worker deployment.
