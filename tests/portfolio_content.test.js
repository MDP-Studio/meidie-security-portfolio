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

test("the homepage and share preview focus on security engineering without narrowing the resume", () => {
  const title = "Meidie Fei | Security Engineering Portfolio";
  const intro = home.match(/<p class="candidate-summary">([^<]+)<\/p>/)[1];
  const shareTitle = home.match(/property="og:title" content="([^"]+)"/)[1];
  const shareDescription = home.match(/property="og:description" content="([^"]+)"/)[1];
  const shareImage = home.match(/property="og:image" content="([^"]+)"/)[1];
  const shareAsset = "assets/linkedin-featured-portfolio.png";
  const shareVersion = crypto.createHash("sha256").update(fs.readFileSync(path.join(root, shareAsset))).digest("hex").slice(0, 12);
  assert.ok(home.includes(`<title>${title}</title>`));
  assert.equal(shareTitle, title);
  assert.ok(home.includes(`<meta name="twitter:title" content="${shareTitle}">`));
  assert.ok(home.includes(`<meta name="twitter:description" content="${shareDescription}">`));
  assert.equal(shareImage, `https://meidie.mdpstudio.com.au/${shareAsset}?v=${shareVersion}`);
  assert.ok(home.includes(`<meta name="twitter:image" content="${shareImage}">`));
  assert.match(intro, /Python.*phishing detection.*Windows triage/i);
  assert.match(intro, /junior security engineering role.*Melbourne.*remote.*Australia/i);
  assert.match(shareDescription, /PayShield.*PhishAnalyze.*Python.*resume/i);
  assert.match(home, /security automation and application security/);
  assert.doesNotMatch(`${intro} ${shareTitle} ${shareDescription}`, /IT support|service desk|\bQA\b|technical internship|prototype/i);
  for (const target of [/IT support/i, /service desk/i, /junior cyber security/i, /QA/i, /technical internship/i]) {
    assert.match(resume, target);
  }
  const person = JSON.parse(home.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
  assert.equal(person.name, "Meidie Fei");
  assert.match(person.description, /security engineering.*phishing detection.*Python/);
  assert.doesNotMatch(person.description, /IT support|service desk|\bQA\b/i);
});

test("education and availability stay accurate without publishing visa details on the homepage", () => {
  for (const content of [home, resume]) {
    assert.match(content, /Program completed 30 November 2026/i);
    assert.match(content, /two weeks after an offer/i);
    assert.doesNotMatch(content, /conferred on 30 November|awarded.{0,30}Master|Master.{0,30}awarded/i);
    assert.doesNotMatch(content, /unrestricted work rights|permanent resident|485 visa granted/i);
    assert.doesNotMatch(content, /Course requirements completed October 2026|All-day availability from November/i);
    assert.doesNotMatch(content, /December 2026|Thursday to Sunday|15-25 hours|final semester/i);
  }
  assert.match(home, /GPA 3\.3\/4\.0/);
  assert.match(home, /GPA 3\.20\/4\.0/);
  assert.match(home, /<dt>Availability<\/dt><dd>Open to full-time roles\. Available to start two weeks after an offer\./i);
  assert.doesNotMatch(home, /student visa|subclass 500|visa conditions|<dt>Visa<\/dt>/i);
  assert.match(resume, /Student visa \(subclass 500\)/);
  assert.match(resume, /work is subject to current visa conditions/i);
  assert.match(resume, /^Availability \| Available for full-time roles/m);
});

