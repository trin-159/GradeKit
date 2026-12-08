/* global Schedule, TERMS, Tesseract, google */
// UI for the "class schedule to Google Calendar" page (McGill Minerva and other schools).
(function () {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));
  if (!$("#sched-app")) return;

  const cfg = JSON.parse($("#sched-config").textContent);
  const DAYS = [["MO", "M"], ["TU", "T"], ["WE", "W"], ["TH", "R"], ["FR", "F"], ["SA", "S"]];
  const rows = $("#sched-rows");
  const status = $("#sched-status");

  // ---------- term picker ----------
  const termSel = $("#sched-term");
  const custom = $("#sched-custom");
  const store = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} } };
  TERMS.forEach((t, i) => termSel.insertAdjacentHTML("beforeend", `<option value="${i}">${t.school} ${t.label}</option>`));
  termSel.insertAdjacentHTML("beforeend", `<option value="custom">Another school: enter your term dates</option>`);
  // Default: the last choice, else the first listed term that hasn't ended yet.
  const today = new Date().toISOString().slice(0, 10);
  const next = TERMS.findIndex((t) => t.end >= today);
  const saved = store.get("sched-term");
  termSel.value = saved === "custom" || (saved !== null && TERMS[Number(saved)] && TERMS[Number(saved)].end >= today) ? String(saved) : String(next >= 0 ? next : TERMS.length - 1);

  const cf = (id) => $("#" + id);
  const savedCustom = store.get("sched-custom") || {};
  ["c-school", "c-prov", "c-start", "c-end", "c-bfrom", "c-bto"].forEach((id) => { if (savedCustom[id]) cf(id).value = savedCustom[id]; });
  function customOk() { return cf("c-start").value && cf("c-end").value && cf("c-start").value < cf("c-end").value; }
  function term() {
    if (termSel.value !== "custom") return TERMS[Number(termSel.value)];
    if (!customOk()) return null;
    return Schedule.customTerm({ school: cf("c-school").value.trim() || "My school", province: cf("c-prov").value, start: cf("c-start").value, end: cf("c-end").value, breakFrom: cf("c-bfrom").value, breakTo: cf("c-bto").value });
  }

  function renderBreaks() {
    custom.hidden = termSel.value !== "custom";
    const t = term();
    if (!t) { $("#sched-breaks").innerHTML = "<li>Enter your first and last day of classes.</li>"; $("#sched-term-source").innerHTML = ""; return; }
    const items = [
      `Classes run ${fmtDate(t.start)} – ${fmtDate(t.end)}`,
      ...t.noClasses.map((n) => (n.date ? fmtDate(n.date) : `${fmtDate(n.from)} – ${fmtDate(n.to)}`) + `: no classes (${n.why})`),
      ...t.makeup.map((m) => `${fmtDate(m.date)}: ${m.why}`),
    ];
    $("#sched-breaks").innerHTML = items.map((x) => `<li>${x}</li>`).join("");
    $("#sched-term-source").innerHTML = t.source
      ? `Dates from <a href="${t.source}" rel="nofollow noopener" target="_blank">${t.school}'s official calendar</a>. Your faculty may have exceptions.`
      : "Statutory holidays for your province are skipped automatically. Add any other days off by deleting those events afterwards.";
  }
  function fmtDate(d) {
    return new Date(d + "T12:00:00").toLocaleDateString("en-CA", { weekday: "short", month: "short", day: "numeric" });
  }
  termSel.addEventListener("change", () => { store.set("sched-term", termSel.value); renderBreaks(); update(); });
  custom.addEventListener("input", () => {
    const v = {}; ["c-school", "c-prov", "c-start", "c-end", "c-bfrom", "c-bto"].forEach((id) => (v[id] = cf(id).value));
    store.set("sched-custom", v); renderBreaks(); update();
  });
  renderBreaks();

  // ---------- review table ----------
  function esc(s) { return String(s ?? "").replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;"); }
  function addRow(m = {}) {
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td><input class="code" value="${esc(m.code ? m.code + (m.section ? "-" + m.section : "") : "")}" placeholder="COMP 202" aria-label="Course"></td>
      <td><select class="type" aria-label="Type">${["Class", "Lecture", "Tutorial", "Laboratory", "Conference", "Seminar"].map((t) => `<option ${t === (m.type || "Class") ? "selected" : ""}>${t}</option>`).join("")}</select></td>
      <td class="days">${DAYS.map(([k, l]) => `<label class="day"><input type="checkbox" value="${k}" ${m.days && m.days.includes(k) ? "checked" : ""}><span>${l}</span></label>`).join("")}</td>
      <td><input class="start" type="time" value="${esc(m.start)}" aria-label="Start time"></td>
      <td><input class="end" type="time" value="${esc(m.end)}" aria-label="End time"></td>
      <td><input class="loc" value="${esc(m.location)}" placeholder="Room" aria-label="Location"></td>
      <td><button type="button" class="icon-btn remove" aria-label="Remove">×</button></td>`;
    tr.dataset.title = m.title || ""; tr.dataset.section = ""; // section is shown in the course box
    if (m.section) tr.dataset.sectionLabel = "Section " + m.section;
    if (m.note) tr.classList.add("check-row");
    tr.dataset.from = m.from || ""; tr.dataset.to = m.to || "";
    rows.appendChild(tr);
  }
  function readRows() {
    return $$("tr", rows).map((tr) => ({
      code: $(".code", tr).value.trim(), type: $(".type", tr).value,
      days: $$(".days input:checked", tr).map((c) => c.value),
      start: $(".start", tr).value, end: $(".end", tr).value, location: $(".loc", tr).value.trim(),
      title: tr.dataset.title, section: tr.dataset.section, from: tr.dataset.from || null, to: tr.dataset.to || null,
    })).filter((m) => m.days.length && m.start && m.end && m.start < m.end);
  }
  function update() {
    const ms = readRows();
    const t = term();
    const { count } = t ? Schedule.buildIcs(ms, t) : { count: 0 };
    $("#sched-count").textContent = !t ? "Pick your term above." : count ? `${count} classes will be added to your calendar.` : "Add at least one class with days and times.";
    $$(".export-btn").forEach((b) => (b.disabled = !count));
    $("#sched-review").hidden = !$$("tr", rows).length;
  }
  rows.addEventListener("input", update);
  rows.addEventListener("change", update);
  rows.addEventListener("click", (e) => { if (e.target.classList.contains("remove")) { e.target.closest("tr").remove(); update(); } });
  $("#sched-add").addEventListener("click", () => { addRow(); update(); $("#sched-review").hidden = false; });

  function loadMeetings(ms, source) {
    rows.innerHTML = "";
    ms.forEach(addRow);
    $("#sched-review").hidden = false;
    update();
    const added = ms.filter((m) => m.note === "added").map((m) => m.code + (m.section ? "-" + m.section : ""));
    const short = ms.filter((m) => m.note === "short").map((m) => m.code + (m.section ? "-" + m.section : ""));
    let extra = "";
    if (added.length) extra += ` This week has a makeup day, which hides some regular classes, so we filled in the missing day for ${added.join(", ")}.`;
    if (short.length) extra += ` ${short.join(", ")} meet${short.length > 1 ? "" : "s"} more often than we could see. Tick the missing days.`;
    if (added.length || short.length) extra += " Highlighted rows are worth a second look.";
    status.textContent = ms.length
      ? `Found ${ms.length} class${ms.length > 1 ? "es" : ""} from your ${source}. Check them below, then export.${extra}`
      : `Couldn't find any classes in that ${source}. Try a screenshot of your weekly schedule that includes the day names, paste the schedule as text, or add your classes by hand below.`;
    if (ms.length) $("#sched-review").scrollIntoView({ behavior: "smooth", block: "start" });
  }

  // ---------- paste text ----------
  $("#sched-parse").addEventListener("click", () => loadMeetings(Schedule.parseText($("#sched-text").value), "text"));

  // ---------- screenshot OCR (runs entirely in the browser) ----------
  let tessLoading = null;
  function loadTesseract() {
    if (window.Tesseract) return Promise.resolve();
    if (!tessLoading) tessLoading = new Promise((res, rej) => {
      const s = document.createElement("script");
      s.src = "https://cdn.jsdelivr.net/npm/tesseract.js@7/dist/tesseract.min.js";
      s.onload = res; s.onerror = () => rej(new Error("Couldn't load the text reader. Check your connection."));
      document.head.appendChild(s);
    });
    return tessLoading;
  }

  // Upscale so text is ~30px tall, convert to black/white and erase table grid lines:
  // bordered timetables (Minerva, ACORN and others) confuse OCR otherwise.
  function preprocess(img) {
    // 1. Estimate text height from the 90th-percentile vertical stroke length at original size.
    const c0 = document.createElement("canvas");
    c0.width = img.width; c0.height = img.height;
    const x0 = c0.getContext("2d", { willReadFrequently: true });
    x0.drawImage(img, 0, 0);
    const d0 = x0.getImageData(0, 0, img.width, img.height).data;
    const isDark = (i) => 0.299 * d0[i * 4] + 0.587 * d0[i * 4 + 1] + 0.114 * d0[i * 4 + 2] < 170;
    const runs = [];
    for (let x = 0; x < img.width; x += 2) {
      let len = 0;
      for (let y = 0; y <= img.height; y++) {
        if (y < img.height && isDark(y * img.width + x)) len++;
        else { if (len >= 3) runs.push(len); len = 0; }
      }
    }
    runs.sort((a, b) => a - b);
    const stroke = runs.length ? runs[Math.floor(runs.length * 0.9)] : 11;
    const scale = Math.min(4, Math.max(1, 32 / stroke));

    // 2. Upscale and threshold.
    const c = document.createElement("canvas");
    c.width = Math.round(img.width * scale); c.height = Math.round(img.height * scale);
    const ctx = c.getContext("2d", { willReadFrequently: true });
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(img, 0, 0, c.width, c.height);
    const id = ctx.getImageData(0, 0, c.width, c.height), px = id.data, W = c.width, H = c.height;
    const dark = new Uint8Array(W * H);
    for (let i = 0; i < W * H; i++) dark[i] = 0.299 * px[i * 4] + 0.587 * px[i * 4 + 1] + 0.114 * px[i * 4 + 2] < 170 ? 1 : 0;

    // 3. Erase long straight runs (table borders). Text strokes are ~30px now; borders are much longer.
    const erase = new Uint8Array(W * H);
    const minH = 75, minV = 70;
    for (let y = 0; y < H; y++) for (let x = 0; x < W;) {
      if (!dark[y * W + x]) { x++; continue; }
      let k = x; while (k < W && dark[y * W + k]) k++;
      if (k - x >= minH) for (let j = x; j < k; j++) erase[y * W + j] = 1;
      x = k;
    }
    for (let x = 0; x < W; x++) for (let y = 0; y < H;) {
      if (!dark[y * W + x]) { y++; continue; }
      let k = y; while (k < H && dark[k * W + x]) k++;
      if (k - y >= minV) for (let j = y; j < k; j++) erase[j * W + x] = 1;
      y = k;
    }
    for (let i = 0; i < W * H; i++) {
      const v = dark[i] && !erase[i] ? 0 : 255;
      px[i * 4] = px[i * 4 + 1] = px[i * 4 + 2] = v; px[i * 4 + 3] = 255;
    }
    ctx.putImageData(id, 0, 0);
    return c;
  }
  window.GKPreprocess = preprocess; // exposed for testing

  async function handleImage(file) {
    if (!file || !file.type.startsWith("image/")) return;
    const url = URL.createObjectURL(file);
    $("#sched-preview").src = url; $("#sched-preview").hidden = false;
    status.textContent = "Reading your screenshot… (this stays on your device)";
    try {
      const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
      await loadTesseract();
      const worker = await Tesseract.createWorker("eng", 1, {
        logger: (m) => { if (m.status === "recognizing text") status.textContent = `Reading your screenshot… ${Math.round(m.progress * 100)}%`; },
      });
      await worker.setParameters({ preserve_interword_spaces: "1", tessedit_pageseg_mode: "6" });
      const { data } = await worker.recognize(preprocess(img), {}, { text: true, blocks: true });
      await worker.terminate();
      $("#sched-text").value = data.text;
      // Weekly grid screenshots need word positions (which column = which day); list views read as text.
      const words = [];
      for (const b of data.blocks || []) for (const p of b.paragraphs || []) for (const l of p.lines || []) for (const w of l.words || []) words.push({ text: w.text, ...w.bbox });
      const grid = Schedule.parseGrid(words);
      loadMeetings(grid && grid.length ? grid : Schedule.parseText(data.text), "screenshot");
    } catch (e) {
      status.textContent = "Something went wrong reading the image: " + e.message;
    }
  }
  const drop = $("#sched-drop");
  $("#sched-file").addEventListener("change", (e) => handleImage(e.target.files[0]));
  drop.addEventListener("click", () => $("#sched-file").click());
  drop.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); $("#sched-file").click(); } });
  drop.addEventListener("dragover", (e) => { e.preventDefault(); drop.classList.add("over"); });
  drop.addEventListener("dragleave", () => drop.classList.remove("over"));
  drop.addEventListener("drop", (e) => { e.preventDefault(); drop.classList.remove("over"); handleImage(e.dataTransfer.files[0]); });
  document.addEventListener("paste", (e) => {
    const item = Array.from(e.clipboardData?.items || []).find((i) => i.type.startsWith("image/"));
    if (item) { e.preventDefault(); handleImage(item.getAsFile()); }
  });

  // ---------- export: .ics download ----------
  $("#sched-ics").addEventListener("click", () => {
    const t = term();
    if (!t) return;
    const { ics } = Schedule.buildIcs(readRows(), t);
    const blob = new Blob([ics], { type: "text/calendar;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `${t.school}-${t.label}-classes.ics`.replace(/\s+/g, "-");
    document.body.appendChild(a); a.click(); a.remove();
    $("#sched-import-help").hidden = false;
  });

  // ---------- export: direct to Google Calendar (only when a Google OAuth client ID is configured) ----------
  const gBtn = $("#sched-google");
  if (cfg.googleClientId) {
    gBtn.hidden = false;
    gBtn.addEventListener("click", async () => {
      if (!term()) return;
      const events = Schedule.googleEvents(readRows(), term());
      if (!events.length) return;
      if (!window.google?.accounts?.oauth2) {
        await new Promise((res) => { const s = document.createElement("script"); s.src = "https://accounts.google.com/gsi/client"; s.onload = res; document.head.appendChild(s); });
      }
      const client = google.accounts.oauth2.initTokenClient({
        client_id: cfg.googleClientId,
        scope: "https://www.googleapis.com/auth/calendar.events",
        callback: async (resp) => {
          if (resp.error) { status.textContent = "Google sign-in was cancelled."; return; }
          let done = 0, failed = 0;
          const tag = term().id;
          for (const ev of events) {
            ev.extendedProperties = { private: { gradekit: tag } };
            const r = await fetch("https://www.googleapis.com/calendar/v3/calendars/primary/events", {
              method: "POST", headers: { Authorization: "Bearer " + resp.access_token, "Content-Type": "application/json" }, body: JSON.stringify(ev),
            });
            r.ok ? done++ : failed++;
            gBtn.textContent = `Adding… ${done}/${events.length}`;
          }
          gBtn.textContent = "Add to Google Calendar";
          status.textContent = failed ? `Added ${done} classes; ${failed} failed. Try the .ics download instead.` : `Done! Added ${done} classes to your Google Calendar.`;
        },
      });
      client.requestAccessToken();
    });
  }

  update();
})();
