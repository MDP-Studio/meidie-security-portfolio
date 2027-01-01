# Meidie Fei Portfolio

Meidie Fei’s security engineering portfolio covers phishing detection, Windows triage and web infrastructure. It opens with the junior role Meidie is seeking and pairs three expandable synthetic PayShield decisions with their [exact test](https://github.com/MDP-Studio/Automated-Phishing-Detection/blob/be18a255d55b9ab10a78627d092872f6d8707b34/tests/unit/test_agent_payment_tool.py#L448-L458). The résumé is available from the header on every page.

Live URL: <https://meidie.mdpstudio.com.au>

Historical Netlify fallback: <https://meidie-security-portfolio.netlify.app>

## Files

- `index.html` - recruiter-focused engineering portfolio homepage.
- `assets/casebook.css` - responsive casebook theme for the homepage and supporting pages.
- `assets/site.js` - one-time email scan, project links and current year. [PayShield](https://meidie.mdpstudio.com.au/#payshield) opens first. [PhishAnalyze](https://meidie.mdpstudio.com.au/#phishanalyze) remains directly accessible. Both examples and the full evidence are available without JavaScript. Each of the ten projects has a stable address. A denied clipboard write offers a selectable link while the same project is active.
- `SECURITY.md` - public vulnerability-reporting policy and artifact-integrity notes.
- `security.html` - deployable web version of the security policy.
- `artifact-manifest.json` - machine-readable artifact integrity and provenance surface.
- `evidence-registry.json` - reviewed project, policy, release, commit, and signing/provenance disclosure sources with a 45-day review window.
- `evidence.html` - [project-checks guide](https://meidie.mdpstudio.com.au/evidence.html) with a dated report and optional technical details, separate from the homepage.
- `reports/evidence-freshness.*` - dated Markdown and JSON snapshot shipped with the site.
- `.well-known/security.txt` - machine-readable security contact surface.
- `robots.txt` and `sitemap.xml` - crawler entry points for the public portfolio and security contact surface.
- `assets/` - project screenshots, favicon, and downloadable resume assets.
- `public/` - allowlisted deployable copy for Cloudflare Workers Static Assets.
- `deploy/` - optional nginx fallback with its own routing and header configuration.
- `tools/check_evidence_freshness.js` - validates live evidence or deterministic offline fixtures without logging response bodies or secrets.
- `tools/sync_public.sh` - syncs the source HTML, crawler files, policies, manifests, evidence reports, redirects, and public assets into `public/`.
- `tools/check_layout.js` - responsive, keyboard, motion and JavaScript fallback checks with Playwright and Chrome.
- `tools/generate_linkedin_featured.js` - captures the homepage illustration at 1200 × 627 and updates the share image URLs.
- `tools/generate_assets.py` - regenerates the bitmap project visuals.

## Deployment

The static site runs on Cloudflare Workers Static Assets at
<https://meidie.mdpstudio.com.au/>. The approved bundle contains only the files
copied by `tools/sync_public.sh`. A GitHub push verifies that bundle. A separate
release publishes it through the MDP deployment tooling. See [deployment notes](DEPLOYMENT.md)
for the preflight, public checks and the optional [nginx fallback](deploy/README.md).

## GitHub Actions

The workflow at `.github/workflows/deploy.yml` does the following on `main`:

- Runs the evidence checker tests and a live public evidence check.
- Generates non-secret Markdown and JSON evidence reports.
- Syncs and verifies the public deploy directory.
- Uploads the verified `public/` directory as a workflow artifact.
- Does not deploy, mutate DNS, or attach the dormant Netlify fallback.

The separate `.github/workflows/evidence-freshness.yml` workflow runs every
Monday at 02:17 UTC and on demand. It fails on errors and unwaived warnings,
writes the report to the job summary, and uploads the report as a workflow
artifact. It does not commit generated output or expose response bodies, headers,
credentials, tokens, cookies, query strings, or private repository data.

Run the checker locally:

```bash
node --test tests/evidence_freshness.test.js tests/portfolio_content.test.js
node tools/check_evidence_freshness.js --fail-on-unwaived-warning
bash tools/sync_public.sh
node tools/check_page.js
```

For browser changes, run `node tools/check_layout.js` with Playwright and Chrome available. Regenerate the preview with `node tools/generate_linkedin_featured.js` before syncing if the illustrated introduction changed.

The live check fails when a reviewed project commit moves and reports expected
review work such as a recommended missing `SECURITY.md`. Registry and manifest
review timestamps expire after 45 days. A clean report confirms only the
configured public surfaces at that moment and is not a security certification.

Network checks use an explicit hostname allowlist, reject private address ranges,
and revalidate redirects. They still rely on public DNS for the approved GitHub,
PyPI, MDP Studio and portfolio hostnames. Public content markers may be compared in memory,
but response bodies, headers, credentials, tokens, cookies, and query strings are
never written to the reports.

The registry requires a published security policy for `MDP-Studio/cf-dns-action`.
Review the [current policy](https://github.com/MDP-Studio/cf-dns-action/security/policy)
and the dated project-checks report for the observed status.

The Cloudflare release sets the public response headers. Verify CSP, HSTS, frame and MIME restrictions, referrer and cross-origin policies on the custom domain after each release. Nginx and Netlify configuration only apply to their respective fallback hosts.

## Security Reporting

Vulnerability reports for the portfolio should be sent privately to <meidie@mdpstudio.com.au> with the subject `[Security] report: Meidie security portfolio`.

Public discovery surfaces:

- Web policy: <https://meidie.mdpstudio.com.au/security>
- GitHub policy: [`SECURITY.md`](SECURITY.md)
- Artifact manifest: <https://meidie.mdpstudio.com.au/artifact-manifest.json>
- Evidence freshness: <https://meidie.mdpstudio.com.au/evidence>
- Evidence registry: <https://meidie.mdpstudio.com.au/evidence-registry.json>
- security.txt: <https://meidie.mdpstudio.com.au/.well-known/security.txt>

## Updating Resume Files

The header on each page links to the content-addressed PDF in `artifact-manifest.json`.
The unversioned filename remains a compatibility alias:

- `assets/Meidie_Fei_Cyber_Security_Resume.pdf`

Edit `resume/Meidie_Fei_Cyber_Security_Resume.md`, then run:

```bash
python -m pip install python-docx reportlab
python resume/build_resume_assets.py
```

The targeted public PDF is written to `assets/`. Application-specific resumes and cover letters should stay under ignored local folders such as `applications/agoda/`.

## Regenerate Visual Assets

```bash
python tools/generate_assets.py
```

The script uses Pillow and writes JPEG assets into `assets/`.
