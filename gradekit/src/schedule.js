// Parses Minerva schedule text (typed, pasted or OCR'd) and builds calendar events.
// Pure functions: works in the browser (window.Schedule) and in Node tests.
(function (root) {
  const DAY_LETTER = { M: "MO", T: "TU", W: "WE", R: "TH", F: "FR", S: "SA", U: "SU" };
  const DOW = ["SU", "MO", "TU", "WE", "TH", "FR", "SA"];
  const MONTHS = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12 };
  const TYPES = ["Lecture", "Tutorial", "Laboratory", "Lab", "Conference", "Seminar", "Studio", "Discussion"];

  // ---------- date helpers (all dates are "YYYY-MM-DD" strings, computed in UTC to avoid DST bugs) ----------
  const toUTC = (s) => { const [y, m, d] = s.split("-").map(Number); return Date.UTC(y, m - 1, d); };
  const fromUTC = (t) => new Date(t).toISOString().slice(0, 10);
  const addDays = (s, n) => fromUTC(toUTC(s) + n * 86400000);
  const dow = (s) => DOW[new Date(toUTC(s)).getUTCDay()];
  const pad = (n) => String(n).padStart(2, "0");

  function to24(h, m, ampm) {
    h = Number(h); m = Number(m);
    if (ampm) { ampm = ampm.toLowerCase(); if (ampm === "pm" && h !== 12) h += 12; if (ampm === "am" && h === 12) h = 0; }
    return pad(h) + ":" + pad(m);
  }

  // ---------- parsing ----------
  // OCR often reads ":" as "." or ";" and "am" as "arn"; normalise the common slips first.
  function clean(text) {
    return text
      .replace(/\r/g, "")
      .replace(/(\d)\s*[.;]\s*(\d{2})\s*(a\s*\.?\s*m|p\s*\.?\s*m|arn|prn)/gi, "$1:$2 $3")
      .replace(/\b(\d{1,2}:\d{2})\s*a\s*\.?\s*m\.?/gi, "$1 am")
      .replace(/\b(\d{1,2}:\d{2})\s*p\s*\.?\s*m\.?/gi, "$1 pm")
      .replace(/\barn\b/gi, "am").replace(/\bprn\b/gi, "pm")
      .replace(/\b(\d{1,2})(\d{2})\s*(am|pm)\b/gi, "$1:$2 $3") // "225pm" -> "2:25 pm"
      .replace(/[—–]/g, "-");
  }

  const RE_TIME12 = /(\d{1,2}):(\d{2})\s*(am|pm)?\s*-\s*(\d{1,2}):(\d{2})\s*(am|pm)?/i;

  // "1:35 pm-2:25" (OCR dropped the last "pm"): fill in the missing am/pm.
  function timeRange(line) {
    const t = line.match(RE_TIME12);
    if (!t || (!t[3] && !t[6])) return null;
    let a = t[3], b = t[6];
    const h1 = Number(t[1]), h2 = Number(t[4]);
    if (!b) b = a.toLowerCase() === "am" && (h2 === 12 || h2 < h1) ? "pm" : a;
    if (!a) a = b.toLowerCase() === "pm" && h1 !== 12 && (h1 > h2 || h2 === 12) ? "am" : b;
    const start = to24(t[1], t[2], a), end = to24(t[4], t[5], b);
    return start < end ? { start, end, index: t.index, length: t[0].length } : null;
  }
  const RE_TIME24 = /\b([01]\d|2[0-3]):?([0-5]\d)\s*-\s*([01]\d|2[0-3]):?([0-5]\d)\b/;
  const RE_DATES = /([A-Za-z]{3})[a-z]*\.?\s+(\d{1,2}),?\s+(\d{4})\s*-\s*([A-Za-z]{3})[a-z]*\.?\s+(\d{1,2}),?\s+(\d{4})/;
  const RE_CODE = /\b([A-Z]{4})\s*-?\s*(\d{3}[A-Z]?\d?)\b(?:\s*-\s*(\d{3}))?/;

  function parseDate(mon, d, y) {
    const m = MONTHS[mon.toLowerCase()];
    return m ? `${y}-${pad(m)}-${pad(d)}` : null;
  }

  function findDays(line, timeIdx, timeEnd) {
    // A days token is 1-5 letters from MTWRFSU, standing alone. Prefer the one closest to the time.
    const re = /(^|[\s|,])([MTWRFSU]{1,5})(?=$|[\s|,])/g;
    let m, best = null;
    while ((m = re.exec(line))) {
      const tok = m[2];
      if (new Set(tok).size !== tok.length) continue; // "MM" is not a days token
      const pos = m.index + m[1].length;
      const dist = pos >= timeEnd ? pos - timeEnd : timeIdx - (pos + tok.length);
      if (dist < 0) continue;
      if (!best || dist < best.dist) best = { tok, pos, dist };
    }
    return best;
  }

  function parseMinerva(text) {
    const lines = clean(text).split("\n").map((l) => l.replace(/\s+/g, " ").trim()).filter(Boolean);
    const meetings = [];
    let course = { code: "", title: "", section: "" };

    for (const line of lines) {
      const code = line.match(RE_CODE);
      const t12 = timeRange(line);
      const t24 = t12 ? null : line.match(RE_TIME24);
      const t = t12 ? { index: t12.index, 0: { length: t12.length } } : t24;

      if (code && !/^(Class|Lecture|Tutorial|Lab)/i.test(line)) {
        const before = line.slice(0, code.index).replace(/[-|\s]+$/, "").trim();
        course = { code: `${code[1]} ${code[2]}`, title: t ? "" : before, section: code[3] || "" };
      }
      if (!t) continue;

      let start, end;
      if (t12) { start = t12.start; end = t12.end; }
      else { start = `${t24[1]}:${t24[2]}`; end = `${t24[3]}:${t24[4]}`; }
      if (start >= end) continue;

      const days = findDays(line, t.index, t.index + t[0].length);
      if (!days) continue;

      const dates = line.match(RE_DATES);
      const type = TYPES.find((ty) => new RegExp("\\b" + ty + "\\b", "i").test(line)) || "";

      // Location: text after the days token up to the date range (Minerva's detail layout).
      let location = "";
      const afterDays = line.slice(days.pos + days.tok.length);
      const stop = afterDays.search(/[A-Za-z]{3}[a-z]*\.?\s+\d{1,2},?\s+\d{4}/);
      if (days.pos > t.index && stop > 0) location = afterDays.slice(0, stop).trim();
      if (/^(TBA|TBD)$/i.test(location)) location = "";

      meetings.push({
        code: course.code,
        title: course.title,
        section: course.section,
        type: type === "Lab" ? "Laboratory" : type,
        days: Array.from(days.tok).map((c) => DAY_LETTER[c]),
        start, end, location,
        from: dates ? parseDate(dates[1], dates[2], dates[3]) : null,
        to: dates ? parseDate(dates[4], dates[5], dates[6]) : null,
      });
    }
    return meetings;
  }


  // ---------- weekly grid (Minerva "Student Schedule by Day and Time") ----------
  // OCR loses columns, so this works from word positions: find the weekday headers,
  // put every word in the column under its header, rebuild each column's lines,
  // then read the class blocks top to bottom.
  const WEEKDAYS = [["mon", "MO"], ["tue", "TU"], ["wed", "WE"], ["thu", "TH"], ["fri", "FR"], ["sat", "SA"], ["sun", "SU"]];

  const DAY_NAMES = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"];
  function lev(a, b) {
    const d = Array.from({ length: a.length + 1 }, (_, i) => [i]);
    for (let j = 1; j <= b.length; j++) d[0][j] = j;
    for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++)
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    return d[a.length][b.length];
  }
  const bestDay = (t) => {
    let best = -1, dist = Infinity;
    DAY_NAMES.forEach((n, i) => { const x = lev(t, n); if (x < dist) { dist = x; best = i; } });
    return dist <= Math.max(2, Math.floor(DAY_NAMES[best].length / 2)) ? best : -1;
  };

  // The header row is the row holding the most weekday-looking words. OCR often garbles a
  // few names ("Tusarday"), so days are assigned by fuzzy match and then by left-to-right order.
  function findHeaders(words) {
    const cands = words.map((w) => ({ w, t: w.text.toLowerCase().replace(/[^a-z]/g, "") }))
      .filter((c) => c.t.length >= 5 && c.t.length <= 12);
    let row = [];
    for (const c of cands) {
      const h = c.w.y1 - c.w.y0;
      const same = cands.filter((o) => Math.abs((o.w.y0 + o.w.y1) / 2 - (c.w.y0 + c.w.y1) / 2) < h * 0.6);
      const score = same.filter((o) => bestDay(o.t) >= 0).length;
      if (score > row.filter((o) => bestDay(o.t) >= 0).length) row = same;
    }
    row = row.sort((a, b) => a.w.x0 - b.w.x0);
    const idx = row.map((c) => bestDay(c.t));
    const anchors = idx.filter((i) => i >= 0).length;
    if (anchors < 3) return null;
    // Keep the order consistent: walk left to right, each column is the next day after the previous one.
    const firstKnown = idx.findIndex((i) => i >= 0);
    let day = idx[firstKnown] - firstKnown;
    const heads = [];
    row.forEach((c, k) => {
      const guess = idx[k];
      const d = guess > day - 1 && guess >= 0 && (guess - day) <= 1 ? guess : day;
      if (d >= 0 && d < 7) heads.push({ day: WEEKDAYS[d][1], x0: c.w.x0, y0: c.w.y0, y1: c.w.y1 });
      day = d + 1;
    });
    return heads.length >= 3 ? heads : null;
  }

  function linesOf(words) {
    const sorted = [...words].sort((a, b) => (a.y0 + a.y1) / 2 - (b.y0 + b.y1) / 2);
    const lines = [];
    for (const w of sorted) {
      const yc = (w.y0 + w.y1) / 2, h = w.y1 - w.y0;
      const line = lines.find((l) => Math.abs(l.yc - yc) < Math.max(h, l.h) * 0.55);
      if (line) { line.words.push(w); line.h = Math.max(line.h, h); }
      else lines.push({ yc, h, words: [w] });
    }
    return lines.sort((a, b) => a.yc - b.yc).map((l) => l.words.sort((a, b) => a.x0 - b.x0).map((w) => w.text).join(" "));
  }

  const RE_GRID_CODE = /\b([A-Z]{4})\s*(\d{3}[A-Z]?\d?)\s*[-–—]\s*(\d{3})\b/;

  function parseGridColumn(lines, day) {
    const blocks = [];
    let cur = null;
    for (const raw of lines) {
      const line = clean(raw).replace(/\s+/g, " ").trim();
      const code = line.match(RE_GRID_CODE);
      if (code) {
        cur = { code: `${code[1]} ${code[2]}`, section: code[3], day, start: null, end: null, loc: [], makeup: false, perWeek: null };
        blocks.push(cur);
        continue;
      }
      if (!cur) continue;
      if (/make\s*-?\s*up/i.test(line)) { cur.makeup = true; continue; }
      const pw = line.match(/\b(\d)\s*times?\b/i);
      if (pw && !cur.start) cur.perWeek = Number(pw[1]);
      const t = timeRange(line);
      if (t && !cur.start) { cur.start = t.start; cur.end = t.end; continue; }
      if (/times?\s+\d|hrs?\s*\/\s*wk|^\d{3,5}\b/i.test(line) && !cur.start) continue; // "3795 1 times 1 hr/wk"
      if (cur.start && line.length > 1) cur.loc.push(line);
    }
    return blocks.filter((b) => b.start && b.start < b.end);
  }

  // words: [{text, x0, y0, x1, y1}] from the OCR engine
  function parseGrid(words) {
    const heads = findHeaders(words);
    if (!heads) return null;
    // Header text sits a little right of the cell text, so each column starts slightly left of its header.
    const gaps = heads.slice(1).map((h, i) => h.x0 - heads[i].x0).sort((a, b) => a - b);
    const gap = gaps.length ? gaps[Math.floor(gaps.length / 2)] : 100;
    const pad = gap * 0.12;
    const headerBottom = Math.max(...heads.map((h) => h.y1));
    const cols = heads.map((h, i) => ({ day: h.day, from: h.x0 - pad, to: heads[i + 1] ? heads[i + 1].x0 - pad : Infinity, words: [] }));
    for (const w of words) {
      if (w.y0 <= headerBottom) continue;
      const xc = w.x0 + Math.min((w.x1 - w.x0) / 2, 12); // left edge matters: cell text is left-aligned
      const col = cols.find((c) => xc >= c.from && xc < c.to);
      if (col) col.words.push(w);
    }
    const all = cols.flatMap((c) => parseGridColumn(linesOf(c.words), c.day));
    // "Make up day" blocks show a weekday running another day's schedule; they aren't regular classes.
    const makeupDays = [...new Set(all.filter((b) => b.makeup).map((b) => b.day))];
    const blocks = all.filter((b) => !b.makeup);

    // Same class on several days -> one meeting with several days.
    const merged = new Map();
    for (const b of blocks) {
      const location = b.loc.join(" ").replace(/\s+/g, " ").trim();
      const key = [b.code, b.section, b.start, b.end].join("|");
      if (!merged.has(key)) merged.set(key, { code: b.code, title: "", section: b.section, type: "", days: [], start: b.start, end: b.end, location, from: null, to: null, perWeek: null });
      const m = merged.get(key);
      if (b.perWeek) m.perWeek = b.perWeek;
      if (!m.days.includes(b.day)) m.days.push(b.day);
      if (location.length > m.location.length) m.location = location;
    }
    // A screenshot of a week with a makeup day hides that weekday's own classes. If a class
    // says it meets N times a week but we only saw it on fewer days, the missing day is the makeup day.
    const order = WEEKDAYS.map((d) => d[1]);
    return [...merged.values()].map((m) => {
      let note = "";
      if (m.perWeek && m.days.length < m.perWeek) {
        const add = makeupDays.filter((d) => !m.days.includes(d)).slice(0, m.perWeek - m.days.length);
        if (add.length) { m.days.push(...add); note = "added"; }
        if (m.days.length < m.perWeek) note = "short";
      }
      const { perWeek, ...rest } = m;
      return { ...rest, note, perWeek, days: m.days.sort((a, b) => order.indexOf(a) - order.indexOf(b)) };
    });
  }

  // ---------- occurrences ----------
  function expandRanges(list) {
    const out = new Map();
    for (const item of list) {
      if (item.date) out.set(item.date, item.why);
      else for (let d = item.from; d <= item.to; d = addDays(d, 1)) out.set(d, item.why);
    }
    return out;
  }

  // Every date this meeting actually happens, respecting breaks and makeup days.
  function occurrences(meeting, term) {
    const off = expandRanges(term.noClasses);
    const makeup = new Map(term.makeup.map((m) => [m.date, m.follows]));
    const from = meeting.from && meeting.from > term.start ? meeting.from : term.start;
    const to = meeting.to && meeting.to < term.end ? meeting.to : term.end;
    const dates = [];
    for (let d = from; d <= to; d = addDays(d, 1)) {
      if (off.has(d)) continue;
      const effective = makeup.has(d) ? makeup.get(d) : dow(d);
      if (meeting.days.includes(effective)) dates.push(d);
    }
    return dates;
  }

  // ---------- iCalendar ----------
  const TZ = "America/Toronto";
  const VTIMEZONE = [
    "BEGIN:VTIMEZONE", `TZID:${TZ}`,
    "BEGIN:DAYLIGHT", "TZOFFSETFROM:-0500", "TZOFFSETTO:-0400", "TZNAME:EDT", "DTSTART:19700308T020000", "RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=2SU", "END:DAYLIGHT",
    "BEGIN:STANDARD", "TZOFFSETFROM:-0400", "TZOFFSETTO:-0500", "TZNAME:EST", "DTSTART:19701101T020000", "RRULE:FREQ=YEARLY;BYMONTH=11;BYDAY=1SU", "END:STANDARD",
    "END:VTIMEZONE",
  ];
  const icsDate = (d, hm) => d.replace(/-/g, "") + "T" + hm.replace(":", "") + "00";
  const icsEsc = (s) => String(s).replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\n/g, "\\n");
  function fold(line) {
    const out = [];
    while (line.length > 74) { out.push(line.slice(0, 74)); line = " " + line.slice(74); }
    out.push(line);
    return out.join("\r\n");
  }

  function eventTitle(m) {
    const t = m.type && !["Lecture", "Class"].includes(m.type) ? ` (${m.type})` : "";
    const sec = m.section && (!m.type || m.type === "Class") ? "-" + m.section : "";
    return (m.code ? m.code + sec : m.title || "Class") + t;
  }

  // One VEVENT per class meeting (simple and reliable across Google, Apple and Outlook).
  function buildIcs(meetings, term, opts = {}) {
    const stamp = new Date().toISOString().replace(/[-:]/g, "").slice(0, 15) + "Z";
    const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//GradeKit//Schedule Export//EN", "CALSCALE:GREGORIAN", "METHOD:PUBLISH",
      `X-WR-CALNAME:${icsEsc(opts.calendarName || term.school + " " + term.label)}`, `X-WR-TIMEZONE:${TZ}`, ...VTIMEZONE];
    let n = 0;
    meetings.forEach((m, i) => {
      for (const d of occurrences(m, term)) {
        n++;
        lines.push("BEGIN:VEVENT",
          `UID:${term.id}-${i}-${d}@gradekit`,
          `DTSTAMP:${stamp}`,
          `DTSTART;TZID=${TZ}:${icsDate(d, m.start)}`,
          `DTEND;TZID=${TZ}:${icsDate(d, m.end)}`,
          `SUMMARY:${icsEsc(eventTitle(m))}`);
        if (m.location) lines.push(`LOCATION:${icsEsc(m.location)}`);
        const desc = [m.title, m.section && "Section " + m.section, m.type].filter(Boolean).join(" · ");
        if (desc) lines.push(`DESCRIPTION:${icsEsc(desc)}`);
        lines.push("END:VEVENT");
      }
    });
    lines.push("END:VCALENDAR");
    return { ics: lines.map(fold).join("\r\n") + "\r\n", count: n };
  }

  // Events in Google Calendar API format (for the optional direct "Add to Google Calendar" button).
  function googleEvents(meetings, term) {
    const out = [];
    for (const m of meetings) for (const d of occurrences(m, term)) {
      out.push({
        summary: eventTitle(m),
        location: m.location || undefined,
        description: [m.title, m.section && "Section " + m.section, m.type].filter(Boolean).join(" · ") || undefined,
        start: { dateTime: `${d}T${m.start}:00`, timeZone: TZ },
        end: { dateTime: `${d}T${m.end}:00`, timeZone: TZ },
      });
    }
    return out;
  }

  const Schedule = { parseMinerva, parseGrid, occurrences, buildIcs, googleEvents, addDays, dow };
  if (typeof module !== "undefined" && module.exports) module.exports = Schedule;
  else root.Schedule = Schedule;
})(typeof window !== "undefined" ? window : globalThis);
