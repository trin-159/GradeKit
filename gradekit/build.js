// Builds the static site into ./dist. Run: node build.js
const fs = require("fs");
const path = require("path");
const cfg = require("./config");
const { SCHOOLS } = require("./src/schools");
const { TERMS } = require("./src/terms");
const { GUIDES } = require("./src/guides");

const OUT = path.join(__dirname, "dist");
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const pages = []; // for sitemap
// Cache-busting: each asset URL carries a hash of its contents, so browsers fetch new code after every deploy.
const crypto = require("crypto");
const ver = (f) => crypto.createHash("md5").update(fs.readFileSync(path.join(__dirname, "src", f))).digest("hex").slice(0, 8);
const asset = (f) => `/${f}?v=${ver(f)}`;
const maxLabel = (m) => (m < 5 ? (Math.round(m * 100) % 10 ? m.toFixed(2) : m.toFixed(1)) : String(m));
const fmtPts = (p, max) => (max < 5 ? (Math.round(p * 100) % 10 ? p.toFixed(2) : p.toFixed(1)) : String(p));

function adSlot() {
  if (!cfg.adsenseClient) return "";
  return `<div class="ad-slot"><ins class="adsbygoogle" style="display:block" data-ad-client="${cfg.adsenseClient}" data-ad-format="auto" data-full-width-responsive="true"></ins><script>(adsbygoogle=window.adsbygoogle||[]).push({});</script></div>`;
}

function faqJsonLd(faqs) {
  if (!faqs || !faqs.length) return "";
  const data = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a.replace(/<[^>]+>/g, "") } })),
  };
  return `<script type="application/ld+json">${JSON.stringify(data)}</script>`;
}

