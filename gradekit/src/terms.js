// Term dates used by the schedule-to-calendar tool. Each term lists its own source.
// Any school not listed here uses the "enter your own dates" option on the page.
// Update every year. Dates are YYYY-MM-DD. Weekday codes: MO TU WE TH FR.
//
// noClasses: days when regular classes do not run (holidays, reading breaks, closures, and makeup days themselves).
// makeup: days that run another weekday's schedule instead of their own (follows can be one code or a list).
// tz: the IANA time zone the classes happen in.

const TERMS = [
  {
    id: "mcgill-fall-2026",
    school: "McGill",
    label: "Fall 2026",
    tz: "America/Toronto",
    source: "https://www.mcgill.ca/importantdates/node/7874",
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
    tz: "America/Toronto",
    source: "https://www.mcgill.ca/importantdates/node/7874",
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
  {
    id: "uoft-winter-2027",
    school: "U of T",
    label: "Winter 2027 (St. George, Arts & Science)",
    tz: "America/Toronto",
    source: "https://ischool.calendar.utoronto.ca/sessional-dates",
    start: "2027-01-11",
    end: "2027-04-12",
    noClasses: [
      { from: "2027-02-15", to: "2027-02-19", why: "Reading Week (includes Family Day, Feb 15)" },
      { date: "2027-03-26", why: "Good Friday" },
    ],
    makeup: [{ date: "2027-04-12", follows: "FR", why: "Friday classes meet instead of Monday's (makes up Good Friday)" }],
  },
  {
    id: "concordia-winter-2027",
    school: "Concordia",
    label: "Winter 2027",
    tz: "America/Toronto",
    source: "https://www.concordia.ca/students/undergraduate/undergraduate-academic-dates.html",
    start: "2027-01-11",
    end: "2027-04-13",
    noClasses: [
      { from: "2027-03-01", to: "2027-03-07", why: "Reading week" },
      { from: "2027-03-26", to: "2027-03-29", why: "Easter holidays, university closed" },
    ],
    makeup: [{ date: "2027-04-13", follows: ["FR", "SA"], why: "Make-up day for March 26 and 27 classes" }],
  },
  {
    id: "ubc-winter-2027",
    school: "UBC",
    label: "Winter 2027 Term 2 (Vancouver)",
    tz: "America/Vancouver",
    source: "https://vancouver.calendar.ubc.ca/dates-and-deadlines",
    start: "2027-01-05",
    end: "2027-04-12",
    noClasses: [
      { from: "2027-02-15", to: "2027-02-19", why: "Midterm break (includes Family Day, Feb 15)" },
      { date: "2027-03-26", why: "Good Friday" },
      { date: "2027-03-29", why: "Easter Monday" },
    ],
    makeup: [],
  },
  {
    id: "waterloo-winter-2027",
    school: "Waterloo",
    label: "Winter 2027",
    tz: "America/Toronto",
    source: "https://uwaterloo.ca/important-dates/undergraduate",
    start: "2027-01-11",
    end: "2027-04-12",
    noClasses: [
      { from: "2027-02-15", to: "2027-02-19", why: "Reading Week (includes Family Day, Feb 15)" },
      { date: "2027-03-26", why: "Good Friday" },
    ],
    makeup: [{ date: "2027-04-12", follows: "FR", why: "Friday schedule (makes up Good Friday)" }],
  },
];if (typeof module !== "undefined") module.exports = { TERMS };
