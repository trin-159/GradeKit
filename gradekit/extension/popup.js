/* global Calc, SCHOOLS */
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));
const fmt = (x, d = 1) => (x === null || x === undefined || !isFinite(x) ? "–" : Number(x).toFixed(d));
const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");

// chrome.storage.local in the extension; localStorage when the popup is opened as a plain page (for testing).
const hasChrome = typeof chrome !== "undefined" && chrome.storage?.local;
const store = {
  async all() {
    if (hasChrome) return chrome.storage.local.get(null);
    const o = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); try { o[k] = JSON.parse(localStorage.getItem(k)); } catch (e) { /* skip */ } } return o;
  },
  set(obj) { if (hasChrome) return chrome.storage.local.set(obj); for (const [k, v] of Object.entries(obj)) localStorage.setItem(k, JSON.stringify(v)); },
};
let saveT;
const saveSoon = (obj) => { clearTimeout(saveT); saveT = setTimeout(() => store.set(obj), 250); };

// ---------- tabs ----------
function showTab(name) {
  $$(".tabs button").forEach((b) => b.setAttribute("aria-selected", String(b.dataset.tab === name)));
  $$("section[role=tabpanel]").forEach((s) => (s.hidden = s.id !== "tab-" + name));
  store.set({ "ui:tab": name });
}
$$(".tabs button").forEach((b) => b.addEventListener("click", () => showTab(b.dataset.tab)));

// ---------- Course (weighted) ----------
function addItem(d = {}) {
  const tr = document.createElement("tr");
  tr.innerHTML = `<td><input class="name" placeholder="e.g. Midterm" value="${esc(d.name)}"></td>
    <td><input class="score" type="number" inputmode="decimal" step="any" value="${esc(d.score)}"></td>
    <td><input class="weight" type="number" inputmode="decimal" step="any" value="${esc(d.weight)}"></td>
    <td><button class="rm" aria-label="Remove">×</button></td>`;
  $("#w-rows").appendChild(tr);
}
function computeCourse() {
  const rows = $$("#w-rows tr").map((tr) => ({ name: $(".name", tr).value, score: $(".score", tr).value, weight: $(".weight", tr).value }));
  const res = Calc.weightedGrade(rows);
  $("#w-result").textContent = res.grade === null ? "–" : fmt(res.grade) + "%";
  $("#w-used").textContent = fmt(res.weightUsed, 0) + "%";
  const tgt = $("#w-target").value, remaining = 100 - res.weightUsed, note = $("#w-note");
  if (remaining < 0) note.textContent = "Weights add up to more than 100%. If these came from myCourses, the course may grade by points: check the syllabus.";
  else if (tgt !== "" && res.grade !== null && remaining > 0) {
    const need = Calc.finalNeeded(res.grade, tgt, remaining);
    note.textContent = need > 100 ? `Even 100% on the remaining ${fmt(remaining, 0)}% won't reach ${tgt}%.`
      : need <= 0 ? `You've already locked in ${tgt}%.`
      : `You need ${fmt(need)}% on average across the remaining ${fmt(remaining, 0)}% to finish with ${tgt}%.`;
  } else note.textContent = "";
  saveSoon({ course: { rows, tgt } });
}
$("#w-rows").addEventListener("input", computeCourse);
$("#w-rows").addEventListener("click", (e) => { if (e.target.classList.contains("rm")) { e.target.closest("tr").remove(); computeCourse(); } });
$("#w-add").addEventListener("click", () => { addItem(); computeCourse(); });
$("#w-target").addEventListener("input", computeCourse);

function loadFromMyCourses(data) {
  $("#w-rows").innerHTML = "";
  const total = data.items.reduce((s, i) => s + i.weight, 0);
  data.items.forEach((i) => addItem({
    name: i.name,
    score: Math.round(i.score * 10) / 10,
    // Points-based courses: convert each item's points into its share of the points graded so far.
    weight: data.basis === "weight" ? i.weight : Math.round((i.weight / total) * 1000) / 10,
  }));
  computeCourse();
  $("#w-note").textContent = data.basis === "weight"
    ? $("#w-note").textContent
    : "This course grades by points, so weights show each item's share of the points graded so far.";
}

// ---------- Final ----------
function computeFinal() {
  const cur = $("#f-current").value, w = $("#f-weight").value, tgt = $("#f-target").value;
  const out = $("#f-result"), note = $("#f-note");
  if (cur === "" || w === "" || tgt === "") { out.textContent = "–"; note.textContent = ""; }
  else {
    const need = Calc.finalNeeded(cur, tgt, w);
    out.textContent = need === null ? "–" : fmt(need) + "%";
    note.textContent = need === null ? "The final's weight must be between 0 and 100%."
      : need > 100 ? "That's more than 100%, so this target can't be reached on the final alone."
      : need <= 0 ? "You've already reached this target." : "";
  }
  saveSoon({ final: { cur, w, tgt } });
}
["#f-current", "#f-weight", "#f-target"].forEach((s) => $(s).addEventListener("input", computeFinal));