function faqHtml(faqs) {
  if (!faqs || !faqs.length) return "";
  return `<h2>Frequently asked questions</h2>` + faqs.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${a}</p></details>`).join("");
}

function layout({ urlPath, title, description, body, faqs, scripts = true, extraScripts = "", lang = "en", alternates = [], jsonld = "" }) {
  const canonical = cfg.siteUrl + urlPath;
  return `<!DOCTYPE html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${canonical}">
${alternates.map(([hl, u]) => `<link rel="alternate" hreflang="${hl}" href="${cfg.siteUrl + u}">`).join("\n")}
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:type" content="website">
<meta property="og:url" content="${canonical}">
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='3' fill='%235c3d24'/%3E%3Ccircle cx='16' cy='16' r='11' fill='none' stroke='%23f7ecdc' stroke-width='2'/%3E%3Ctext x='16' y='20.5' font-family='monospace' font-weight='700' font-size='12' text-anchor='middle' fill='%23f7ecdc'%3EA+%3C/text%3E%3C/svg%3E">
<meta name="theme-color" content="#5c3d24">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@500;600&family=Schibsted+Grotesk:wght@400;500;700;800&family=Source+Serif+4:opsz,wght@8..60,400;8..60,500;8..60,600&display=swap">
<link rel="stylesheet" href="${asset("style.css")}">
<script>if(/access_token=|error_description=/.test(location.hash)&&location.pathname!=="/account/")location.replace("/account/"+location.hash)</script>
${cfg.adsenseClient ? `<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${cfg.adsenseClient}" crossorigin="anonymous"></script>` : ""}
${faqJsonLd(faqs)}
${jsonld}
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
<header class="site-header"><div class="wrap">
  <a class="logo" href="/"><span class="mark" aria-hidden="true">A+</span>GradeKit</a>
  <nav class="nav" aria-label="Main">
${[["/gpa/","GPA",""],["/final-grade-calculator/","Final grade",""],["/weighted-grade-calculator/","Weighted grade","hide-sm"],["/r-score-calculator/","R-score","hide-sm"],["/schedule-to-calendar/","Schedule",""],["/account/","Account","account-link"]].map(([h,l,c]) => `    <a${c ? ` class="${c}"` : ""} href="${h}"${urlPath.startsWith(h) ? ' aria-current="page"' : ""}>${l}</a>`).join("\n")}
  </nav>
</div></header>
<main class="wrap" id="main">
${body}
</main>
<footer class="site-footer"><div class="wrap">
  <nav><a href="/">Home</a><a href="/gpa/">All universities</a><a href="/guides/">Guides</a><a href="/fr/cote-r/">Cote R (français)</a><a href="/about/">About</a><a href="/support/">Support</a><a href="/privacy/">Privacy</a></nav>
  <div>Free calculators for students. Unofficial estimates only: your registrar's numbers are the final word.</div>
  <div>© ${new Date().getFullYear()} ${esc(cfg.siteName)}</div>
</div></footer>
${scripts ? `<script src="${asset("calc.js")}"></script><script src="${asset("app.js")}"></script>` : ""}
${extraScripts}
</body>
</html>`;
}

function write(urlPath, html, priority = "0.7") {
  const dir = path.join(OUT, urlPath);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, "index.html"), html);
  pages.push({ urlPath, priority });
}

function otherSchoolsLinks(except) {
  return `<h2>Other universities</h2><div class="grid">` +
    SCHOOLS.filter((s) => s.slug !== except).map((s) =>
      `<a class="tile" href="/gpa/${s.slug}/"><strong>${esc(s.short)} ${s.type === "percent" ? "average" : "GPA"} calculator</strong><span>${s.type === "percent" ? "Percentage average" : maxLabel(s.max) + "-point scale"}</span></a>`).join("") +
    `</div>`;
}

// ---------- School pages ----------
for (const s of SCHOOLS) {
  const isPct = s.type === "percent";
  const hasPct = s.scale[0][2] !== null;
  const kind = isPct ? "Average" : "GPA";
  const title = isPct
    ? `${s.short} Average Calculator: Cumulative Grade Average (${new Date().getFullYear()})`
    : `${s.short} GPA Calculator${s.aka ? ` (${s.aka})` : ""}: ${s.gpaName} on the ${maxLabel(s.max)} Scale`;
  const description = isPct
    ? `Free ${s.name} average calculator. Enter your course percentages and ${s.creditLabel.toLowerCase()} to get your term and cumulative average, with ${s.short}'s letter grade equivalents.`
    : `Free ${s.name}${s.aka ? ` (${s.aka})` : ""} GPA calculator using the official ${maxLabel(s.max)}-point grade scale. Enter letter grades${hasPct ? " or percentages" : ""} to get your term GPA and ${s.gpaName}.`;

  const scaleRows = s.scale.map(([l, p, mn, mx]) =>
    `<tr><td><strong>${l}</strong></td>${isPct ? "" : `<td>${fmtPts(p, s.max)}</td>`}${hasPct ? `<td>${mn}–${mx}%</td>` : ""}${s.to4 ? `<td>${s.to4[p].toFixed(1)}</td>` : ""}</tr>`).join("");
  const scaleHead = `<tr><th>Letter</th>${isPct ? "" : "<th>Grade points</th>"}${hasPct ? "<th>Percentage</th>" : ""}${s.to4 ? "<th>4.0 scale</th>" : ""}</tr>`;

  const ex = isPct
    ? `<p>Say you took two ${s.defaultCredits}-${s.creditLabel.toLowerCase().replace(/s$/, "")} courses and got 82% and 74%, plus one ${s.defaultCredits * 2}-${s.creditLabel.toLowerCase().replace(/s$/, "")} course where you got 90%. Your average is (82×${s.defaultCredits} + 74×${s.defaultCredits} + 90×${s.defaultCredits * 2}) ÷ ${s.defaultCredits * 4} = <strong>${((82 * s.defaultCredits + 74 * s.defaultCredits + 90 * s.defaultCredits * 2) / (s.defaultCredits * 4)).toFixed(1)}%</strong>.</p>`
    : (() => {
        const a = s.scale[1], b = s.scale[3], c = s.scale[0];
        const cr = s.defaultCredits;
        const v = (a[1] * cr + b[1] * cr + c[1] * cr) / (3 * cr);
        const shown = s.truncate ? (Math.floor(v * 100) / 100).toFixed(2) : v.toFixed(2);
        return `<p>Say you took three ${cr}-${s.creditLabel.toLowerCase().replace(/s$/, "")} courses and got ${a[0]} (${a[1]}), ${b[0]} (${b[1]}) and ${c[0]} (${c[1]}). Multiply each grade point by its ${s.creditLabel.toLowerCase().replace(/s$/, "")} weight, add them up and divide by total ${s.creditLabel.toLowerCase()}: (${a[1]}×${cr} + ${b[1]}×${cr} + ${c[1]}×${cr}) ÷ ${3 * cr} = <strong>${shown}</strong>${s.truncate ? " (truncated, as McGill does)" : ""}.</p>`;
      })();

  const faqs = [
    [`How is ${kind === "GPA" ? s.gpaName : "the average"} calculated at ${s.short}?`,
      isPct ? `${s.short} uses a ${s.creditLabel.toLowerCase().replace(/s$/, "")}-weighted percentage average: multiply each course percentage by its ${s.creditLabel.toLowerCase()}, add them up, and divide by your total ${s.creditLabel.toLowerCase()}.`
        : `Each letter grade has a grade point value on ${s.short}'s ${maxLabel(s.max)}-point scale. Multiply each course's grade points by its ${s.creditLabel.toLowerCase()}, add them up, and divide by your total ${s.creditLabel.toLowerCase()}.`],
    [`What is the highest possible ${kind === "GPA" ? "GPA" : "average"} at ${s.short}?`,
      isPct ? `100%. In practice, ${s.scale[0][2]}% or higher is ${/^[A-F][+-]?$/.test(s.scale[0][0]) ? "an " + s.scale[0][0] : "rated " + s.scale[0][0].toLowerCase()}.` : `${maxLabel(s.max)}. At ${s.short}, the top grade (${s.scale[0][0]}) is worth ${s.scale[0][1]} grade points.`],
    [`Can I calculate my cumulative ${kind === "GPA" ? s.gpaName : "average"} with this?`,
      `Yes. Enter your current ${kind === "GPA" ? s.gpaName : "average"} and the ${s.creditLabel.toLowerCase()} it's based on under "So far", then add this term's courses. The calculator combines them for you.`],
    ["Is this calculator official?",
      `No. It uses ${s.short}'s published grading scale, but your official numbers are the ones on your transcript. Some faculties use their own rules.`],
  ];

  const body = `
<div class="crumbs"><a href="/">Home</a> › <a href="/gpa/">GPA calculators</a> › ${esc(s.short)}</div>
<h1>${esc(s.short)} ${kind} Calculator</h1>
<p class="lede">Work out your term and cumulative ${kind === "GPA" ? s.gpaName : "average"} using ${esc(s.name)}'s ${isPct ? "percentage-based grading" : `official ${maxLabel(s.max)}-point scale`}. Your entries are saved in this browser only.</p>

<div class="calc">
  <div class="card">
    <table class="inputs gpa-table">
      <thead><tr><th>Course</th><th>${s.creditLabel}</th><th>${isPct ? "Grade (%)" : "Grade"}</th><th></th></tr></thead>
      <tbody id="gpa-rows"></tbody>
    </table>
    <div class="btn-row">
      <button type="button" class="btn primary" id="add-course">+ Add course</button>
      <button type="button" class="btn" id="reset">Reset</button>
    </div>
    <div class="prior">
      <div class="field"><label for="prior-gpa">${isPct ? "Average" : s.gpaName} so far</label><input id="prior-gpa" type="number" step="any" inputmode="decimal" placeholder="optional"></div>
      <div class="field"><label for="prior-credits">${s.creditLabel} completed</label><input id="prior-credits" type="number" step="any" inputmode="decimal" placeholder="optional"></div>
    </div>
  </div>
  <aside class="result" aria-live="polite">
    <div class="label">${isPct ? "Cumulative average" : "Cumulative " + s.gpaName}</div>
    <div class="big" id="res-cum">–</div>
    <div class="row"><span>This term</span><strong id="res-term">–</strong></div>
    <div class="row"><span>Total ${s.creditLabel.toLowerCase()}</span><strong id="res-credits">0</strong></div>
    <div class="note" id="res-extra"></div>
  </aside>
</div>
<script type="application/json" id="school-data">${JSON.stringify({ slug: s.slug, short: s.short, type: s.type, scale: s.scale, creditLabel: s.creditLabel, defaultCredits: s.defaultCredits, truncate: !!s.truncate, to4: s.to4 || null })}</script>

${adSlot()}

<div class="prose">
<h2>${esc(s.short)} grading scale</h2>
<table class="scale"><thead>${scaleHead}</thead><tbody>${scaleRows}</tbody></table>
<p class="source">Source: <a href="${s.source}" rel="nofollow noopener" target="_blank">${esc(s.name)} official grading policy</a>. Last checked ${esc(cfg.scalesCheckedOn)}.</p>

<h2>Things to know about ${esc(s.short)} grades</h2>
<ul>${s.notes.map((n) => `<li>${esc(n)}</li>`).join("")}</ul>

<h2>Worked example</h2>
${ex}

<p>Want to know what you need on your final? Try the <a href="/final-grade-calculator/">final grade calculator</a>, or add up your coursework with the <a href="/weighted-grade-calculator/">weighted grade calculator</a>.</p>

${faqHtml(faqs)}
</div>
${adSlot()}
${otherSchoolsLinks(s.slug)}`;

  write(`/gpa/${s.slug}/`, layout({ urlPath: `/gpa/${s.slug}/`, title, description, body, faqs }), "0.9");
}

