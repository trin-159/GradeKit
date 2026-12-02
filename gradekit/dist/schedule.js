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

  const RE_TIME12 = /(\d{1,2}):(\d{2})\s*(am|pm)\s*-\s*(\d{1,2}):(\d{2})\s*(am|pm)/i;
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
      const t12 = line.match(RE_TIME12);
      const t24 = t12 ? null : line.match(RE_TIME24);
      const t = t12 || t24;

      if (code && !/^(Class|Lecture|Tutorial|Lab)/i.test(line)) {
        const before = line.slice(0, code.index).replace(/[-|\s]+$/, "").trim();
        course = { code: `${code[1]} ${code[2]}`, title: t ? "" : before, section: code[3] || "" };
      }
      if (!t) continue;

      let start, end;
      if (t12) { start = to24(t12[1], t12[2], t12[3]); end = to24(t12[4], t12[5], t12[6]); }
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
    const t = m.type && m.type !== "Lecture" ? ` (${m.type})` : "";
    return (m.code || m.title || "Class") + t;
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

  const Schedule = { parseMinerva, occurrences, buildIcs, googleEvents, addDays, dow };
  if (typeof module !== "undefined" && module.exports) module.exports = Schedule;
  else root.Schedule = Schedule;
})(typeof window !== "undefined" ? window : globalThis);
