// Guide articles. Each body is HTML. Facts about specific schools come from src/schools.js
// (which lists each school's official source); general formulas match src/calc.js.
const { SCHOOLS } = require("./schools.js");

const num = (m) => (m < 5 ? (Math.round(m * 100) % 10 ? m.toFixed(2) : m.toFixed(1)) : String(m));
const byMax = (s) => (s.type === "percent" ? "Percentage" : num(s.max));
const pctOfA = (s) => {
  const a = s.scale.find((r) => r[0] === "A");
  if (!a) return "No letter grades";
  return a[2] !== null ? `${a[2]}–${a[3]}%` : "No official cut-off";
};
const topPts = (s) => (s.type === "percent" ? "—" : num(s.scale[0][1]));

const scaleTable = () => `<table class="scale"><thead><tr><th>University</th><th>Scale</th><th>Top grade worth</th><th>An A is</th></tr></thead><tbody>${
  [...SCHOOLS].sort((a, b) => a.short.localeCompare(b.short)).map((s) =>
    `<tr><td><a href="/gpa/${s.slug}/">${s.short}</a></td><td>${byMax(s)}</td><td>${topPts(s)}</td><td>${pctOfA(s)}</td></tr>`).join("")
}</tbody></table>`;

const GUIDES = [
  {
    slug: "how-to-calculate-gpa",
    title: "How to Calculate Your GPA at a Canadian University",
    short: "How to calculate your GPA",
    description: "The credit-weighted GPA formula Canadian universities use, with a worked example, how cumulative GPA works, and why your school's scale matters.",
    body: () => `
<p>Every Canadian university calculates GPA the same basic way: a credit-weighted average of grade points. What changes from school to school is the scale, so the same transcript can be a 3.7 at one school and a 10 at another.</p>
<h2>The formula</h2>
<ol>
<li>Convert each final grade to grade points using your school's scale (for example, an A- is 3.7 at McGill and 10 at McMaster).</li>
<li>Multiply each course's grade points by its credits.</li>
<li>Add those up and divide by the total credits.</li>
</ol>
<p><code>GPA = Σ (grade points × credits) ÷ Σ credits</code></p>
<h2>A worked example</h2>
<p>On McGill's 4.0 scale, say you took three 3-credit courses and one 4-credit lab course:</p>
<table class="scale"><thead><tr><th>Course</th><th>Credits</th><th>Grade</th><th>Points</th><th>Points × credits</th></tr></thead><tbody>
<tr><td>Course 1</td><td>3</td><td>A</td><td>4.0</td><td>12.0</td></tr>
<tr><td>Course 2</td><td>3</td><td>B+</td><td>3.3</td><td>9.9</td></tr>
<tr><td>Course 3</td><td>3</td><td>B</td><td>3.0</td><td>9.0</td></tr>
<tr><td>Lab course</td><td>4</td><td>A-</td><td>3.7</td><td>14.8</td></tr>
</tbody></table>
<p>Total: 45.7 points over 13 credits, so the term GPA is 45.7 ÷ 13 = 3.515…, which McGill shows as <strong>3.51</strong> because it truncates instead of rounding.</p>
<h2>Term GPA vs. cumulative GPA</h2>
<p>Your term GPA only counts this term's courses. Your cumulative GPA (CGPA) counts every graded course. To combine them, multiply your old CGPA by the credits it covers, add this term's points, and divide by all your credits. The <a href="/gpa/">GPA calculators</a> do this for you when you fill in "so far".</p>
<h2>Things that trip people up</h2>
<ul>
<li><strong>Credit weights differ.</strong> U of T, Western, Guelph and Laurier courses are usually 0.5 credits; McGill, Concordia and Dalhousie courses are usually 3. The ratio is what matters, so either works as long as you're consistent.</li>
<li><strong>A+ isn't always worth more.</strong> At McGill there is no A+, and at U of T, Alberta and Calgary an A+ counts the same as an A. At Queen's, Concordia and Dal it's worth 4.3, and at TMU, SFU and Laval it's 4.33.</li>
<li><strong>Some schools don't use GPA at all.</strong> Waterloo, UBC, Western, Guelph and Saskatchewan report percentage averages.</li>
<li><strong>Pass/fail and withdrawn courses</strong> usually don't count. Failed courses usually do, at 0 points.</li>
</ul>
<p>Use the calculator for your school to get the exact scale: <a href="/gpa/">GPA calculators for ${SCHOOLS.length} Canadian universities</a>.</p>`,
  },
  {
    slug: "canadian-gpa-scales-compared",
    title: "Canadian University GPA Scales Compared (4.0, 4.3, 9, 10, 12-Point)",
    short: "Canadian GPA scales compared",
    description: `A side-by-side table of the grading scales used by ${SCHOOLS.length} Canadian universities: 4.0, 4.3, 4.33, 4.5, 9, 10 and 12-point GPAs and percentage averages.`,
    body: () => `
<p>Canada has no national GPA scale. Each university sets its own, which is why "what's my GPA?" depends on where you study. Here's how the schools on GradeKit compare. Each row links to a calculator that uses that school's official scale and cites its source.</p>
${scaleTable()}
<h2>What the numbers mean</h2>
<ul>
<li><strong>4.0 scales</strong> (McGill, U of T, Alberta, Calgary, Lethbridge, Memorial) cap at 4.0. At U of T and the Alberta schools an A+ and an A are both 4.0.</li>
<li><strong>4.3 and 4.33 scales</strong> (Queen's, Concordia, Dal, Ontario Tech, TMU, SFU, Laval) give an A+ extra weight.</li>
<li><strong>Manitoba's 4.5 scale</strong> has no minus grades: plus grades sit halfway between letters.</li>
<li><strong>9, 10 and 12-point scales</strong> (York and UVic; uOttawa; McMaster, Carleton and Laurier) are wider but work the same way.</li>
<li><strong>Percentage schools</strong> (UBC, Waterloo, Western, Guelph, Saskatchewan) report averages, not GPAs.</li>
</ul>
<h2>Can I convert between scales?</h2>
<p>Not exactly. Letter cut-offs differ (an A is 85% at U of T but 80% at Western), and grad schools and professional programs usually apply their own conversion tables. If an application asks for a converted GPA, use the conversion the application gives you, not a generic formula.</p>`,
  },
  {
    slug: "what-do-i-need-on-my-final",
    title: "What Do I Need on My Final Exam? The Formula, Explained",
    short: "What do I need on my final?",
    description: "The exact formula for the grade you need on a final exam to reach a target course grade, with worked examples and what to do when the answer is over 100%.",
    body: () => `
<p>If you know your current grade and how much the final is worth, you can work out exactly what you need on it.</p>
<h2>The formula</h2>
<p><code>Needed = (Target − Current × (1 − w)) ÷ w</code></p>
<p>Here <em>Current</em> is your grade on everything except the final, <em>Target</em> is the course grade you want, and <em>w</em> is the final's weight as a decimal (40% → 0.4).</p>
<h2>Example</h2>
<p>You have 78% going into a final worth 40%, and you want 80% in the course:</p>
<p>(80 − 78 × 0.6) ÷ 0.4 = (80 − 46.8) ÷ 0.4 = <strong>83%</strong>.</p>
<p>Want to just pass with 50%? (50 − 46.8) ÷ 0.4 = 8%.</p>
<h2>When the answer is over 100%</h2>
<p>That target isn't reachable on the final alone. Check whether your course has bonus marks, a "final replaces midterm" rule, or a curve. These are in your syllabus.</p>
<h2>Your "current grade" has to be the right one</h2>
<p>Your current grade must be calculated only from the work you've done, scaled to 100%. If your course page shows "62 out of 60 points earned so far", convert it first, or use the <a href="/weighted-grade-calculator/">weighted grade calculator</a>, which handles weights for you.</p>
<p>Try it: <a href="/final-grade-calculator/">final grade calculator</a>.</p>`,
  },
  {
    slug: "weighted-average-explained",
    title: "How Weighted Grades Work (and How to Calculate Yours)",
    short: "How weighted grades work",
    description: "How to calculate your current course grade from assignments, midterms and labs with different weights, including what to do when the weights don't add up to 100.",
    body: () => `
<p>Most courses weight their assessments differently: a midterm might be 30% and each lab 5%. Your grade is a weighted average.</p>
<h2>The formula</h2>
<p><code>Grade = Σ (score × weight) ÷ Σ weight</code></p>
<p>Dividing by the total weight you've completed (not by 100) gives your grade on the work done so far.</p>
<h2>Example</h2>
<table class="scale"><thead><tr><th>Assessment</th><th>Score</th><th>Weight</th><th>Score × weight</th></tr></thead><tbody>
<tr><td>Assignments</td><td>90%</td><td>20</td><td>1800</td></tr>
<tr><td>Midterm</td><td>72%</td><td>30</td><td>2160</td></tr>
</tbody></table>
<p>3960 ÷ 50 = <strong>79.2%</strong> on the half of the course you've finished. The final (50%) is still to come.</p>
<h2>Common mistakes</h2>
<ul>
<li><strong>Averaging the percentages.</strong> (90 + 72) ÷ 2 = 81% ignores that the midterm counts more.</li>
<li><strong>Dividing by 100 too early.</strong> 3960 ÷ 100 = 39.6% treats the unwritten final as a zero.</li>
<li><strong>Forgetting dropped work.</strong> If your lowest quiz is dropped, leave it out before you calculate.</li>
</ul>
<p>Try it: <a href="/weighted-grade-calculator/">weighted grade calculator</a>, then see <a href="/guides/what-do-i-need-on-my-final/">what you need on the final</a>.</p>`,
  },
  {
    slug: "mcgill-cgpa-explained",
    title: "McGill CGPA Explained: Truncation, No A+, and What Counts",
    short: "McGill CGPA explained",
    description: "How McGill calculates your GPA and CGPA: the 4.0 scale with no A+, truncation to two decimals, how D and F grades count, and which grades are left out.",
    body: () => {
      const m = SCHOOLS.find((s) => s.slug === "mcgill");
      return `
<p>McGill's GPA rules have a few quirks that make online calculators get it slightly wrong. Here's what's different.</p>
<h2>The scale</h2>
<table class="scale"><thead><tr><th>Letter</th><th>Points</th><th>Percentage</th></tr></thead><tbody>${m.scale.map(([l, p, a, b]) => `<tr><td><strong>${l}</strong></td><td>${p.toFixed(1)}</td><td>${a}–${b}%</td></tr>`).join("")}</tbody></table>
<h2>What's unusual</h2>
<ul>${m.notes.map((n) => `<li>${n}</li>`).join("")}</ul>
<h2>Truncation in practice</h2>
<p>If your courses work out to 3.596, McGill records 3.59, not 3.60. Most calculators round, so they'll show you 0.01 too high about half the time.</p>
<p>Source: <a href="${m.source}" rel="nofollow noopener" target="_blank">McGill's grading and GPA regulations</a>. Try it: <a href="/gpa/mcgill/">McGill GPA calculator</a>.</p>`;
    },
  },
  {
    slug: "cote-r-explained",
    title: "The R-Score (Cote R) Explained for CEGEP Students",
    short: "The R-score explained",
    description: "What the R-score (cote R) is, how the Z-score, IDGZ and IFGZ combine in the formula, a worked example, and what you can control.",
    body: () => `
<p>The R-score (cote de rendement au collégial, or CRC) is how Quebec universities compare CEGEP applicants. It's calculated for every course you take, then averaged, weighted by credits.</p>
<h2>The formula</h2>
<p><code>R = ((Z × IDGZ) + IFGZ + 5) × 5</code></p>
<ul>
<li><strong>Z</strong> is your position in your class: (your grade − class average) ÷ standard deviation.</li>
<li><strong>IFGZ</strong> measures how strong your group was, based on its high-school results.</li>
<li><strong>IDGZ</strong> measures how spread out your group's high-school results were.</li>
</ul>
<h2>Example</h2>
<p>You got 85% where the class average was 75% and the standard deviation was 8. Your Z is (85 − 75) ÷ 8 = 1.25. In an average group (IDGZ 1, IFGZ 0): R = (1.25 + 0 + 5) × 5 = <strong>31.25</strong>. In a strong group with IFGZ 0.3, the same grade gives (1.25 + 0.3 + 5) × 5 = 32.75.</p>
<h2>What you can control</h2>
<p>Only your own grade. IFGZ and IDGZ depend on who's in your group, and your college gets those values; they usually aren't published per course. Failed courses also count toward your R-score.</p>
<p>Try it: <a href="/r-score-calculator/">R-score calculator</a> · <a href="/fr/cote-r/">calculateur de cote R en français</a>.</p>`,
  },
  {
    slug: "class-schedule-to-google-calendar",
    title: "How to Put Your University Class Schedule in Google Calendar",
    short: "Your class schedule in Google Calendar",
    description: "Three ways to get your university timetable into Google Calendar, how to skip reading week and holidays, and how to undo it cleanly if something's wrong.",
    body: () => `
<p>Adding a full term of classes by hand means dozens of events and a lot of "repeat weekly, except…". Here's the fast way.</p>
<h2>1. Turn your timetable into a calendar file</h2>
<p>Take a screenshot of your weekly timetable (or copy your class list as text) and paste it into the <a href="/schedule-to-calendar/">schedule to calendar tool</a>. Pick your school's term, or enter your own dates if your school isn't listed. Check the classes it found, then download the .ics file. Everything happens in your browser.</p>
<h2>2. Import it into a new calendar</h2>
<ol>
<li>In Google Calendar on a computer, click <strong>+</strong> next to "Other calendars" → <strong>Create new calendar</strong>, and name it after the term.</li>
<li>Go to <strong>Settings → Import &amp; export → Import</strong>, choose the file, and pick that new calendar.</li>
</ol>
<p>Using a separate calendar means you can hide it, recolour it, or delete the whole term in one click if you need to re-import.</p>
<h2>3. Add your course deadlines</h2>
<p>Many learning platforms can publish a calendar feed of due dates. In McGill's myCourses, for example, it's under Calendar → Settings → Enable Calendar Feeds. Subscribe to the link with "From URL" in Google Calendar rather than downloading it, so new deadlines keep appearing.</p>
<h2>Why not just "repeat weekly"?</h2>
<p>Repeating events don't know about reading week, statutory holidays or makeup days (when a weekday runs another day's schedule). A generated file can skip those dates, so your calendar matches what actually happens.</p>`,
  },
];

module.exports = { GUIDES };
