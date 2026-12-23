# TerajuWorks API Worker

Production API: `https://api.hellogomogie.com`

- Worker: `terajuworks-api`
- Wrangler configuration: `workers/api/wrangler.toml`
- D1 database: `terajuworks-auth`
- R2 bucket: `terajuworks-private-documents`
- Auth gateway: `https://auth.hellogomogie.com`
- Frontend: `https://terajuworks.hellogomogie.com`

## Repository ownership

The API Worker source, tests, Wrangler configuration and deployment workflows are maintained in this repository. The corporate website repository must not be used as a source or deployment dependency for TerajuWorks.

## Deployment

Deploy using the TerajuWorks API Worker GitHub Actions workflow after the target repository's required Actions secrets have been configured. Production uses the existing Cloudflare Worker, D1 database and R2 bucket; moving source code does not create or migrate production data.

Required bindings and secrets are defined in `wrangler.toml` and the deployment workflow. Never commit secret values. Do not change production domains, D1 identifiers, R2 bindings, payment environment or OAuth configuration as part of repository separation.

## Validation

Run the isolated regression suite from the repository root:

```bash
node --test tests/terajuworks-api-worker.test.js
```

Check the production health endpoint after an approved deployment:

```bash
curl --fail https://api.hellogomogie.com/health
```
