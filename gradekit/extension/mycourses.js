// GradeKit content script: runs on the myCourses (Brightspace) "Grades" page.
// Reads the grades table that's already on screen, saves it locally for the popup,
// and shows a small summary bar. Nothing is sent anywhere.
(function () {
  const store = {
    set(obj) {
      if (typeof chrome !== "undefined" && chrome.storage?.local) return chrome.storage.local.set(obj);
      for (const [k, v] of Object.entries(obj)) localStorage.setItem(k, JSON.stringify(v)); // test fallback
    },
  };

  const text = (el) => (el ? el.textContent.replace(/\s+/g, " ").trim() : "");
  const FRACTION = /(-|\d+(?:[.,]\d+)?)\s*\/\s*(\d+(?:[.,]\d+)?)/;
  const num = (s) => Number(String(s).replace(",", "."));

  function findTable() {
    return Array.from(document.querySelectorAll("table")).find((t) => {
      const head = text(t.querySelector("tr"));
      return /grade item/i.test(head) && /(points|weight achieved|grade)/i.test(head);
    });
  }

  // Columns are matched from the right-hand side: Brightspace adds empty indent cells on the left of item rows.
  function columnMap(headerRow) {
    const cells = Array.from(headerRow.children);
    const map = {};
    cells.forEach((c, i) => {
      const t = text(c).toLowerCase();
      const fromEnd = cells.length - 1 - i;
      if (/weight achieved/.test(t)) map.weight = fromEnd;
      else if (/^points/.test(t)) map.points = fromEnd;
      else if (/^grade$/.test(t)) map.grade = fromEnd;
    });
    return map;
  }

  function parse() {
    const table = findTable();
    if (!table) return null;
    const rows = Array.from(table.querySelectorAll("tr"));
    const map = columnMap(rows[0]);
    const parsed = [];
    let finalGrade = null;

    for (const tr of rows.slice(1)) {
      const cells = Array.from(tr.children);
      if (!cells.length) continue;
      const cellFromEnd = (k) => (k === undefined ? null : cells[cells.length - 1 - k]);
      let indent = 0;
      while (indent < cells.length && !text(cells[indent])) indent++;
      const nameCell = cells[indent];
      const name = text(nameCell?.querySelector("strong, label, a, span") || nameCell);
      if (!name) continue;

      const weightTxt = text(cellFromEnd(map.weight));
      const pointsTxt = text(cellFromEnd(map.points));
      const gradeTxt = text(cellFromEnd(map.grade));

      if (/final (calculated|adjusted) grade/i.test(name)) {
        const pct = gradeTxt.match(/(\d+(?:[.,]\d+)?)\s*%/);
        finalGrade = pct ? num(pct[1]) : null;
        continue;
      }

      let score = null, weight = null, basis = null;
      const w = weightTxt.match(FRACTION), p = pointsTxt.match(FRACTION);
      if (w && w[1] !== "-" && num(w[2]) > 0) { score = (num(w[1]) / num(w[2])) * 100; weight = num(w[2]); basis = "weight"; }
      else if (p && p[1] !== "-" && num(p[2]) > 0) {
        score = (num(p[1]) / num(p[2])) * 100; weight = num(p[2]); basis = "points";
        const g = gradeTxt.match(/(\d+(?:[.,]\d+)?)\s*%/);
        if (g) score = num(g[1]);
      } else continue; // not graded yet

      parsed.push({ name, indent, score: Math.round(score * 100) / 100, weight, basis });
    }

    // A row followed by more-indented rows is a category; its items already carry its weight, so drop it.
    const items = parsed.filter((r, i) => !(parsed[i + 1] && parsed[i + 1].indent > r.indent));
    if (!items.length && finalGrade === null) return null;

    const ou = new URLSearchParams(location.search).get("ou") || location.pathname;
    const course = (document.title || "").replace(/\s*-\s*(Grades|My Grades).*$/i, "").replace(/^Grades\s*-\s*/i, "").trim() || "myCourses course";
    return { ou, course, items, finalGrade, basis: items[0]?.basis || null, updated: Date.now() };
  }

  function showBar(data) {
    let bar = document.getElementById("gradekit-bar");
    if (!bar) {
      bar = document.createElement("div");
      bar.id = "gradekit-bar";
      bar.style.cssText = "position:fixed;right:16px;bottom:16px;z-index:2147483647;background:#1f5eff;color:#fff;font:600 14px/1.4 system-ui,-apple-system,Segoe UI,sans-serif;padding:12px 16px;border-radius:12px;box-shadow:0 8px 24px rgba(0,0,0,.25);max-width:320px";
      document.body.appendChild(bar);
    }
    const counted = data.items.reduce((s, i) => s + i.weight, 0);
    const sum = data.items.reduce((s, i) => s + i.score * i.weight, 0);
    const current = counted ? sum / counted : null;
    const pctLine = data.basis === "weight" ? ` &middot; ${Math.round(counted * 10) / 10}% of the course graded` : "";
    bar.innerHTML = `<div style="opacity:.85;font-size:12px;text-transform:uppercase;letter-spacing:.06em">GradeKit</div>
      <div style="font-size:20px">${current !== null ? current.toFixed(1) + "%" : "–"} so far</div>
      <div style="font-weight:400;font-size:13px">${data.items.length} graded items${pctLine}. Open GradeKit to see what you need on the rest.</div>
      <button type="button" aria-label="Close" style="position:absolute;top:6px;right:8px;background:none;border:0;color:#fff;font-size:18px;cursor:pointer">&times;</button>`;
    bar.querySelector("button").onclick = () => bar.remove();
  }

  let last = "";
  function run() {
    const data = parse();
    if (!data) return;
    const sig = JSON.stringify(data.items) + data.finalGrade;
    if (sig === last) return;
    last = sig;
    store.set({ ["mc:" + data.ou]: data });
    if (data.items.length) showBar(data);
  }

  run();
  // The page can finish rendering after we load; watch for changes for a few seconds.
  const obs = new MutationObserver(() => { clearTimeout(run.t); run.t = setTimeout(run, 300); });
  obs.observe(document.body, { childList: true, subtree: true });
  setTimeout(() => obs.disconnect(), 15000);
  window.__gradekitParse = parse; // for testing
})();