// ---------- GPA index ----------
const schoolTiles = SCHOOLS.map((s) =>
  `<a class="tile school-card" data-search="${esc((s.name + " " + s.short + " " + s.province).toLowerCase())}" href="/gpa/${s.slug}/"><strong>${esc(s.name)}</strong><span>${esc(s.province)}</span><br><span class="tag">${s.type === "percent" ? "% average" : maxLabel(s.max) + "-pt " + s.gpaName}</span></a>`).join("");

write("/gpa/", layout({
  urlPath: "/gpa/",
  title: "University GPA Calculators for Canadian Schools",
  description: "GPA and average calculators built on each Canadian university's official grading scale: McGill, U of T, McMaster, UBC, Waterloo, Queen's and more.",
  body: `<h1>GPA calculators by university</h1>
<p class="lede">Canadian universities don't share one GPA scale. McGill uses 4.0, Queen's 4.3, McMaster 12, uOttawa 10 and York 9. Pick your school to use its official scale.</p>
<input class="search" id="school-search" type="search" placeholder="Search your university…" aria-label="Search universities">
<div class="grid">${schoolTiles}</div>
<p class="source" style="margin-top:20px">Don't see your school? Email <a href="mailto:${cfg.contactEmail}">${cfg.contactEmail}</a> and we'll add it.</p>`,
}), "0.9");

// ---------- Final grade calculator ----------
{
  const faqs = [
    ["How do I calculate what I need on my final exam?", "Required final score = (target grade − current grade × (1 − final weight)) ÷ final weight. For example, with 78% going in, a final worth 40% and a target of 80%, you need (80 − 78 × 0.6) ÷ 0.4 = 83%."],
    ["What should I enter as my current grade?", "Your grade on everything except the final, as a percentage. If your course site shows a running grade that already accounts for weights, use that."],
    ["What if I need more than 100%?", "Then the target can't be reached on the final alone. Check whether your course has bonus marks, a curve, or a rule that lets the final replace a midterm."],
  ];
  write("/final-grade-calculator/", layout({
    urlPath: "/final-grade-calculator/",
    title: "Final Grade Calculator: What Do I Need on My Final Exam?",
    description: "Find out exactly what you need on your final exam to get the course grade you want. Enter your current grade, the final's weight and your target.",
    faqs,
    body: `<h1>Final grade calculator</h1>
<p class="lede">Find out what you need on the final to finish the course with the grade you want.</p>
<div class="calc">
  <form class="card" id="final-form" onsubmit="return false">
    <div class="field"><label for="f-current">Current grade (%)</label><input id="f-current" type="number" step="any" inputmode="decimal" placeholder="e.g. 78"><span class="hint">Your grade on everything except the final.</span></div>
    <div class="field"><label for="f-weight">Final exam weight (%)</label><input id="f-weight" type="number" step="any" inputmode="decimal" placeholder="e.g. 40"></div>
    <div class="field"><label for="f-target">Grade you want (%)</label><input id="f-target" type="number" step="any" inputmode="decimal" placeholder="e.g. 80"></div>
    <table class="scale" id="f-table" style="margin-top:8px"></table>
  </form>
  <aside class="result" aria-live="polite">
    <div class="label">You need on the final</div>
    <div class="big" id="f-result">–</div>
    <div class="note" id="f-note"></div>
  </aside>
</div>
${adSlot()}
<div class="prose">
<h2>How it works</h2>
<p>Your final grade is a weighted mix of your current grade and your final exam score. If the final is worth <em>w</em>%, then:</p>
<p><code>final grade = current × (1 − w) + exam × w</code></p>
<p>Rearranging gives the score you need on the exam: <code>exam = (target − current × (1 − w)) ÷ w</code>.</p>
<p>Not sure what your current grade is? Use the <a href="/weighted-grade-calculator/">weighted grade calculator</a> first.</p>
${faqHtml(faqs)}
</div>`,
  }), "0.9");
}

