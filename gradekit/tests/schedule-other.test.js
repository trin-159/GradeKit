// Schedules from schools that don't use Minerva, plus custom terms and time zones.
const assert = require("assert");
const S = require("../src/schedule.js");
const { TERMS } = require("../src/terms.js");

// U of T ACORN (copied list view)
let m = S.parseText(`CSC108H1 - Introduction to Computer Programming
LEC0101 Monday 10:00 AM - 11:00 AM BA 1130
LEC0101 Wednesday 10:00 AM - 11:00 AM BA 1130
TUT0201 Friday 2:00 PM - 3:00 PM
MAT137Y1 Calculus with Proofs
LEC0301 Tuesday Thursday 1:00 PM - 2:00 PM`);
assert.strictEqual(m.length, 4, "ACORN meetings");
assert.strictEqual(m[0].code, "CSC 108H1");
assert.deepStrictEqual(m[0].days, ["MO"]);
assert.strictEqual(m[2].type, "Tutorial");
assert.deepStrictEqual(m[3].days, ["TU", "TH"]);
assert.strictEqual(m[3].code, "MAT 137Y1");
assert.strictEqual(m[3].start, "13:00");

// Waterloo Quest (list view)
m = S.parseText(`CS 135 - Designing Functional Programs
Class Nbr Section Component Days & Times Room Instructor
5512 001 LEC TTh 10:00AM - 11:20AM MC 2065 Jane Smith
5530 101 TUT F 2:30PM - 3:20PM MC 4045
MATH 135 - Algebra for Honours Mathematics
6011 002 LEC MWF 8:30AM - 9:20AM RCH 101`);
assert.strictEqual(m.length, 3, "Quest meetings");
assert.deepStrictEqual(m[0].days, ["TU", "TH"]);
assert.strictEqual(m[0].code, "CS 135");
assert.deepStrictEqual(m[1].days, ["FR"]);
assert.deepStrictEqual(m[2].days, ["MO", "WE", "FR"]);
assert.strictEqual(m[2].code, "MATH 135");

// UBC Workday
m = S.parseText(`CPSC_V 110-101 - Computation, Programs, and Programming | Lecture | Mon Wed Fri | 10:00 a.m. - 11:00 a.m.
MATH_V 100-103 - Differential Calculus | Lecture | Tue Thu | 9:30 a.m. - 11:00 a.m.`);
assert.strictEqual(m.length, 2, "Workday meetings");
assert.strictEqual(m[0].code, "CPSC 110");
assert.strictEqual(m[0].section, "101");
assert.deepStrictEqual(m[0].days, ["MO", "WE", "FR"]);
assert.strictEqual(m[1].end, "11:00");

// Concordia, 24-hour style times
m = S.parseText(`COMP 248 - Object-Oriented Programming I
Lecture AA MoWe 13:15 - 14:30 H 110`);
assert.strictEqual(m.length, 1);
assert.deepStrictEqual(m[0].days, ["MO", "WE"]);
assert.strictEqual(m[0].start, "13:15");

// Minerva text still goes through the Minerva reader
const minerva = S.parseText(`Software Design - COMP 303 - 001
Class 10:05 am - 11:25 am TR TROTTIER 0100 Jan 05, 2027 - Apr 14, 2027 Lecture`);
assert.strictEqual(minerva[0].code, "COMP 303");
assert.deepStrictEqual(minerva[0].days, ["TU", "TH"]);

// Easter and holidays
assert.strictEqual(S.easter(2027), "2027-03-28");
const h = S.statHolidays("ON", "2027-01-05", "2027-04-20").map((x) => x.date);
assert.deepStrictEqual(h, ["2027-02-15", "2027-03-26"]);
const q = S.statHolidays("QC", "2027-01-05", "2027-04-20").map((x) => x.why);
assert.ok(q.includes("Easter Monday") && !q.includes("Family Day"));

// Custom term: Alberta, reading week, Mountain time
const t = S.customTerm({ school: "U of A", province: "AB", start: "2027-01-06", end: "2027-04-09", breakFrom: "2027-02-15", breakTo: "2027-02-19" });
assert.strictEqual(t.tz, "America/Edmonton");
const occ = S.occurrences({ days: ["MO"], start: "10:00", end: "11:00" }, t);
assert.ok(!occ.includes("2027-02-15") && occ.includes("2027-02-22"));
const ics = S.buildIcs([{ code: "MATH 100", days: ["MO"], start: "10:00", end: "11:00" }], t).ics;
assert.ok(ics.includes("TZID:America/Edmonton") && ics.includes("TZOFFSETTO:-0700"));

// Makeup day that follows two weekdays (Concordia April 13 runs Friday and Saturday classes)
const con = TERMS.find((x) => x.id === "concordia-winter-2027");
const sat = S.occurrences({ days: ["SA"], start: "09:00", end: "12:00" }, con);
assert.ok(sat.includes("2027-04-13") && !sat.includes("2027-03-27"));
// Waterloo April 12 runs Friday classes, not Monday ones
const wat = TERMS.find((x) => x.id === "waterloo-winter-2027");
assert.ok(!S.occurrences({ days: ["MO"], start: "09:00", end: "10:00" }, wat).includes("2027-04-12"));
assert.ok(S.occurrences({ days: ["FR"], start: "09:00", end: "10:00" }, wat).includes("2027-04-12"));
// UBC events are in Pacific time
assert.ok(S.buildIcs([{ code: "CPSC 110", days: ["MO"], start: "10:00", end: "11:00" }], TERMS.find((x) => x.id === "ubc-winter-2027")).ics.includes("DTSTART;TZID=America/Vancouver"));

// Weekly grid with 3-letter headers and no section numbers (ACORN-style)
const W = (text, x0, y0) => ({ text, x0, y0, x1: x0 + text.length * 9, y1: y0 + 14 });
const words = [W("MON", 100, 10), W("TUE", 300, 10), W("WED", 500, 10), W("THU", 700, 10), W("FRI", 900, 10),
  W("CSC108H1", 100, 60), W("LEC0101", 100, 78), W("10:00", 100, 96), W("-", 150, 96), W("11:00", 165, 96),
  W("CSC108H1", 500, 60), W("LEC0101", 500, 78), W("10:00", 500, 96), W("-", 550, 96), W("11:00", 565, 96),
  W("MAT137Y1", 300, 160), W("1:00", 300, 178), W("-", 340, 178), W("2:00", 355, 178)];
const g = S.parseGrid(words);
assert.strictEqual(g.length, 2, "grid classes");
const csc = g.find((x) => x.code === "CSC 108H1");
assert.deepStrictEqual(csc.days, ["MO", "WE"]);
assert.strictEqual(csc.section, "LEC0101");
const mat = g.find((x) => x.code === "MAT 137Y1");
assert.strictEqual(mat.start, "13:00");

console.log("Other-school schedule tests passed");
