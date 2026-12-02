const assert = require("assert");
const S = require("../src/schedule");
const { TERMS } = require("../src/terms");
const fall = TERMS[0], winter = TERMS[1];

// Minerva "Student Detail Schedule" style (copied text)
const detail = `
Foundations of Programming - COMP 202 - 001
Associated Term: Fall 2026
CRN: 1234
Credits: 3.000
Scheduled Meeting Times
Type Time Days Where Date Range Schedule Type Instructors
Class 8:35 am - 9:55 am TR LEACOCK 132 Aug 31, 2026 - Dec 04, 2026 Lecture Jane Doe (P)
Calculus 1 - MATH 140 - 002
Class 10:35 am - 11:25 am MWF BURNSIDE 1B23 Aug 31, 2026 - Dec 04, 2026 Lecture John Roe (P)
Class 1:35 pm - 2:25 pm F BURNSIDE 1B24 Sep 08, 2026 - Dec 04, 2026 Tutorial TBA
`;
let m = S.parseMinerva(detail);
assert.equal(m.length, 3, JSON.stringify(m, null, 1));
assert.deepEqual(m[0].days, ["TU", "TH"]); assert.equal(m[0].start, "08:35"); assert.equal(m[0].end, "09:55");
assert.equal(m[0].code, "COMP 202"); assert.equal(m[0].title, "Foundations of Programming"); assert.equal(m[0].location, "LEACOCK 132");
assert.equal(m[1].code, "MATH 140"); assert.deepEqual(m[1].days, ["MO", "WE", "FR"]);
assert.equal(m[2].type, "Tutorial"); assert.equal(m[2].start, "13:35"); assert.equal(m[2].from, "2026-09-08");

// OCR-style slips: "8.35 arn", en dashes, spacing
m = S.parseMinerva("Intro Psych - PSYC 100 - 001\nClass 2.35 prn – 3.55 prn  TR  ARTS W-215  Aug 31, 2026 – Dec 04, 2026  Lecture");
assert.equal(m.length, 1); assert.equal(m[0].start, "14:35"); assert.deepEqual(m[0].days, ["TU", "TH"]);

// OCR dropped a colon
m = S.parseMinerva("Calculus 1 - MATH 140 -\nClass 1:35 pm-225pm F      BURNSIDE 1B24 Sep 08, 2026 - Dec 04, 2026 Tutorial           TBA");
assert.equal(m.length, 1); assert.equal(m[0].end, "14:25"); assert.equal(m[0].code, "MATH 140");

// Concise / 24h style row
m = S.parseMinerva("1234 COMP 250 001 Intro to Computer Science Downtown 3.000 MWF 1035-1125 TROTTIER 0100");
assert.equal(m.length, 1); assert.equal(m[0].code, "COMP 250"); assert.equal(m[0].start, "10:35");

// Occurrences respect breaks and makeup days
const mon = { days: ["MO"], start: "10:00", end: "11:00" };
let occ = S.occurrences(mon, fall);
assert.ok(!occ.includes("2026-09-07"), "Labour Day");
assert.ok(!occ.includes("2026-10-05"), "election");
assert.ok(!occ.includes("2026-10-12"), "Thanksgiving");
assert.ok(occ.includes("2026-12-03"), "Dec 3 makeup follows Monday");
assert.ok(occ.includes("2026-08-31"));
const thu = { days: ["TH"], start: "10:00", end: "11:00" };
occ = S.occurrences(thu, fall);
assert.ok(!occ.includes("2026-12-03"), "Thursday class replaced on makeup day");
assert.ok(!occ.includes("2026-10-15") === false); // Oct 15 Thursday after break has class
const fri = { days: ["FR"], start: "9:00", end: "10:00" };
occ = S.occurrences(fri, winter);
assert.ok(!occ.includes("2027-03-05") && !occ.includes("2027-03-26"));
assert.ok(occ.includes("2027-04-13"), "Apr 13 follows Friday");
const tue = { days: ["TU"], start: "9:00", end: "10:00" };
occ = S.occurrences(tue, winter);
assert.ok(occ.includes("2027-01-05") && !occ.includes("2027-04-13"));
const wed = { days: ["WE"], start: "9:00", end: "10:00" };
assert.ok(!S.occurrences(wed, winter).includes("2027-04-14"));
assert.ok(S.occurrences(mon, winter).includes("2027-04-14"));

// ICS output
const { ics, count } = S.buildIcs(S.parseMinerva(detail), fall);
assert.ok(ics.startsWith("BEGIN:VCALENDAR") && ics.trim().endsWith("END:VCALENDAR"));
assert.equal((ics.match(/BEGIN:VEVENT/g) || []).length, count);
assert.ok(ics.split("\r\n").every((l) => l.length <= 75));
console.log("All schedule tests passed. Fall sample produces", count, "events");
require("fs").writeFileSync("/tmp/sample.ics", ics);

// Weekly grid: OCR word boxes from a real Minerva weekly screenshot (week with a Thursday makeup day).
// The fixture holds a real student's schedule, so it is kept out of the public repo; the test skips without it.
const fixture = require("path").join(__dirname, "fixtures/minerva-grid-words.json");
if (!require("fs").existsSync(fixture)) { console.log("Grid fixture not present; skipping grid test"); process.exit(0); }
const gridWords = require(fixture);
const g = S.parseGrid(gridWords);
const byCode = Object.fromEntries(g.map((m) => [m.code + "-" + m.section, m]));
assert.equal(g.length, 6);
assert.deepEqual(byCode["MATH 133-001"].days, ["MO", "WE", "FR"]);
assert.deepEqual(byCode["MATH 141-002"].days, ["MO", "WE", "FR"]);
assert.deepEqual(byCode["COMP 250-001"].days, ["TU", "TH"]); // Thursday filled in from "2 times" + makeup day
assert.equal(byCode["COMP 250-001"].note, "added");
assert.deepEqual(byCode["MATH 240-001"].days, ["TU", "TH"]);
assert.equal(byCode["MATH 141-008"].start, "10:35");
assert.equal(byCode["MATH 133-012"].end, "12:25");
console.log("Grid parser tests passed");