// ---------- Weighted grade calculator ----------
{
  const faqs = [
    ["How do I calculate a weighted grade?", "Multiply each score by its weight, add those up, then divide by the total weight. For example, 85% on assignments worth 30% and 72% on a midterm worth 30% gives (85×30 + 72×30) ÷ 60 = 78.5%."],
    ["My weights don't add up to 100%. Is that OK?", "Yes, while the course is still in progress. The calculator shows your grade on the work done so far, and how much weight is left."],
  ];
  write("/weighted-grade-calculator/", layout({
    urlPath: "/weighted-grade-calculator/",
    title: "Weighted Grade Calculator: Find Your Current Course Grade",
    description: "Calculate your current grade in a course from assignment, quiz and exam scores and their weights. See what you need on the rest of the course to hit your target.",
    faqs,
    body: `<h1>Weighted grade calculator</h1>
<p class="lede">Enter each assessment's score and weight from your syllabus to see where you stand.</p>
<div class="calc">
  <div class="card">
    <table class="inputs"><thead><tr><th>Assessment</th><th>Score %</th><th>Weight %</th><th></th></tr></thead><tbody id="w-rows"></tbody></table>
    <div class="btn-row"><button type="button" class="btn primary" id="w-add">+ Add row</button></div>
    <div class="prior"><div class="field"><label for="w-target">Target course grade (%)</label><input id="w-target" type="number" step="any" inputmode="decimal" placeholder="optional"></div></div>
  </div>
  <aside class="result" aria-live="polite">
    <div class="label">Current grade</div>
    <div class="big" id="w-result">–</div>
    <div class="row"><span>Weight counted</span><strong id="w-used">0%</strong></div>
    <div class="note" id="w-note"></div>
  </aside>
</div>
${adSlot()}
<div class="prose">${faqHtml(faqs)}</div>`,
  }), "0.8");
}

// ---------- R-score ----------
{
  const faqs = [
    ["What is the R-score (cote R)?", "The R-score (cote de rendement au collégial) is how Quebec universities rank CEGEP applicants. It adjusts your grade for how you did compared with your class and for the strength of your group."],
    ["What is the R-score formula?", "R = ((Z × IDGZ) + IFGZ + 5) × 5, where Z = (your grade − class average) ÷ class standard deviation. IDGZ measures how spread out your group's high-school results were, and IFGZ measures how strong your group was."],
    ["Where do I find IDGZ and IFGZ?", "Your college gets these values and usually doesn't publish them for each course. If you don't know them, leave IDGZ at 1 and IFGZ at 0 for an average-strength group. Your official R-score on Omnivox will be more accurate."],
    ["What is a good R-score?", "The average is about 25, and most R-scores fall between 15 and 35. Highly competitive programs like medicine typically need R-scores in the mid-30s or higher."],
  ];
  write("/r-score-calculator/", layout({
    urlPath: "/r-score-calculator/",
    alternates: [["en", "/r-score-calculator/"], ["fr", "/fr/cote-r/"]],
    title: "R-Score Calculator & Formula (Cote R) for CEGEP Students",
    description: "Estimate your Quebec CEGEP R-score (cote R) from your grade, the class average and standard deviation. Includes IDGZ and IFGZ, plus a credit-weighted overall R-score.",
    faqs,
    body: `<h1>R-score calculator (cote R)</h1>
<p class="lede">Estimate your CEGEP R-score for each course and overall. Hover over or tap a row to see its Z-score and R-score. <a href="/fr/cote-r/" hreflang="fr" lang="fr">En français</a></p>
<div class="calc">
  <div class="card r-table-wrap">
    <table class="inputs"><thead><tr><th>Course</th><th>Grade</th><th>Avg</th><th>SD</th><th>IDGZ</th><th>IFGZ</th><th>Credits</th><th></th></tr></thead><tbody id="r-rows"></tbody></table>
    <div class="btn-row"><button type="button" class="btn primary" id="r-add">+ Add course</button></div>
  </div>
  <aside class="result" aria-live="polite">
    <div class="label">Estimated overall R-score</div>
    <div class="big" id="r-result">–</div>
    <div class="note">Weighted by credits. This is an estimate. Your official R-score comes from your college and the BCI, and it also accounts for failed courses and other adjustments.</div>
  </aside>
</div>
${adSlot()}
<div class="prose">
<h2>The formula</h2>
<p><code>Z = (your grade − class average) ÷ standard deviation</code></p>
<p><code>R = ((Z × IDGZ) + IFGZ + 5) × 5</code></p>
${faqHtml(faqs)}
</div>`,
  }), "0.8");
}


