// McGill term dates used by the schedule-to-calendar tool.
// Source: https://www.mcgill.ca/importantdates/node/7874 (Key Academic Dates approved by Senate, March 2026).
// Update every year. Dates are YYYY-MM-DD. Weekday codes: MO TU WE TH FR.
//
// noClasses: days when regular classes do not run (holidays, reading breaks, closures, and makeup days themselves).
// makeup: days that run another weekday's schedule instead of their own.

const TERMS = [
  {
    id: "mcgill-fall-2026",
    school: "McGill",
    label: "Fall 2026",
    start: "2026-08-31",
    end: "2026-12-04",
    noClasses: [
      { date: "2026-09-07", why: "Labour Day" },
      { date: "2026-10-05", why: "Quebec provincial election" },
      { from: "2026-10-09", to: "2026-10-14", why: "Fall Reading Break (includes Thanksgiving, Oct 12)" },
    ],
    makeup: [{ date: "2026-12-03", follows: "MO", why: "Makeup day: Monday schedule" }],
  },
  {
    id: "mcgill-winter-2027",
    school: "McGill",
    label: "Winter 2027",
    start: "2027-01-05",
    end: "2027-04-14",
    noClasses: [
      { from: "2027-03-01", to: "2027-03-05", why: "Winter Reading Break" },
      { date: "2027-03-26", why: "Good Friday" },
      { date: "2027-03-29", why: "Easter Monday" },
    ],
    makeup: [
      { date: "2027-04-13", follows: "FR", why: "Makeup day: Friday schedule" },
      { date: "2027-04-14", follows: "MO", why: "Makeup day: Monday schedule" },
    ],
  },
];

if (typeof module !== "undefined") module.exports = { TERMS };