test("experience uses confirmed paid duties and bounded supervised project claims without unsupported metrics", () => {
  for (const content of [home, resume]) {
    assert.match(content, /Software Development Intern/);
    assert.match(content, /Cynch Security/);
    assert.match(content, /Supervised RMIT industry project/i);
    assert.match(content, /Shadow Play by Peppers/);
    assert.match(content, /Houseperson/);
    assert.match(content, /(?:Excel annual|annual Excel) reports and dashboards/);
    assert.doesNotMatch(content, /99%\+|80-120 orders|inventory database discrepancies|MYOB/);
    assert.doesNotMatch(content, /Housekeeping Attendant, Shadow Play by Peppers/);
    assert.doesNotMatch(content, /65 Coventry|Waralee/);
  }
  const primary = home.match(/<article class="experience-primary">([\s\S]*?)<\/article>/)[1];
  const additional = home.match(/<section class="additional-work"[^>]*>([\s\S]*?)<\/section>/)[1];
  assert.match(primary, /<h3>Cynch Security<\/h3>/);
  assert.match(primary, /<time datetime="2026-07">Jul<\/time> - <time datetime="2026-10">Oct 2026<\/time>/);
  assert.match(additional, /<h4>Hotel Products Direct/);
  assert.match(additional, /<h4>Shadow Play by Peppers/);
  assert.doesNotMatch(home, /Government personnel agency, Indonesia|\bVBA\b/i);
  assert.doesNotMatch(primary, /Shadow Play by Peppers|Hotel Products Direct/);
});

test("each main project keeps public source links visible and its scope limits in the disclosure", () => {
  const projects = projectArticles.map((match) => match[2]);
  assert.equal(projects.length, 5);
  const expectedRepositories = ["Automated-Phishing-Detection", "Automated-Phishing-Detection", "rmm-hunter", "secure-voting-platform", "crypto-toolkit"];
  const expectedScreenshots = [null, "assets/screenshot-phishanalyze.png", "assets/screenshot-rmm-hunter.png", null, "assets/screenshot-cryptotoolkit.png"];
  projects.forEach((project, idx) => {
    const disclosure = project.match(/<details class="project-evidence">([\s\S]*?)<\/details>/);
    assert.ok(disclosure);
    const visible = project.replace(disclosure[0], "");
    assert.ok(visible.includes(`href="https://github.com/MDP-Studio/${expectedRepositories[idx]}"`));
    assert.doesNotMatch(visible, /<dt>Boundary<\/dt>|\bprototype\b|unsigned historical beta/i);
    for (const label of ["My contribution", "Validation", "Boundary"]) assert.ok(disclosure[1].includes(`<dt>${label}</dt>`));
    const screenshot = expectedScreenshots[idx];
    if (screenshot) {
      assert.ok(project.includes(`src="${screenshot}"`) && fs.existsSync(path.join(root, screenshot)), `missing real screenshot ${screenshot}`);
    } else {
      assert.doesNotMatch(project, /<img\b/);
    }
  });
  assert.match(projects[0], /portfolio prototype[\s\S]*cannot authorise payments and offers no production detection guarantee/i);
  assert.match(projects[2], /unsigned historical beta/);
  assert.match(projects[3], /Started as an RMIT team project/);
  assert.match(projects[3], /not a production election service/);
  assert.match(projects[4], /not constant-time/);
});