// ---------- Cote R (français) ----------
{
  const faqs = [
    ["Qu'est-ce que la cote R?", "La cote R, ou cote de rendement au collégial (CRC), sert aux universités québécoises à comparer les candidats qui viennent du cégep. Elle tient compte de ta note par rapport à ton groupe, de la force du groupe et de sa dispersion."],
    ["Quelle est la formule de la cote R?", "CRC = ((Z × IDGZ) + IFGZ + 5) × 5, où Z = (ta note − moyenne du groupe) ÷ écart-type du groupe. L'IFGZ est l'indicateur de la force du groupe et l'IDGZ, l'indicateur de la dispersion du groupe."],
    ["Où trouver l'IDGZ et l'IFGZ?", "Ton cégep reçoit ces valeurs, mais elles ne sont habituellement pas publiées pour chaque cours. Si tu ne les connais pas, laisse l'IDGZ à 1 et l'IFGZ à 0, ce qui correspond à un groupe de force moyenne. Ta cote R officielle, dans Omnivox, sera plus précise."],
    ["Les échecs comptent-ils?", "Oui. Les cours échoués sont aussi transformés en cote R et entrent dans ta moyenne, avec des règles de pondération particulières. Ce calculateur ne les applique pas."],
  ];
  write("/fr/cote-r/", layout({
    urlPath: "/fr/cote-r/",
    lang: "fr",
    alternates: [["en", "/r-score-calculator/"], ["fr", "/fr/cote-r/"]],
    title: "Calculateur de cote R (CRC) pour les cégépiens",
    description: "Calcule ta cote R (cote de rendement au collégial) à partir de ta note, de la moyenne et de l'écart-type du groupe, avec l'IDGZ et l'IFGZ. Cote R globale pondérée par les unités. Gratuit.",
    faqs,
    body: `<h1>Calculateur de cote R</h1>
<p class="lede">Estime ta cote R pour chaque cours et ta cote R globale. Survole ou touche une ligne pour voir sa cote Z et sa cote R. <a href="/r-score-calculator/" hreflang="en" lang="en">In English</a></p>
<div class="calc">
  <div class="card r-table-wrap">
    <table class="inputs"><thead><tr><th>Cours</th><th>Note</th><th>Moy.</th><th>É.-T.</th><th>IDGZ</th><th>IFGZ</th><th>Unités</th><th></th></tr></thead><tbody id="r-rows"></tbody></table>
    <div class="btn-row"><button type="button" class="btn primary" id="r-add">+ Ajouter un cours</button></div>
  </div>
  <aside class="result" aria-live="polite">
    <div class="label">Cote R globale estimée</div>
    <div class="big" id="r-result">–</div>
    <div class="note">Pondérée par les unités. C'est une estimation : ta cote R officielle est calculée par le ministère et tient compte des échecs et d'autres ajustements.</div>
  </aside>
</div>
${adSlot()}
<div class="prose">
<h2>La formule</h2>
<p><code>Z = (ta note − moyenne du groupe) ÷ écart-type</code></p>
<p><code>CRC = ((Z × IDGZ) + IFGZ + 5) × 5</code></p>
<h2>Un exemple</h2>
<p>Tu as 85 % dans un cours où la moyenne est de 75 % et l'écart-type de 8. Ta cote Z est (85 − 75) ÷ 8 = 1,25. Dans un groupe moyen (IDGZ = 1, IFGZ = 0) : CRC = (1,25 + 0 + 5) × 5 = <strong>31,25</strong>. Dans un groupe plus fort, avec un IFGZ de 0,3, la même note donne (1,25 + 0,3 + 5) × 5 = 32,75.</p>
${faqHtml(faqs).replace("Frequently asked questions", "Questions fréquentes")}
</div>`,
  }), "0.8");
}

// ---------- Guides ----------
{
  const today = "2026-12-08";
  for (const g of GUIDES) {
    const jsonld = `<script type="application/ld+json">${JSON.stringify({ "@context": "https://schema.org", "@type": "Article", headline: g.title, description: g.description, datePublished: today, dateModified: today, author: { "@type": "Organization", name: cfg.siteName }, publisher: { "@type": "Organization", name: cfg.siteName } })}</script>`;
    write(`/guides/${g.slug}/`, layout({
      urlPath: `/guides/${g.slug}/`, title: `${g.title} | ${cfg.siteName}`, description: g.description, scripts: false, jsonld,
      body: `<div class="crumbs"><a href="/">Home</a> › <a href="/guides/">Guides</a></div>
<article class="prose guide"><h1>${esc(g.title)}</h1>
${g.body()}
${adSlot()}
<h2>More guides</h2><ul>${GUIDES.filter((x) => x !== g).map((x) => `<li><a href="/guides/${x.slug}/">${esc(x.short)}</a></li>`).join("")}</ul>
</article>`,
    }), "0.7");
  }
  write("/guides/", layout({
    urlPath: "/guides/", title: `Grade and GPA Guides for Canadian University Students | ${cfg.siteName}`,
    description: "Plain-language guides to GPA, weighted grades, final exam math, the cote R and getting your class schedule into Google Calendar.", scripts: false,
    body: `<h1>Guides</h1><p class="lede">How the numbers on your transcript are actually calculated, in plain language.</p>
<div class="grid">${GUIDES.map((g) => `<a class="tile" href="/guides/${g.slug}/"><strong>${esc(g.short)}</strong><span>${esc(g.description)}</span></a>`).join("")}</div>`,
  }), "0.6");
}

