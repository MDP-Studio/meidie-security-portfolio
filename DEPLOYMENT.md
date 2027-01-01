# Deployment Notes

## Current production target

The portfolio is served directly by Cloudflare Workers Static Assets. Cloudflare serves the public files even when the original server is offline.

- Production URL: `https://meidie.mdpstudio.com.au`
- GitHub repository: `https://github.com/MDP-Studio/meidie-security-portfolio`
- Hosting: Cloudflare Workers Static Assets
- Scope: only `meidie.mdpstudio.com.au/*`

The previous Netlify site is a historical fallback. Do not run the old DNS
action or attach the custom domain to Netlify. Exact overlay addresses, remote
paths, site identifiers, and container identifiers stay in the private MDP
deployment runbook.

## Preflight

Run from the repository root:

```bash
node --test tests/evidence_freshness.test.js tests/portfolio_content.test.js
node tools/check_evidence_freshness.js --fail-on-unwaived-warning
node tools/check_layout.js
bash tools/sync_public.sh
node tools/check_page.js
```

Do not deploy with unresolved evidence findings. A new content-addressed PDF
will not exist at its production URL until the release. Before cutover, verify
portfolio URLs against the candidate bundle, verify all other sources live, and
label the resulting snapshot as release preflight. After cutover, rerun the
standard live checker against the public hostname without substitutions.

## Cloudflare release

1. Run the checks above with Playwright and Chrome available. Verify the résumé hash and the dated public evidence report. Inspect the exact contents of `public/`. Open the featured projects from their shared links in fresh tabs, try Back and refresh, expand the sample decisions and compare them with the linked test. Check that a denied copy recovers and does not steal focus after switching projects.
2. In the MDP publishing workspace, stage the `portfolio` target from that folder. Use a clean stage for each build and confirm the hostname and static asset allowlist. The current source already links to screenshots and code for offline demos.
3. Run the Wrangler dry run, then run the site checker against the local Worker. Verify the redirect aliases, missing-file behaviour, headers and asset hashes.
4. After approval, publish just the staged portfolio release using temporary access. Verify the live hostname and revoke the release credentials. On failure, restore the prior verified Worker version for this hostname.

The [nginx deployment](deploy/README.md) and the historical Netlify configuration are fallback references. Their settings do not configure the Worker.

## Live checks

Verify status and content for:

- `/`
- `/security` and `/security.html`
- `/evidence` and `/evidence.html`
- `/artifact-manifest.json`
- `/evidence-registry.json`
- `/reports/evidence-freshness.md`
- `/reports/evidence-freshness.json`
- `/.well-known/security.txt`
- `/robots.txt` and `/sitemap.xml`

Confirm `/security-policy` redirects to `/security` and `/evidence-health`
redirects to `/evidence`. Inspect response headers and compare downloaded files with the release hashes.
Record the source commit, release version and verification time in the private runbook.

## GitHub Actions

`.github/workflows/deploy.yml` verifies and uploads a deployable `public/` bundle;
it does not mutate DNS or deploy to the dormant Netlify project.

`.github/workflows/evidence-freshness.yml` runs weekly without deploying or
committing changes. It publishes the non-secret evidence report to the job summary
and an uploaded workflow artifact.
