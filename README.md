# TerajuWorks

Independent GitHub repository for the TerajuWorks frontend.

## Production architecture

- Frontend: https://terajuworks.hellogomogie.com/
- Frontend hosting: GitHub Pages with the custom domain in `CNAME`
- Frontend source: this repository, branch `main`
- API backend: Cloudflare Worker at https://api.hellogomogie.com
- Authentication: Cloudflare Worker at https://auth.hellogomogie.com
- Application database: Cloudflare D1 database `terajuworks-auth`
- Private document storage: Cloudflare R2 bucket `terajuworks-private-documents`
- Backend source and deployment workflows: `terajuciptabina-eng/terajuciptabina`, branch `main`

GitHub Pages serves the static frontend only. All server-side operations, authentication, application data, payment callbacks and private document storage are handled by Cloudflare Workers, D1 and R2.

## Calculation master source

The calculation-rule master files are maintained in this repository:

- `TerajuWorks/admin-calculation-rules.html`
- `TerajuWorks/shared/calculation-rules-ui.css`

The Cloudflare API Worker reads and writes these files through the controlled GitHub repository integration. GitHub is source control for application code and selected master configuration; production application records are stored in Cloudflare D1, and private student documents are stored in Cloudflare R2.

## Migration safeguards

- Preserve BuildPlanner V2 and RenovationPlanner V2 behavior.
- Preserve Homeowner and Contractor workspaces.
- Preserve cost estimates, quotations, PDF generation and payment return handling.
- Preserve calculation rules, country/rate configuration and contractor market logic.
- Preserve project control, work programme, progress and S-curve.
- Do not reintroduce serverless API functions into this static frontend repository.
