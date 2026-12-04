const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");
const test = require("node:test");

const root = path.resolve(__dirname, "..");
const read = (file) => fs.readFileSync(path.join(root, file), "utf8");
const home = read("index.html");
const security = read("security.html");
const evidence = read("evidence.html");
const securityMd = read("SECURITY.md");
const resume = read("resume/Meidie_Fei_Cyber_Security_Resume.md");
const manifest = JSON.parse(read("artifact-manifest.json"));
const projectArticles = [...home.matchAll(/<article class="project-brief(?: [^"]*)?" id="([^"]+)"[^>]*>([\s\S]*?)<\/article>/g)];

test("homepage and resume cover the current technical role targets", () => {
  for (const content of [home, resume]) {
    for (const target of [/IT support/i, /service desk/i, /junior cyber security/i, /QA/i, /technical internship/i]) {
      assert.match(content, target);
    }
  }
  const person = JSON.parse(home.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
  assert.equal(person.name, "Meidie Fei");
  assert.match(person.description, /IT support/);
  assert.match(person.description, /junior cyber security/);
});

test("RMIT 30 November 2026 program completion, availability, visa category and notice remain accurate and distinct", () => {
  for (const content of [home, resume]) {
    assert.match(content, /Program completed 30 November 2026/i);
    assert.match(content, /Student visa \(subclass 500\)/);
    assert.match(content, /work is subject to current visa conditions/i);
    assert.match(content, /two weeks after an offer/i);
    assert.doesNotMatch(content, /conferred on 30 November|awarded.{0,30}Master|Master.{0,30}awarded/i);
    assert.doesNotMatch(content, /unrestricted work rights|permanent resident|485 visa granted/i);
    assert.doesNotMatch(content, /Course requirements completed October 2026|All-day availability from November/i);
    assert.doesNotMatch(content, /December 2026|Thursday to Sunday|15-25 hours|final semester/i);
  }
  assert.match(home, /<dt>Full-time availability<\/dt><dd>[^<]+<\/dd>/i);
  assert.match(home, /<dt>Visa<\/dt><dd>Student visa/i);
  assert.match(resume, /^Availability \| Available for full-time roles/m);
});

test("experience uses confirmed paid duties and bounded supervised project claims without unsupported metrics", () => {
  for (const content of [home, resume]) {
    assert.match(content, /Software Development Intern/);
    assert.match(content, /Cynch Security/);
    assert.match(content, /Supervised RMIT industry project/i);
    assert.match(content, /Shadow Play by Peppers/);
    assert.match(content, /Houseperson/);
    assert.match(content, /Excel annual reports and dashboards/);
    assert.doesNotMatch(content, /99%\+|80-120 orders|inventory database discrepancies|MYOB/);
    assert.doesNotMatch(content, /Housekeeping Attendant, Shadow Play by Peppers/);
    assert.doesNotMatch(content, /65 Coventry|Waralee/);
  }
});

test("each main project uses a real screenshot, public source evidence, and explicit prototype boundary", () => {
  const projects = projectArticles.map((match) => match[2]);
  assert.equal(projects.length, 4);
  const expectedScreenshots = [
    "assets/screenshot-phishanalyze.png",
    "assets/screenshot-rmm-hunter.png",
    "assets/screenshot-securevote.png",
    "assets/screenshot-cryptotoolkit.png",
  ];
  projects.forEach((project, idx) => {
    assert.match(project, idx === 3 ? /<dt>Work shown<\/dt>/ : /<dt>My contribution<\/dt>/);
    assert.match(project, /<dt>Validation<\/dt>/);
    assert.match(project, /<dt>Boundary<\/dt>/);
    assert.match(project, /https:\/\/github\.com\/MDP-Studio\//);
    assert.ok(project.includes(`src="${expectedScreenshots[idx]}"`), `missing real screenshot ${expectedScreenshots[idx]}`);
    assert.ok(fs.existsSync(path.join(root, expectedScreenshots[idx])), `screenshot missing on disk: ${expectedScreenshots[idx]}`);
  });
  assert.match(projects[0], /not paid client delivery|not a production detection guarantee/i);
  assert.match(projects[1], /unsigned historical beta/);
  assert.match(projects[2], /Started as an RMIT team project/);
  assert.match(projects[2], /not a production election service/);
  assert.match(projects[3], /not constant-time/);
});

test("the compact intro leads to PhishAnalyze with evidence links and its screenshot outside the disclosure", () => {
  assert.deepEqual(projectArticles.map(([, id]) => id), ["phishanalyze", "rmm-hunter", "securevote", "cryptotoolkit"]);
  const intro = home.match(/<section class="candidate-hero"[^>]*>([\s\S]*?)<\/section>/)[1];
  const feature = projectArticles[0][2];
  const featureDetails = feature.indexOf('<details class="project-evidence">');
  assert.match(intro, /href="#phishanalyze">View project/);
  assert.doesNotMatch(intro, /<img\b/);
  assert.match(feature.slice(0, featureDetails), /<h2 id="projects-title">PhishAnalyze \/ PayShield<\/h2>/);
  assert.match(feature.slice(0, featureDetails), /href="https:\/\/phishanalyze\.mdpstudio\.com\.au\//);
  assert.match(feature.slice(0, featureDetails), /href="https:\/\/github\.com\/MDP-Studio\/Automated-Phishing-Detection\/blob\/main\/tests\/integration\/test_full_pipeline\.py"/);
  assert.match(feature.slice(feature.indexOf("</details>")), /src="assets\/screenshot-phishanalyze\.png"/);
});

test("the other project snapshots and links are available on demand, without adding length by default", () => {
  for (const [, id, project] of projectArticles.slice(1)) {
    const disclosure = project.match(/<details class="project-evidence">([\s\S]*?)<\/details>/);
    assert.ok(disclosure, `${id} needs a closed-by-default disclosure`);
    assert.match(project.slice(0, disclosure.index), /<h4>[^<]+<\/h4>\s*<p>[^<]+<\/p>/);
    assert.match(disclosure[1], /https:\/\/github\.com\/MDP-Studio\//);
    assert.match(disclosure[1], /<img src="assets\/screenshot-[^"]+"/);
    assert.doesNotMatch(project.replace(disclosure[0], ""), /<img\b/);
  }
});

test("CAVI is framed as a simulated team prototype with private repo and material excluded", () => {
  assert.match(home, /CAVI In-Cabin AI Demo/);
  assert.match(home, /Team prototype/i);
  assert.match(home, /simulated signals only/i);
  assert.match(home, /No real vehicle control/i);
  assert.doesNotMatch(home, /vw-cavi-car-brain-prototype|cavi-dgx-|Volkswagen/i);
  assert.doesNotMatch(home, /MDP-Studio\/ChatBot/i);
});

test("every current resume link and security policy SHA-256 matches the same content-addressed PDF", () => {
  const artifact = manifest.artifacts.find((entry) => entry.id === "resume-pdf");
  assert.ok(artifact);
  const digest = crypto.createHash("sha256").update(fs.readFileSync(path.join(root, artifact.path))).digest("hex");
  assert.equal(artifact.sha256, digest.toUpperCase());
  assert.ok(artifact.path.endsWith(`-${digest.slice(0, 12)}.pdf`));
  assert.equal(artifact.url, `${manifest.site}/${artifact.path}`);
  assert.equal(
    fs.readFileSync(path.join(root, artifact.path)).compare(fs.readFileSync(path.join(root, "assets/Meidie_Fei_Cyber_Security_Resume.pdf"))),
    0,
  );
  const links = [...`${home}\n${security}\n${evidence}`.matchAll(/href="(assets\/Meidie_Fei_[^"]+\.pdf)"/g)]
    .map((match) => match[1]);
  assert.equal(links.length, 6);
  for (const link of links) assert.equal(link, artifact.path);
  for (const page of [home, security, evidence]) {
    const header = page.match(/<header class="site-header">([\s\S]*?)<\/header>/)[1];
    assert.ok(header.includes(`href="${artifact.path}" download="Meidie_Fei_Cyber_Security_Resume.pdf"`), "header must download the current PDF in one click");
  }
  assert.ok(security.includes(`data-resume-sha>${artifact.sha256}<`), "security.html SHA-256 out of sync");
  assert.ok(securityMd.includes(artifact.sha256), "SECURITY.md SHA-256 out of sync");
  assert.ok(securityMd.includes(artifact.url), "SECURITY.md resume URL out of sync");
});

test("historical published hash-named resume is not overwritten", () => {
  const digest = crypto.createHash("sha256")
    .update(fs.readFileSync(path.join(root, "assets/Meidie_Fei_Cyber_Security_Resume-db71f281ed7b.pdf")))
    .digest("hex");
  assert.equal(digest, "db71f281ed7baeb99cfac66b115b1f2b31c630663e95d29d228d2889a09b68bd");
});

test("all local page and fragment links resolve, including policy back-links", () => {
  for (const file of ["index.html", "security.html", "evidence.html"]) {
    const html = read(file);
    for (const [, href] of html.matchAll(/href="([^"]+)"/g)) {
      if (!href.startsWith("#") && !/^[^:]+\.html(?:#|$)/.test(href)) continue;
      const [page, fragment] = href.split("#");
      const target = read(page || file);
      if (fragment) {
        const ids = new Set([...target.matchAll(/id="([^"]+)"/g)].map((match) => match[1]));
        assert.ok(ids.has(fragment), `${file}: broken target ${href}`);
      }
    }
  }
});

test("supporting pages put visitor actions first and keep technical references behind disclosures", () => {
  assert.match(security, /<h1 id="page-title">Report a security issue<\/h1>[\s\S]*?href="mailto:[^"]+">Email a security report<\/a>/);
  assert.match(security, /<details[^>]*id="integrity">[\s\S]*?artifact-manifest\.json/);
  assert.match(evidence, /<h1 id="page-title">Project checks<\/h1>[\s\S]*?href="reports\/evidence-freshness\.md" download>Download the dated report/);
  assert.match(evidence, /<details[^>]*id="checks">[\s\S]*?evidence-registry\.json/);
  assert.match(evidence, /not a security certification/);
  assert.doesNotMatch(evidence, /Latest Markdown report|expires on 31 August 2026/);
});

test("project-first reading order matches the visible navigation", () => {
  const sections = [...home.matchAll(/<section[^>]+id="([^"]+)"/g)].map((match) => match[1]);
  assert.deepEqual(sections, ["profile", "projects", "experience", "fit", "contact"]);
  const navigation = home.match(/<nav class="primary-nav"[^>]*>([\s\S]*?)<\/nav>/)[1];
  const destinations = [...navigation.matchAll(/href="#([^"]+)"/g)].map((match) => match[1]);
  assert.deepEqual(destinations, ["projects", "experience", "fit", "contact"]);
});

test("the headers are name-only and the location preference is city-neutral", () => {
  for (const content of [home, security, read("evidence.html")]) {
    assert.match(content, /<a class="wordmark"[^>]*>Meidie Fei<\/a>/);
    assert.doesNotMatch(content, /wordmark-mark/);
  }
  const roleFit = home.match(/<article class="fit-panel"[^>]*>([\s\S]*?)<\/article>/)[1];
  assert.match(roleFit, /open to relocation after a signed offer\./);
  assert.doesNotMatch(roleFit, /\bPerth\b/i);
});

test("each main project uses a native keyboard-operable evidence disclosure", () => {
  const disclosures = [...home.matchAll(/<details class="project-evidence">([\s\S]*?)<\/details>/g)];
  assert.equal(disclosures.length, 4);
  for (const [idx, [, content]] of disclosures.entries()) {
    assert.match(content, /<summary>Contribution, tests &amp; limits/);
    for (const field of [idx === 3 ? "Work shown" : "My contribution", "Validation", "Boundary"]) {
      assert.ok(content.includes(`<dt>${field}</dt>`));
    }
  }
});

test("all three pages use current content-versioned theme and script URLs without em dashes", () => {
  const cssVersion = crypto.createHash("sha256")
    .update(fs.readFileSync(path.join(root, "assets/casebook.css")))
    .digest("hex").slice(0, 12);
  const jsVersion = crypto.createHash("sha256")
    .update(fs.readFileSync(path.join(root, "assets/site.js")))
    .digest("hex").slice(0, 12);
  for (const file of ["index.html", "security.html", "evidence.html"]) {
    const content = read(file);
    assert.ok(content.includes(`href="assets/casebook.css?v=${cssVersion}"`), `${file}: stale theme URL`);
    assert.ok(content.includes(`src="assets/site.js?v=${jsVersion}"`), `${file}: stale script URL`);
    assert.doesNotMatch(content, /\u2014|&mdash;/, `${file}: contains em dash`);
  }
  assert.doesNotMatch(resume, /\u2014/, "resume source contains em dash");
});

test("the public bundle contains the approved résumé, its alias and the previous published PDF, not drafts", () => {
  const current = path.basename(manifest.artifacts.find((entry) => entry.id === "resume-pdf").path);
  const pdfs = fs.readdirSync(path.join(root, "public", "assets")).filter((name) => name.endsWith(".pdf"));
  assert.deepEqual(pdfs.sort(), [current, "Meidie_Fei_Cyber_Security_Resume.pdf", "Meidie_Fei_Cyber_Security_Resume-db71f281ed7b.pdf"].sort());
});
