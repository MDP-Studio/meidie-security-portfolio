const fs = require("fs");
const crypto = require("crypto");

const html = fs.readFileSync("index.html", "utf8");
const securityHtml = fs.readFileSync("security.html", "utf8");
const evidenceHtml = fs.readFileSync("evidence.html", "utf8");
const securityMd = fs.readFileSync("SECURITY.md", "utf8");
const publicHtml = fs.readFileSync("public/index.html", "utf8");
const resumeSource = fs.readFileSync("resume/Meidie_Fei_Cyber_Security_Resume.md", "utf8");
const artifactManifest = JSON.parse(fs.readFileSync("artifact-manifest.json", "utf8"));
const evidenceRegistry = JSON.parse(fs.readFileSync("evidence-registry.json", "utf8"));
const evidenceReport = JSON.parse(fs.readFileSync("reports/evidence-freshness.json", "utf8"));
const publicCopy = `${html}\n${securityHtml}\n${evidenceHtml}`;
const scripts = [
  ...[...publicCopy.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((match) => match[1]),
  fs.readFileSync("assets/site.js", "utf8"),
];

for (const script of scripts) {
  new Function(script);
}

const fileHash12 = (filePath) =>
  crypto.createHash("sha256").update(fs.readFileSync(filePath)).digest("hex").slice(0, 12);

const casebookCssVersion = fileHash12("assets/casebook.css");
const siteJsVersion = fileHash12("assets/site.js");
const resumeArtifact = artifactManifest.artifacts.find((artifact) => artifact.id === "resume-pdf");
const currentResumeFilename = resumeArtifact ? resumeArtifact.path.split("/").pop() : "";

const refs = [...publicCopy.matchAll(/(?:src|href)="(assets\/[^"]+)"/g)]
  .map((match) => match[1].split(/[?#]/)[0]);
const deployAssets = [
  "favicon.jpg",
  "linkedin-featured-portfolio.png",
  "Meidie_Fei_Cyber_Security_Resume-db71f281ed7b.pdf",
  currentResumeFilename,
  "Meidie_Fei_Cyber_Security_Resume.pdf",
  "site.css",
  "casebook.css",
  "site.js",
  "screenshot-phishanalyze.png",
  "screenshot-payshield.png",
  "screenshot-rmm-hunter.png",
  "screenshot-securevote.png",
  "screenshot-cryptotoolkit.png",
];
const missing = [...new Set(refs)].filter((ref) => !fs.existsSync(ref));
const requiredFiles = [
  "SECURITY.md",
  "security.html",
  "evidence.html",
  "artifact-manifest.json",
  "evidence-registry.json",
  "reports/evidence-freshness.md",
  "reports/evidence-freshness.json",
  "_redirects",
  ".well-known/security.txt",
];
const missingRequired = requiredFiles.filter((ref) => !fs.existsSync(ref));
const requiredSnippets = [
  [html, 'href="security.html"', "index security policy link"],
  [html, 'href="evidence.html">Project checks', "index project checks link"],
  [html, "IT support, service desk, QA and technical internship", "index current target roles"],
  [html, "Student visa (subclass 500)", "index concise visa category"],
  [html, "Program completed 30 November 2026", "index RMIT formal program completion date"],
  [html, "<dt>Full-time availability</dt>", "index current availability"],
  [html, "Work is subject to current visa conditions", "index work rights distinct from availability"],
  [html, "two weeks after an offer", "index transition separate from availability"],
  [html, "Fixed Excel annual reports and dashboards", "index supported paid-work evidence"],
  [html, "<h3>Shadow Play by Peppers</h3>", "index current employer"],
  [html, '<p class="experience-role">Houseperson</p>', "index current role"],
  [html, "March 2026 - Present", "index current role start month"],
  [html, "<h3>Cynch Security</h3>", "index Cynch employer"],
  [html, "Software Development Intern · Supervised RMIT industry project", "index supervised Cynch internship"],
  [html, "CAVI In-Cabin AI Demo", "index CAVI team prototype"],
  [html, "Simulated signals only. No real vehicle control or production integration.", "index CAVI prototype boundary"],
  [html, "assets/screenshot-phishanalyze.png", "index PhishAnalyze real screenshot"],
  [html, "assets/screenshot-rmm-hunter.png", "index RMM Hunter real screenshot"],
  [html, "assets/screenshot-securevote.png", "index SecureVote real screenshot"],
  [html, "assets/screenshot-cryptotoolkit.png", "index CryptoToolkit real screenshot"],
  [html, "async analyser orchestration", "index phishing validation"],
  [html, "signed STIX/Sigma export integrity", "index phishing export validation"],
  [html, "Current v0.3.4 public build is an unsigned historical beta", "index RMM trust boundary"],
  [html, "concurrent voting", "index SecureVote concurrency validation"],
  [html, "fail-closed deployment behaviour", "index SecureVote fail-closed validation"],
  [html, "What I’m looking for", "index entry-level role calibration"],
  [html, `<link rel="stylesheet" href="assets/casebook.css?v=${casebookCssVersion}">`, "index versioned editorial theme"],
  [html, `<script src="assets/site.js?v=${siteJsVersion}" defer></script>`, "index versioned script"],
  [html, currentResumeFilename, "index content-addressed resume"],
  [publicHtml, "IT Support &amp; Cyber Security", "public index current target roles"],
  [publicHtml, "Student visa (subclass 500)", "public index visa category"],
  [resumeSource, "Houseperson, Shadow Play by Peppers | March 2026 - Present", "resume current employer, role, and dates"],
  [resumeSource, "Program completed 30 November 2026", "resume RMIT formal completion date"],
  [resumeSource, "work is subject to current visa conditions", "resume availability distinct from work rights"],
  [resumeSource, "regression coverage for async analyser orchestration", "resume phishing validation wording"],
  [resumeSource, "regression coverage for access control, concurrent voting", "resume SecureVote validation wording"],
  [securityHtml, "Email a security report", "security report action"],
  [securityHtml, "Artifact integrity and signing", "security artifact section"],
  [securityHtml, "artifact-manifest.json", "security artifact manifest link"],
  [securityHtml, currentResumeFilename, "security content-addressed resume"],
  [securityHtml, resumeArtifact ? resumeArtifact.sha256 : "", "security page resume sha256 matches manifest"],
  [securityMd, currentResumeFilename, "SECURITY.md content-addressed resume"],
  [securityMd, resumeArtifact ? resumeArtifact.sha256 : "", "SECURITY.md resume sha256 matches manifest"],
  [securityHtml, "mailto:meidie@mdpstudio.com.au", "security contact mailto"],
  [securityHtml, "The portfolio resume PDF is unsigned", "resume unsigned disclosure"],
  [securityHtml, "Current public Windows builds are unsigned beta artifacts", "RMM unsigned disclosure"],
  [securityHtml, "not operating-system code signing or cryptographic certification", "AES signing boundary"],
  [evidenceHtml, '<h1 id="page-title">Project checks</h1>', "project checks heading"],
  [evidenceHtml, "reports/evidence-freshness.md", "evidence Markdown report link"],
  [evidenceHtml, "evidence-registry.json", "evidence registry link"],
];
const missingSnippets = requiredSnippets
  .filter(([content, snippet]) => !snippet || !content.includes(snippet))
  .map(([, , label]) => label);
const staleSnippets = [
  "Security projects recruiters can open, test, and review.",
  "Support the lab.",
  "Buy me a coffee",
  "Co-founder and technical lead",
  "a pre-revenue web and AI venture",
  "ApplyPilot is a local prototype",
  "Discuss a project",
  "Visit MDP Studio",
  'href="https://mdpstudio.com.au/"',
  'href="https://mdpstudio.com.au/projects/meidie-security-portfolio/"',
  "Seeking roles starting 1 December 2026 or later",
  "Student visa subclass 500, valid until 15 March 2027",
  "Any future visa pathway remains future intent",
  "1,384 tests",
  "243-test collection",
  "239 pass locally",
  "named technical mentor",
  "Housekeeping attendant, Shadow Play by Peppers",
  "Mar 2026 - present",
  "Meidie_Fei_Cyber_Security_Resume.pdf?v=",
  "Available for graduate roles from December 2026",
  "15-25 hours per week",
  "99%+",
  "80-120 orders",
  "completing the final semester",
  "Housekeeping Attendant, Shadow Play by Peppers",
  "Course requirements completed October 2026",
  "course requirements completed October 2026",
  "All-day availability from November",
  "vw-cavi-car-brain-prototype",
  "cavi-dgx-",
  "MDP-Studio/ChatBot",
  "65 Coventry",
]
  .filter((snippet) => html.includes(snippet))
  .map((snippet) => `stale homepage copy remains: ${snippet}`);

staleSnippets.push(
  ...[
    "Hospitality Houseperson - Southbank, Melbourne | Current",
    "Shadow Play by Peppers - Housekeeping Attendant, Southbank | March 2026 - Present",
    "1,384 tests",
    "243-test collection",
    "239 passing locally",
    "99%+",
    "80-120 orders",
    "1 December 2026",
    "Thursday to Sunday",
    "completing the final semester",
    "Housekeeping Attendant, Shadow Play by Peppers",
    "Course requirements completed October 2026",
    "All-day availability from November",
    "65 Coventry",
  ]
    .filter((snippet) => resumeSource.includes(snippet))
    .map((snippet) => `stale resume copy remains: ${snippet}`),
);

const manifestErrors = [];
if (!resumeArtifact) {
  manifestErrors.push("artifact manifest missing resume-pdf");
} else if (!resumeArtifact.path || !fs.existsSync(resumeArtifact.path)) {
  manifestErrors.push("artifact manifest resume-pdf path is missing");
} else {
  const resumeHash = crypto
    .createHash("sha256")
    .update(fs.readFileSync(resumeArtifact.path))
    .digest("hex")
    .toUpperCase();
  if (resumeArtifact.sha256 !== resumeHash) {
    manifestErrors.push("artifact manifest resume-pdf sha256 mismatch");
  }
  const expectedResumeSuffix = `-${resumeArtifact.sha256.slice(0, 12).toLowerCase()}.pdf`;
  if (!resumeArtifact.path.endsWith(expectedResumeSuffix)) {
    manifestErrors.push("artifact manifest resume-pdf path is not content-addressed");
  }
  if (resumeArtifact.url !== `${artifactManifest.site}/${resumeArtifact.path}`) {
    manifestErrors.push("artifact manifest resume-pdf URL does not match its path");
  }
}
if (artifactManifest.schemaVersion !== "meidie-security-portfolio.artifact-manifest.v1") {
  manifestErrors.push("artifact manifest schemaVersion mismatch");
}
const allowedSigningStates = new Set([
  "signed",
  "attested-not-code-signed",
  "unsigned-disclosed",
  "checksum-only-unsigned",
  "not-applicable",
]);
for (const artifact of artifactManifest.artifacts || []) {
  if (!allowedSigningStates.has(artifact.signingStatus)) {
    manifestErrors.push(`artifact ${artifact.id} missing explicit signingStatus`);
  }
  if (
    ["attested-not-code-signed", "unsigned-disclosed", "checksum-only-unsigned"].includes(artifact.signingStatus)
    && (!artifact.disclosure || !artifact.disclosureUrl || !publicCopy.includes(artifact.disclosure))
  ) {
    manifestErrors.push(`artifact ${artifact.id} missing public trust disclosure`);
  }
}

if (evidenceRegistry.schemaVersion !== "meidie-security-portfolio.evidence-registry.v1") {
  manifestErrors.push("evidence registry schemaVersion mismatch");
}
const registryIds = new Set();
for (const project of evidenceRegistry.projects || []) {
  if (!project.id || registryIds.has(project.id)) {
    manifestErrors.push(`evidence registry duplicate or missing project id: ${project.id || "unknown"}`);
  }
  registryIds.add(project.id);
  if (!project.repository || !project.defaultBranch || !Array.isArray(project.surfaces) || project.surfaces.length === 0) {
    manifestErrors.push(`evidence registry incomplete project: ${project.id || "unknown"}`);
  }
  if (
    project.artifactTrust
    && ["attested-not-code-signed", "unsigned-disclosed", "checksum-only-unsigned"].includes(project.artifactTrust.status)
    && (!project.artifactTrust.disclosureText || !publicCopy.includes(project.artifactTrust.disclosureText))
  ) {
    manifestErrors.push(`evidence registry trust disclosure missing from public copy: ${project.id}`);
  }
}
if (evidenceReport.schemaVersion !== "meidie-security-portfolio.evidence-report.v1") {
  manifestErrors.push("evidence report schemaVersion mismatch");
}

const syncedFiles = [
  "index.html",
  "security.html",
  "evidence.html",
  "SECURITY.md",
  "artifact-manifest.json",
  "evidence-registry.json",
  "reports/evidence-freshness.md",
  "reports/evidence-freshness.json",
  "robots.txt",
  "sitemap.xml",
  "_redirects",
  ".well-known/security.txt",
];
const syncErrors = syncedFiles
  .filter((source) => {
    const deployed = `public/${source}`;
    return !fs.existsSync(deployed) || fs.readFileSync(source).compare(fs.readFileSync(deployed)) !== 0;
  })
  .map((source) => `public copy is stale or missing: ${source}`);
for (const asset of deployAssets) {
  const source = `assets/${asset}`;
  const deployed = `public/assets/${asset}`;
  if (!fs.existsSync(source) || !fs.existsSync(deployed) || fs.readFileSync(source).compare(fs.readFileSync(deployed)) !== 0) {
    syncErrors.push(`public asset is stale or missing: ${asset}`);
  }
}
if (fs.existsSync("public/assets")) {
  const expectedAssets = new Set(deployAssets);
  for (const entry of fs.readdirSync("public/assets", { withFileTypes: true })) {
    if (!entry.isFile() || !expectedAssets.has(entry.name)) {
      syncErrors.push(`unexpected public asset: ${entry.name}`);
    }
  }
}

console.log(`scripts parsed: ${scripts.length}`);
console.log(`asset refs: ${refs.length}`);
console.log(`missing assets: ${missing.length}`);
console.log(`missing required files: ${missingRequired.length}`);
console.log(`missing required snippets: ${missingSnippets.length}`);
console.log(`stale snippets: ${staleSnippets.length}`);
console.log(`public sync errors: ${syncErrors.length}`);
console.log(`manifest errors: ${manifestErrors.length}`);

if (missing.length || missingRequired.length || missingSnippets.length || staleSnippets.length || syncErrors.length || manifestErrors.length) {
  console.log([...missing, ...missingRequired, ...missingSnippets, ...staleSnippets, ...syncErrors, ...manifestErrors].join("\n"));
  process.exit(1);
}