// ---------- Minerva schedule -> calendar ----------
{
  const faqs = [
    ["Which page should I screenshot?", "Your weekly timetable or your class list from your school's student portal. At McGill, use Minerva's weekly schedule grid (Student → Registration → Student Schedule by Day and Time) or the Student Detail Schedule. If you planned your term in Visual Schedule Builder, register first, then screenshot the schedule on Minerva. For a grid, include the row of day names at the top and pick a normal week. If your portal lets you select and copy the schedule as text, pasting it is the most accurate option."],
    ["Does it work for my university?", "Yes, for any Canadian school. U of T, Concordia, UBC, Waterloo and McGill have their term dates built in. For any other school, choose \"Another school\", enter your first and last day of classes and your reading week, and statutory holidays for your province are skipped for you."],
    ["Does my screenshot get uploaded anywhere?", "No. The text is read by an OCR engine that runs inside your browser. Your screenshot and schedule never leave your device."],
    ["Does it skip reading week and holidays?", "Yes. For schools with built-in dates, classes are left out on reading breaks, holidays and closures, and makeup days follow the weekday the school assigns (for example, Waterloo's April 12, 2027 follows a Friday schedule). For other schools, your reading week and your province's statutory holidays are skipped."],
    ["How do I import the file into Google Calendar?", "On a computer, open Google Calendar → Settings → Import & export → Import, choose the .ics file, and pick a calendar. We recommend creating a new calendar such as \"Winter 2027 classes\" first, so you can remove all the classes in one click if you need to."],
    ["Can I get my McGill myCourses deadlines in Google Calendar too?", "Yes. In myCourses, open Calendar → Settings, turn on Enable Calendar Feeds, then click Subscribe and copy the link. In Google Calendar, click + next to Other calendars → From URL and paste it. Copy the link instead of downloading the file, so new deadlines keep showing up."],
  ];
  const schools = [...new Set(TERMS.map((t) => t.school))];
  const schoolList = schools.slice(0, -1).join(", ") + " and " + schools[schools.length - 1];
  write("/schedule-to-calendar/", layout({
    urlPath: "/schedule-to-calendar/",
    title: "Class Schedule to Google Calendar: Minerva, ACORN, Quest & More",
    description: `Turn a screenshot of your university class schedule into Google Calendar events in seconds: McGill Minerva, U of T ACORN, Waterloo Quest, UBC, Concordia and any Canadian school. Skips reading week and holidays. Free, runs in your browser.`,
    faqs,
    extraScripts: `<script type="application/json" id="sched-config">${JSON.stringify({ googleClientId: cfg.googleClientId || "" })}</script><script src="${asset("terms.js")}"></script><script src="${asset("schedule.js")}"></script><script src="${asset("schedule-app.js")}"></script>`,
    body: `<div id="sched-app">
<h1>Class schedule → Google Calendar</h1>
<p class="lede">Paste a screenshot of your timetable and get every class of the term in your calendar, with reading week, holidays and makeup days left out. Dates are built in for ${esc(schoolList)}; for any other Canadian school, type in your term dates.</p>

<div class="card sched-step">
  <div class="field"><label for="sched-term">1. Term</label><select id="sched-term"></select></div>
  <fieldset class="sched-custom" id="sched-custom" hidden>
    <legend class="hint">Your term dates</legend>
    <div class="custom-grid">
      <div class="field"><label for="c-school">School (optional)</label><input id="c-school" placeholder="e.g. Western"></div>
      <div class="field"><label for="c-prov">Province</label><select id="c-prov">${[["ON", "Ontario"], ["QC", "Quebec"], ["BC", "British Columbia"], ["AB", "Alberta"], ["SK", "Saskatchewan"], ["MB", "Manitoba"], ["NS", "Nova Scotia"], ["NB", "New Brunswick"], ["PE", "Prince Edward Island"], ["NL", "Newfoundland and Labrador"]].map(([v, l]) => `<option value="${v}">${l}</option>`).join("")}</select></div>
      <div class="field"><label for="c-start">First day of classes</label><input id="c-start" type="date"></div>
      <div class="field"><label for="c-end">Last day of classes</label><input id="c-end" type="date"></div>
      <div class="field"><label for="c-bfrom">Reading week starts</label><input id="c-bfrom" type="date"></div>
      <div class="field"><label for="c-bto">Reading week ends</label><input id="c-bto" type="date"></div>
    </div>
  </fieldset>
  <ul class="sched-breaks" id="sched-breaks"></ul>
  <p class="source" id="sched-term-source"></p>
</div>

<div class="card sched-step">
  <label class="step-label">2. Add your schedule</label>
  <div id="sched-drop" class="drop" tabindex="0" role="button" aria-label="Upload or paste a screenshot of your class schedule">
    <strong>Paste a screenshot</strong> (Ctrl/⌘ + V) or click to upload
    <span>A weekly timetable or a class list from Minerva, ACORN, Quest, Workday or your school's portal. Include the day names.</span>
  </div>
  <input type="file" id="sched-file" accept="image/*" hidden>
  <img id="sched-preview" alt="Your schedule screenshot" hidden>
  <details class="sched-text"><summary>Or paste the schedule as text (most accurate)</summary>
    <textarea id="sched-text" rows="7" placeholder="Select your schedule in your student portal (at McGill, the Student Detail Schedule page), copy it, and paste it here."></textarea>
    <button type="button" class="btn primary" id="sched-parse">Read schedule</button>
  </details>
  <p class="sched-status" id="sched-status" aria-live="polite"></p>
</div>

<div class="card sched-step" id="sched-review" hidden>
  <label class="step-label">3. Check your classes</label>
  <p class="hint">Fix anything the reader got wrong. M T W R F S = Monday to Saturday (R is Thursday).</p>
  <div class="r-table-wrap"><table class="inputs sched-table"><thead><tr><th>Course</th><th>Type</th><th>Days</th><th>Start</th><th>End</th><th>Room</th><th></th></tr></thead><tbody id="sched-rows"></tbody></table></div>
  <div class="btn-row"><button type="button" class="btn" id="sched-add">+ Add class</button></div>
</div>

<div class="card sched-step">
  <label class="step-label">4. Add to your calendar</label>
  <p id="sched-count" class="hint"></p>
  <div class="btn-row">
    <button type="button" class="btn primary export-btn" id="sched-ics">Download calendar file (.ics)</button>
    <button type="button" class="btn export-btn" id="sched-google" hidden>Add to Google Calendar</button>
  </div>
  <div id="sched-import-help" class="hint" hidden><p><strong>Google Calendar:</strong> on a computer, go to Settings → Import &amp; export → Import, then choose the file. <strong>Apple Calendar / Outlook:</strong> open the file.</p></div>
</div>
</div>
${adSlot()}
<div class="prose">
<h2>McGill: get your myCourses deadlines in the same calendar</h2>
<ol>
<li>In myCourses, open <strong>Calendar</strong> → <strong>Settings</strong> and check <strong>Enable Calendar Feeds</strong>.</li>
<li>Click <strong>Subscribe</strong>, choose <em>All Calendars and Tasks</em>, and copy the link.</li>
<li>In Google Calendar, click <strong>+</strong> next to <em>Other calendars</em> → <strong>From URL</strong>, and paste the link.</li>
</ol>
<p>Use the link, not the download: the downloaded file is a one-time snapshot and won't pick up new deadlines. This only includes dates your instructors add to the myCourses calendar.</p>
<p class="source">Built-in term dates come from each school's official calendar (linked under the term picker). Faculties such as Medicine, Dentistry and Law often have their own schedules, so double-check yours.</p>
${faqHtml(faqs)}
</div>`,
  }), "0.9");
}