// ---------- GPA ----------
SCHOOLS.forEach((s) => $("#g-school").insertAdjacentHTML("beforeend", `<option value="${s.slug}">${esc(s.name)}</option>`));
const school = () => SCHOOLS.find((s) => s.slug === $("#g-school").value);
function gradeCell(s, d) {
  if (s.type === "percent") return `<input class="pct" type="number" inputmode="decimal" step="any" placeholder="%" value="${esc(d.pct)}">`;
  return `<select class="letter"><option value="">Grade</option>${s.scale.map(([l, p, mn, mx]) =>
    `<option value="${l}" ${l === d.letter ? "selected" : ""}>${l}${mn !== null ? ` (${mn}–${mx}%)` : ` (${p})`}</option>`).join("")}</select>`;
}
function addCourse(d = {}) {
  const s = school();
  const tr = document.createElement("tr");
  tr.innerHTML = `<td><input class="credits" type="number" inputmode="decimal" step="any" value="${esc(d.credits ?? s.defaultCredits)}"></td>
    <td>${gradeCell(s, d)}</td><td><button class="rm" aria-label="Remove">×</button></td>`;
  $("#g-rows").appendChild(tr);
}
function computeGpa() {
  const s = school(), isPct = s.type === "percent";
  const rows = $$("#g-rows tr").map((tr) => ({ credits: $(".credits", tr).value, letter: $(".letter", tr)?.value || "", pct: $(".pct", tr)?.value || "" }));
  const courses = rows.map((r) => ({ credits: r.credits, points: isPct ? (r.pct === "" ? null : Number(r.pct)) : r.letter ? Calc.pointsForLetter(s.scale, r.letter) : null }));
  const res = Calc.weightedAverage(courses, { gpa: $("#g-prior").value, credits: $("#g-prior-cr").value });
  const show = (x) => (x === null ? "–" : s.truncate ? Calc.truncate2(x).toFixed(2) : fmt(x, isPct ? 1 : 2) + (isPct ? "%" : ""));
  $("#g-result").textContent = show(res.cumulative);
  $("#g-term").textContent = show(res.term);
  saveSoon({ gpa: { school: s.slug, rows, prior: $("#g-prior").value, priorCr: $("#g-prior-cr").value } });
}
function setupSchool(saved) {
  const s = school();
  $("#g-cr-label").textContent = s.creditLabel;
  $("#g-label").textContent = s.type === "percent" ? "Cumulative average" : "Cumulative " + s.gpaName;
  $("#g-rows").innerHTML = "";
  const rows = saved?.school === s.slug && saved.rows?.length ? saved.rows : [{}, {}, {}, {}];
  rows.forEach(addCourse);
  computeGpa();
}
$("#g-school").addEventListener("change", () => setupSchool(null));
$("#g-rows").addEventListener("input", computeGpa);
$("#g-rows").addEventListener("change", computeGpa);
$("#g-rows").addEventListener("click", (e) => { if (e.target.classList.contains("rm")) { e.target.closest("tr").remove(); computeGpa(); } });
$("#g-add").addEventListener("click", () => { addCourse(); computeGpa(); });
["#g-prior", "#g-prior-cr"].forEach((s) => $(s).addEventListener("input", computeGpa));

// ---------- restore state ----------
(async () => {
  const all = await store.all();

  // myCourses courses captured by the content script, newest first
  const mc = Object.entries(all).filter(([k]) => k.startsWith("mc:")).map(([, v]) => v).sort((a, b) => b.updated - a.updated);
  if (mc.length) {
    $("#mc-import").hidden = false; $("#mc-hint").hidden = true;
    mc.forEach((c, i) => $("#mc-course").insertAdjacentHTML("beforeend",
      `<option value="${i}">${esc(c.course)}${c.finalGrade !== null && c.finalGrade !== undefined ? ` (${c.finalGrade}%)` : ""}</option>`));
    $("#mc-load").addEventListener("click", () => loadFromMyCourses(mc[Number($("#mc-course").value)]));
  }

  if (all.course?.rows?.length) { all.course.rows.forEach(addItem); $("#w-target").value = all.course.tgt ?? ""; }
  else if (mc.length) loadFromMyCourses(mc[0]);
  else [{ name: "Assignments" }, { name: "Midterm" }, { name: "Final exam" }].forEach(addItem);
  computeCourse();

  if (all.final) { $("#f-current").value = all.final.cur ?? ""; $("#f-weight").value = all.final.w ?? ""; $("#f-target").value = all.final.tgt ?? ""; }
  computeFinal();

  if (all.gpa?.school) $("#g-school").value = all.gpa.school;
  $("#g-prior").value = all.gpa?.prior ?? ""; $("#g-prior-cr").value = all.gpa?.priorCr ?? "";
  setupSchool(all.gpa);

  showTab(all["ui:tab"] || "course");
})();