test("the hero and product viewer show the actual work even without JavaScript", () => {
  assert.deepEqual(projectArticles.map(([, id]) => id), ["payshield", "phishanalyze", "rmm-hunter", "securevote", "cryptotoolkit"]);
  const intro = home.match(/<section class="candidate-hero"[^>]*>([\s\S]*?)<\/section>/)[1];
  assert.match(intro, /href="#projects">View projects/);
  assert.match(home, /id="projects"/);
  assert.match(intro, /<svg class="machine"/);
  const pay = projectArticles[0][2];
  const scan = projectArticles[1][2];
  assert.match(home, /class="case-controls"[^>]* hidden>/);
  for (const [id, name, project] of [["payshield", "PayShield", pay], ["phishanalyze", "PhishAnalyze", scan]]) {
    assert.ok(home.includes('aria-controls="' + id + '">' + name + '</button>'));
    assert.ok(project.includes('<h3>' + name + '</h3>'));
    assert.ok(project.includes('href="#' + id + '"'));
  }
  assert.match(pay, /synthetic emails/i);
  assert.deepEqual([...pay.matchAll(/<code>([^<]+)<\/code>/g)].map(match => match[1]), ["SAFE", "VERIFY", "DO_NOT_PAY"]);
  assert.match(pay, /Routine invoice[\s\S]*Supplier portal[\s\S]*Urgent bank change/);
  assert.match(pay, /test_agent_payment_tool\.py#L448-L458"/);
  assert.doesNotMatch(pay, /skip approval|test_payment_relevance|<img/i);
  assert.ok(scan.includes('href="assets/screenshot-phishanalyze.png"'));
  assert.match(scan, /test_full_pipeline\.py/);
  for (const id of ["mdp-enquiries","dns-action","rmm-hunter","securevote","cryptotoolkit","aes-secure-vault","cyber-command-center","cavi"]) {
    assert.ok(home.includes('id="' + id + '"') && home.includes('href="#' + id + '"'), id);
  }
});

test("the public work and evidence monitor share working alternatives to disconnected demo servers", () => {
  const registry = JSON.parse(read("evidence-registry.json"));
  const urls = registry.projects.flatMap(project => project.surfaces.map(surface => surface.url));
  for (const page of [home, security, evidence, ...urls]) {
    assert.doesNotMatch(page, /https:\/\/(?:phishanalyze|payshield|rmmhunter|ctool|c3)\.mdpstudio\.com\.au/);
  }
  for (const proof of ["test_full_pipeline.py", "test_agent_payment_tool.py#L448-L458", "test_rules.py",
    "test_auth_session_security.py", "cloudflare.test.ts", "https://mdpstudio.com.au/en#contact",
    "https://mdpstudio.com.au/trust/"]) {
    const url = urls.find(entry => entry.includes(proof));
    assert.ok(url && home.includes('href="' + url + '"'), proof);
  }
  for (const product of ["phishanalyze", "payshield", "rmm-hunter", "cryptotoolkit"]) {
    assert.ok(urls.includes(registry.portfolio + "/assets/screenshot-" + product + ".png"));
  }
});

test("compact project links are visible while deeper evidence and optional screenshots stay collapsed", () => {
  for (const [, id, project] of projectArticles.slice(2)) {
    const disclosure = project.match(/<details class="project-evidence">([\s\S]*?)<\/details>/);
    assert.ok(disclosure, `${id} needs a closed-by-default disclosure`);
    const visible = project.replace(disclosure[0], "");
    assert.match(visible, /<h4>[^<]+<\/h4>\s*<p>[^<]+<\/p>/);
    assert.match(visible, /https:\/\/github\.com\/MDP-Studio\//);
    assert.doesNotMatch(visible, /<img\b/);
    if (id === "securevote") assert.doesNotMatch(disclosure[1], /<img\b/);
    else assert.match(disclosure[1], /class="project-evidence-grid"[\s\S]*?<img src="assets\/screenshot-[^"]+"/);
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
  assert.match(home, /href="security\.html">Report a security issue<\/a>/);
  assert.doesNotMatch(home, /href="(?:\.\/)?evidence\.html(?:[?#][^"]*)?"/);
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

test("fragment targets keep native focus and mark headings instead of outlining sections", () => {
  const theme = read("assets/casebook.css");
  assert.match(theme, /:is\(main, section, article\)\[tabindex="-1"\]:focus\s*\{\s*outline:\s*none;/);
  assert.match(theme, /:is\(a, summary\):focus-visible\s*\{\s*outline:\s*3px/);
  assert.match(theme, /#main:focus-visible #page-title/);
  assert.doesNotMatch(theme, /#main:focus-visible[^{}]*#hero-title/);
  assert.match(theme, /text-decoration-line:\s*underline/);
  for (const [fragment, heading] of [["projects", "projects-title"], ["experience", "experience-title"], ["fit", "fit-title"], ["contact", "contact-title"]]) {
    assert.ok(home.includes(`id="${fragment}" aria-labelledby="${heading}" tabindex="-1"`));
    assert.ok(theme.includes(`#${fragment}:focus-visible #${heading}`));
  }
  for (const page of [home, security, evidence]) {
    assert.match(page, /<a class="skip-link" href="#main">/);
    assert.match(page, /<main id="main"(?: [^>]*)? tabindex="-1">/);
  }
});

test("each main project uses a native keyboard-operable evidence disclosure", () => {
  const disclosures = [...home.matchAll(/<details class="project-evidence">([\s\S]*?)<\/details>/g)];
  assert.equal(disclosures.length, 5);
  for (const [, content] of disclosures) {
    assert.match(content, /<summary>Contribution, tests &amp; limits/);
    for (const field of ["My contribution", "Validation", "Boundary"]) {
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
