/* global Calc */
(function () {
  const $ = (sel, el = document) => el.querySelector(sel);
  const $$ = (sel, el = document) => Array.from(el.querySelectorAll(sel));

  const store = {
    get(key) { try { return JSON.parse(localStorage.getItem(key)); } catch (e) { return null; } },
    set(key, val) { try { localStorage.setItem(key, JSON.stringify(val)); } catch (e) { /* storage unavailable */ } },
  };

  function fmt(x, d = 2) {
    if (x === null || x === undefined || !isFinite(x)) return "–";
    return Number(x).toFixed(d);
  }

  function el(tag, attrs = {}, html = "") {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
    if (html) e.innerHTML = html;
    return e;
  }

  // ---------- GPA calculator ----------
  function initGpa() {
    const dataEl = $("#school-data");
    if (!dataEl) return;
    const school = JSON.parse(dataEl.textContent);
    const isPercent = school.type === "percent";
    const hasPct = !isPercent && school.scale[0][2] !== null;
    const key = "gpa:" + school.slug;
    const tbody = $("#gpa-rows");

    function letterOptions(selected) {
      let html = '<option value="">Grade</option>';
      for (const [letter, pts, min, max] of school.scale) {
        const range = !hasPct && pts !== null ? ` (${pts})` : "";
        html += `<option value="${letter}" ${letter === selected ? "selected" : ""}>${letter}${range}</option>`;
      }
      return html;
    }

    function addRow(data = {}) {
      const tr = el("tr");
      const gradeCell = isPercent
        ? `<input type="number" class="pct" inputmode="decimal" min="0" max="100" step="any" placeholder="%" aria-label="Percentage" value="${data.pct ?? ""}">`
        : `<select class="letter" aria-label="Letter grade">${letterOptions(data.letter)}</select>` +
          (hasPct ? `<input type="number" class="pct small" inputmode="decimal" min="0" max="100" step="any" placeholder="%" aria-label="Percentage (optional)" value="${data.pct ?? ""}">` : "");
      tr.innerHTML = `
        <td><input type="text" class="name" placeholder="Course (optional)" aria-label="Course name" value="${(data.name ?? "").replace(/"/g, "&quot;")}"></td>
        <td><input type="number" class="credits" inputmode="decimal" min="0" step="any" aria-label="${school.creditLabel}" value="${data.credits ?? school.defaultCredits}"></td>
        <td class="grade-cell">${gradeCell}</td>
        <td><button type="button" class="icon-btn remove" aria-label="Remove course">×</button></td>`;
      tbody.appendChild(tr);
    }

    function readRows() {
      return $$("tr", tbody).map((tr) => ({
        name: $(".name", tr).value,
        credits: $(".credits", tr).value,
        letter: $(".letter", tr) ? $(".letter", tr).value : "",
        pct: $(".pct", tr) ? $(".pct", tr).value : "",
      }));
    }

    function compute() {
      const rows = readRows();
      const courses = rows.map((r) => {
        if (isPercent) return { credits: r.credits, points: r.pct === "" ? null : Number(r.pct) };
        return { credits: r.credits, points: r.letter ? Calc.pointsForLetter(school.scale, r.letter) : null };
      });
      const prior = { gpa: $("#prior-gpa").value, credits: $("#prior-credits").value };
      const res = Calc.weightedAverage(courses, prior);
      const show = (x) => {
        if (x === null) return "–";
        if (school.truncate) return Calc.truncate2(x).toFixed(2);
        return fmt(x, isPercent ? 1 : 2);
      };
      $("#res-term").textContent = show(res.term) + (isPercent && res.term !== null ? "%" : "");
      $("#res-cum").textContent = show(res.cumulative) + (isPercent && res.cumulative !== null ? "%" : "");
      $("#res-credits").textContent = fmt(res.totalCredits, res.totalCredits % 1 ? 1 : 0);
      const extra = $("#res-extra");
      extra.textContent = "";
      if (isPercent && res.cumulative !== null) {
        const row = Calc.letterFromPercent(school.scale, Math.round(res.cumulative));
        extra.textContent = row ? `Roughly a ${row[0]} average at ${school.short}.` : "";
      }
      if (school.to4) {
        const c4 = courses.map((c) => ({ credits: c.credits, points: c.points === null ? null : school.to4[c.points] }));
        const r4 = Calc.weightedAverage(c4, null);
        if (r4.term !== null) extra.textContent = `This term on a 4.0 scale: ${fmt(r4.term)}`;
      }
      store.set(key, { rows, prior });
    }

    tbody.addEventListener("input", (e) => {
      const tr = e.target.closest("tr");
      if (e.target.classList.contains("pct") && !isPercent && e.target.value !== "") {
        const row = Calc.letterFromPercent(school.scale, Number(e.target.value));
        if (row) $(".letter", tr).value = row[0];
      }
      compute();
    });
    tbody.addEventListener("change", compute);
    tbody.addEventListener("click", (e) => {
      if (e.target.classList.contains("remove")) { e.target.closest("tr").remove(); compute(); }
    });
    $("#add-course").addEventListener("click", () => { addRow(); compute(); });
    $("#reset").addEventListener("click", () => {
      tbody.innerHTML = "";
      for (let i = 0; i < 5; i++) addRow();
      $("#prior-gpa").value = ""; $("#prior-credits").value = "";
      compute();
    });
    ["#prior-gpa", "#prior-credits"].forEach((s) => $(s).addEventListener("input", compute));

    const saved = store.get(key);
    if (saved && saved.rows && saved.rows.length) {
      saved.rows.forEach(addRow);
      $("#prior-gpa").value = saved.prior?.gpa ?? "";
      $("#prior-credits").value = saved.prior?.credits ?? "";
    } else {
      for (let i = 0; i < 5; i++) addRow();
    }
    compute();
  }

  // ---------- Final grade needed ----------
  function initFinal() {
    const form = $("#final-form");
    if (!form) return;
    function compute() {
      const cur = $("#f-current").value, w = $("#f-weight").value, tgt = $("#f-target").value;
      const out = $("#f-result"), note = $("#f-note"), table = $("#f-table");
      if (cur === "" || w === "" || tgt === "") { out.textContent = "–"; note.textContent = ""; table.innerHTML = ""; return; }
      const need = Calc.finalNeeded(cur, tgt, w);
      out.textContent = need === null ? "–" : fmt(need, 1) + "%";
      if (need === null) note.textContent = "The final's weight must be between 0 and 100%.";
      else if (need > 100) note.textContent = "You'd need more than 100%, so this target isn't reachable unless there's a curve or bonus marks.";
      else if (need <= 0) note.textContent = "You've already reached this target, even with a 0 on the final.";
      else note.textContent = `Score at least ${fmt(need, 1)}% on the final to finish with ${tgt}%.`;
      let rows = "";
      for (const t of [50, 60, 70, 75, 80, 85, 90]) {
        const n = Calc.finalNeeded(cur, t, w);
        if (n === null) continue;
        const label = n > 100 ? "Not possible" : n <= 0 ? "Already there" : fmt(n, 1) + "%";
        rows += `<tr><td>${t}%</td><td>${label}</td></tr>`;
      }
      table.innerHTML = rows ? `<thead><tr><th>Final course grade</th><th>You need on the final</th></tr></thead><tbody>${rows}</tbody>` : "";
      store.set("final", { cur, w, tgt });
    }
    form.addEventListener("input", compute);
    const s = store.get("final");
    if (s) { $("#f-current").value = s.cur; $("#f-weight").value = s.w; $("#f-target").value = s.tgt; }
    compute();
  }

  // ---------- Weighted grade ----------
  function initWeighted() {
    const tbody = $("#w-rows");
    if (!tbody) return;
    function addRow(d = {}) {
      const tr = el("tr");
      tr.innerHTML = `
        <td><input type="text" class="name" placeholder="e.g. Midterm" aria-label="Assessment" value="${(d.name ?? "").replace(/"/g, "&quot;")}"></td>
        <td><input type="number" class="score" inputmode="decimal" step="any" placeholder="%" aria-label="Score (%)" value="${d.score ?? ""}"></td>
        <td><input type="number" class="weight" inputmode="decimal" step="any" placeholder="%" aria-label="Weight (%)" value="${d.weight ?? ""}"></td>
        <td><button type="button" class="icon-btn remove" aria-label="${fr ? "Retirer" : "Remove"}">×</button></td>`;
      tbody.appendChild(tr);
    }
    function compute() {
      const rows = $$("tr", tbody).map((tr) => ({ name: $(".name", tr).value, score: $(".score", tr).value, weight: $(".weight", tr).value }));
      const res = Calc.weightedGrade(rows);
      $("#w-result").textContent = res.grade === null ? "–" : fmt(res.grade, 1) + "%";
      const remaining = 100 - res.weightUsed;
      $("#w-used").textContent = fmt(res.weightUsed, 0) + "%";
      const tgt = $("#w-target").value, note = $("#w-note");
      if (tgt !== "" && res.grade !== null && remaining > 0) {
        const need = Calc.finalNeeded(res.grade, tgt, remaining);
        note.textContent = need > 100
          ? `Even 100% on the remaining ${fmt(remaining, 0)}% won't get you to ${tgt}%.`
          : need <= 0 ? `You've already locked in ${tgt}%.`
          : `You need an average of ${fmt(need, 1)}% on the remaining ${fmt(remaining, 0)}% of the course to finish with ${tgt}%.`;
      } else if (remaining < 0) {
        note.textContent = "Your weights add up to more than 100%. Check your syllabus.";
      } else note.textContent = "";
      store.set("weighted", { rows, tgt });
    }
    tbody.addEventListener("input", compute);
    tbody.addEventListener("click", (e) => { if (e.target.classList.contains("remove")) { e.target.closest("tr").remove(); compute(); } });
    $("#w-add").addEventListener("click", () => { addRow(); compute(); });
    $("#w-target").addEventListener("input", compute);
    const s = store.get("weighted");
    if (s && s.rows && s.rows.length) { s.rows.forEach(addRow); $("#w-target").value = s.tgt ?? ""; }
    else [{ name: "Assignments" }, { name: "Midterm" }, { name: "Final exam" }].forEach(addRow);
    compute();
  }

  // ---------- R-score ----------
  function initR() {
    const tbody = $("#r-rows");
    if (!tbody) return;
    const fields = ["name", "grade", "avg", "sd", "idgz", "ifgz", "credits"];
    const fr = document.documentElement.lang === "fr";
    const ph = fr
      ? { name: "Cours", grade: "Ta note", avg: "Moyenne", sd: "Écart-type", idgz: "IDGZ", ifgz: "IFGZ", credits: "Unités" }
      : { name: "Course", grade: "Your %", avg: "Class avg", sd: "Std dev", idgz: "IDGZ", ifgz: "IFGZ", credits: "Credits" };
    const show = (x) => (fr ? fmt(x).replace(".", ",") : fmt(x));
    function addRow(d = {}) {
      const tr = el("tr");
      tr.innerHTML = fields.map((f) =>
        `<td><input ${f === "name" ? 'type="text"' : 'type="number" step="any" inputmode="decimal"'} class="${f}" placeholder="${ph[f]}" aria-label="${ph[f]}" value="${d[f] ?? (f === "idgz" ? 1 : f === "ifgz" ? 0 : f === "credits" ? 2.33 : "")}"></td>`
      ).join("") + `<td><button type="button" class="icon-btn remove" aria-label="${fr ? "Retirer" : "Remove"}">×</button></td>`;
      tbody.appendChild(tr);
    }
    function compute() {
      const rows = $$("tr", tbody).map((tr) => Object.fromEntries(fields.map((f) => [f, $("." + f, tr).value])));
      let sum = 0, cr = 0;
      rows.forEach((r, i) => {
        const cell = $$("tr", tbody)[i];
        const res = r.grade !== "" && r.avg !== "" && r.sd !== "" ? Calc.rScore(r.grade, r.avg, r.sd, r.idgz || 1, r.ifgz || 0) : null;
        cell.title = res ? `Z = ${show(res.z)} · R = ${show(res.r)}` : "";
        if (res && Number(r.credits) > 0) { sum += res.r * Number(r.credits); cr += Number(r.credits); }
      });
      $("#r-result").textContent = cr > 0 ? show(sum / cr) : "–";
      store.set("rscore", rows);
    }
    tbody.addEventListener("input", compute);
    tbody.addEventListener("click", (e) => { if (e.target.classList.contains("remove")) { e.target.closest("tr").remove(); compute(); } });
    $("#r-add").addEventListener("click", () => { addRow(); compute(); });
    const s = store.get("rscore");
    if (s && s.length) s.forEach(addRow); else for (let i = 0; i < 3; i++) addRow();
    compute();
  }

  // ---------- Daily-use nicety: school search on the home page ----------
  function initSearch() {
    const input = $("#school-search");
    if (!input) return;
    input.addEventListener("input", () => {
      const q = input.value.toLowerCase();
      $$(".school-card").forEach((c) => { c.hidden = q && !c.dataset.search.includes(q); });
    });
  }

  document.addEventListener("DOMContentLoaded", () => { initGpa(); initFinal(); initWeighted(); initR(); initSearch(); });
})();

// Stamp every result onto the slip when its value changes.
(function () {
  document.querySelectorAll(".result .big").forEach(function (el) {
    var last = el.textContent;
    new MutationObserver(function () {
      if (el.textContent === last) return;
      last = el.textContent;
      el.classList.remove("stamped"); void el.offsetWidth; el.classList.add("stamped");
    }).observe(el, { childList: true, characterData: true, subtree: true });
  });
})();