// ---------- Home ----------
write("/", layout({
  urlPath: "/",
  title: `${cfg.siteName}: The One-Stop Grade Calculator for Canadian University Students`,
  description: "The one-stop grade calculator for Canadian university students: GPA on your school's official scale, what you need on your final, R-score and more. Free.",
  body: `<h1>The one-stop grade calculator for Canadian university students.</h1>
<p class="lede">McGill's 4.0, McMaster's 12-point, York's 9-point: every school grades differently, so GradeKit uses your school's official scale. Work out your GPA, find out what you need on the final, and put your class schedule in Google Calendar. It's free, private and needs no sign-up.</p>
<div class="grid tools">
  <a class="tile" href="/final-grade-calculator/"><em class="call">FINAL</em><strong>Final grade calculator</strong><span>What do I need on my final?</span></a>
  <a class="tile" href="/weighted-grade-calculator/"><em class="call">WEIGHTED</em><strong>Weighted grade calculator</strong><span>What's my grade right now?</span></a>
  <a class="tile" href="/r-score-calculator/"><em class="call">CEGEP · COTE R</em><strong>R-score calculator</strong><span>Cote R for CEGEP students</span></a>
  <a class="tile" href="/schedule-to-calendar/"><em class="call">TIMETABLE → .ICS</em><strong>Schedule → Google Calendar</strong><span>Screenshot your class schedule</span></a>
  <a class="tile" href="/gpa/"><em class="call">GPA · ${SCHOOLS.length} SCHOOLS</em><strong>GPA by university</strong><span>${SCHOOLS.length} Canadian schools</span></a>
</div>
<p class="source" style="margin-top:14px">New to this? Start with <a href="/guides/how-to-calculate-gpa/">how GPA is calculated</a> or <a href="/guides/canadian-gpa-scales-compared/">how Canadian GPA scales compare</a>. <a href="/guides/">All guides</a></p>
<h2>GPA calculator for your university</h2>
<input class="search" id="school-search" type="search" placeholder="Search your university…" aria-label="Search universities">
<div class="grid">${schoolTiles}</div>`,
}), "1.0");

// ---------- About / Privacy / 404 ----------
write("/about/", layout({
  urlPath: "/about/", title: `About ${cfg.siteName}`, description: `About ${cfg.siteName}, free grade calculators for students.`, scripts: false,
  body: `<div class="prose"><h1>About</h1><p>${cfg.siteName} is a set of free grade calculators made by a student, for students. Each university calculator uses that school's published grading scale and links to the official source.</p><p>Found a mistake or want your school added? Email <a href="mailto:${cfg.contactEmail}">${cfg.contactEmail}</a>.</p><p>These calculators give unofficial estimates. Your registrar's records are always the final word.</p></div>`,
}), "0.3");

write("/privacy/", layout({
  urlPath: "/privacy/", title: `Privacy Policy | ${cfg.siteName}`, description: `Privacy policy for ${cfg.siteName}.`, scripts: false,
  body: `<div class="prose"><h1>Privacy policy</h1>
<p>All calculations happen in your browser. The grades you enter are saved in your browser's local storage, so the calculator remembers them next time. Without an account, they're never sent to our servers.</p>
<h2>Accounts</h2>
<p>An account is optional. If you create one, we store your email address and, only when you press "Save to my account", the grades you entered in the calculators, so you can load them on another device. Accounts are run on Supabase, which stores this data for us. You can delete your account and its data at any time by emailing <a href="mailto:${cfg.contactEmail}">${cfg.contactEmail}</a>. Your schedule screenshots are never stored, with or without an account.</p>
<h2>Schedule to calendar tool</h2>
<p>Screenshots and schedule text you add on the schedule page are read inside your browser and are never uploaded. If you choose "Add to Google Calendar", the site asks Google for permission to create events in your calendar. It only creates your class events and doesn't read or store your other calendar data.</p>
<h2>GradeKit Chrome extension</h2>
<p>The extension reads the grades table on myCourses grade pages you open, and saves it only in your browser's extension storage so the calculator can use it. It never sees your password and never sends your grades anywhere. Uninstalling the extension deletes this data.</p>
<h2>Advertising</h2>
<p>This site may show ads served by Google. Google and its partners use cookies to serve ads based on your previous visits to this and other websites. You can opt out of personalized advertising at <a href="https://www.google.com/settings/ads" rel="nofollow">Google Ads Settings</a>. Learn more about <a href="https://policies.google.com/technologies/partner-sites" rel="nofollow">how Google uses data from sites that use its services</a>.</p>
<h2>Analytics</h2>
<p>We may use privacy-friendly analytics to count page views. No personal information is collected.</p>
<h2>Contact</h2><p><a href="mailto:${cfg.contactEmail}">${cfg.contactEmail}</a></p></div>`,
}), "0.2");

