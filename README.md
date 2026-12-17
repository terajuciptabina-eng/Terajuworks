# TerajuWorks

Independent GitHub repository for the TerajuWorks frontend.

## Production architecture

- Frontend: https://terajuworks.hellogomogie.com/
- Frontend hosting: GitHub Pages, custom domain from `CNAME`
- Frontend source: this repository, branch `main`
- API backend: https://terajuciptabina.vercel.app
- API source: `terajuciptabina-eng/terajuciptabina`, branch `main`

The frontend continues to use the existing API backend so account records, quotations, payment callbacks, rates and project-control data retain their existing storage and behavior. GitHub Pages is static hosting and does not execute the `api/` functions in this repository.

## Calculation master source

The calculation-rule master files are maintained in this repository:

- `TerajuWorks/admin-calculation-rules.html`
- `TerajuWorks/shared/calculation-rules-ui.css`

The original Vercel backend reads and writes these files using `TERAJUWORKS_REPO` (default: `terajuciptabina-eng/Terajuworks`). `GITHUB_REPO` remains pointed at the original company repository for existing account and project data.

## Migration safeguards

- Preserve BuildPlanner V2 and RenovationPlanner V2 behavior.
- Preserve Homeowner and Contractor workspaces.
- Preserve cost estimates, quotations, PDF generation and payment return handling.
- Preserve calculation rules, country/rate configuration and contractor market logic.
- Preserve project control, work programme, progress and S-curve.
- Do not remove the legacy `TerajuWorks/` source folder from the original repository until all remaining backend and workflow dependencies have been migrated and verified.