fs.writeFileSync(path.join(OUT, "404.html"), layout({
  urlPath: "/404", title: "Page not found", description: "Page not found", scripts: false,
  body: `<h1>Page not found</h1><p class="lede">That page doesn't exist. Try the <a href="/">home page</a>.</p>`,
}));

// ---------- Support ----------
write("/support/", layout({
  urlPath: "/support/", title: `Support | ${cfg.siteName}`, description: `Get help with ${cfg.siteName}'s calculators, schedule tool and Chrome extension.`, scripts: false,
  body: `<div class="prose"><h1>Support</h1>
<p>Something wrong, a school missing, or a grade that doesn't match your transcript? Email <a href="mailto:${cfg.contactEmail}">${cfg.contactEmail}</a> and include your school and what you entered. I usually reply within two days.</p>
<h2>Chrome extension</h2>
<ul>
<li><strong>myCourses didn't fill in my grades.</strong> Open a course's <em>Grades</em> page in myCourses (mycourses2.mcgill.ca), wait for it to load, then open GradeKit. Only that page is read.</li>
<li><strong>My weights look wrong.</strong> Instructors set up gradebooks differently. Edit any row in the popup; your changes are saved in your browser.</li>
<li><strong>How do I remove my data?</strong> Uninstall the extension. Everything it saved is stored only in your browser and is deleted with it.</li>
</ul>
<h2>Calculators and schedule tool</h2>
<ul>
<li>GPA results use each school's published scale, linked on its page. Your transcript is the official number.</li>
<li>The schedule tool reads screenshots in your browser. If it misses a class, add or fix it in step 3 before exporting.</li>
</ul>
<p>Privacy details are in the <a href="/privacy/">privacy policy</a>.</p></div>`,
}), "0.3");

// ---------- Account ----------
write("/account/", layout({
  urlPath: "/account/", title: `Your account | ${cfg.siteName}`, description: `Sign in to ${cfg.siteName} with your email to keep your grades on every device.`, scripts: false,
  body: `<h1>Your account</h1>
<p class="lede">Every calculator works without an account. Sign in with your email to keep your grades on your phone and laptop. No password: we email you a link.</p>
<div class="card auth-box" id="auth">
  <div id="auth-off"><p><strong>Accounts open soon.</strong> Until then, your grades stay saved in this browser.</p></div>
  <div id="auth-out" hidden>
    <form id="signin-form">
      <div class="field"><label for="signin-email">Email</label><input id="signin-email" type="email" autocomplete="email" required placeholder="you@mail.mcgill.ca"></div>
      <button class="btn primary" id="signin-btn" type="submit">Email me a sign-in link</button>
      <p class="msg" id="signin-msg" aria-live="polite"></p>
    </form>
  </div>
  <div id="auth-in" hidden>
    <p>Signed in as <strong id="auth-email"></strong></p>
    <p class="hint" id="sync-state"></p>
    <div class="btn-row">
      <button class="btn primary" id="save-btn" type="button">Save this browser's grades to my account</button>
      <button class="btn" id="load-btn" type="button">Load my saved grades here</button>
    </div>
    <p class="msg" id="sync-msg" aria-live="polite"></p>
    <div class="btn-row"><button class="btn" id="signout-btn" type="button">Sign out</button></div>
  </div>
</div>
<p class="source" style="margin-top:18px">What we store is in the <a href="/privacy/">privacy policy</a>.</p>`,
  extraScripts: `<script>window.GK_AUTH=${JSON.stringify({ url: cfg.supabaseUrl || "", key: cfg.supabaseAnonKey || "" })}</script>${cfg.supabaseUrl ? '<script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2"></script>' : ""}<script src="${asset("account.js")}"></script>`,
}), "0.3");

// ---------- Static assets, sitemap, robots ----------
for (const f of ["style.css", "calc.js", "app.js", "terms.js", "schedule.js", "schedule-app.js", "account.js"]) fs.copyFileSync(path.join(__dirname, "src", f), path.join(OUT, f));
const today = new Date().toISOString().slice(0, 10);
fs.writeFileSync(path.join(OUT, "sitemap.xml"),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
  pages.map((p) => `  <url><loc>${cfg.siteUrl}${p.urlPath}</loc><lastmod>${today}</lastmod><priority>${p.priority}</priority></url>`).join("\n") +
  `\n</urlset>\n`);
fs.writeFileSync(path.join(OUT, "robots.txt"), `User-agent: *\nAllow: /\nSitemap: ${cfg.siteUrl}/sitemap.xml\n`);
if (cfg.adsenseClient) fs.writeFileSync(path.join(OUT, "ads.txt"), `google.com, ${cfg.adsenseClient.replace("ca-", "")}, DIRECT, f08c47fec0942fa0\n`);

console.log(`Built ${pages.length} pages into dist/`);
