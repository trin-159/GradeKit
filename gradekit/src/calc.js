// Pure calculation functions. Used in the browser (window.Calc) and in tests (require).
(function (root) {
  function letterFromPercent(scale, pct) {
    if (pct === null || pct === undefined || isNaN(pct)) return null;
    const p = Number(pct);
    for (const row of scale) {
      const [, , min] = row;
      if (min === null) return null;
      if (p >= min) return row;
    }
    return scale[scale.length - 1];
  }

  function pointsForLetter(scale, letter) {
    const row = scale.find((r) => r[0] === letter);
    return row ? row[1] : null;
  }

  function truncate2(x) {
    return Math.floor(x * 100 + 1e-9) / 100;
  }

  // courses: [{credits, points}] ; prior: {gpa, credits} optional
  function weightedAverage(courses, prior) {
    let sum = 0, credits = 0;
    for (const c of courses) {
      const cr = Number(c.credits), pt = Number(c.points);
      if (!(cr > 0) || c.points === null || c.points === "" || isNaN(pt)) continue;
      sum += cr * pt;
      credits += cr;
    }
    const termCredits = credits;
    const termAvg = credits > 0 ? sum / credits : null;
    if (prior && Number(prior.credits) > 0 && prior.gpa !== "" && !isNaN(Number(prior.gpa))) {
      sum += Number(prior.gpa) * Number(prior.credits);
      credits += Number(prior.credits);
    }
    return {
      term: termAvg,
      termCredits,
      cumulative: credits > 0 ? sum / credits : null,
      totalCredits: credits,
    };
  }

  // Score needed on the final to reach target, given current grade on the rest of the course.
  // current, target, finalWeight all in percent.
  function finalNeeded(current, target, finalWeight) {
    const w = Number(finalWeight) / 100;
    if (!(w > 0) || w > 1) return null;
    return (Number(target) - Number(current) * (1 - w)) / w;
  }

  // items: [{score, weight}] score in %, weight in %
  function weightedGrade(items) {
    let sum = 0, weight = 0;
    for (const it of items) {
      const s = Number(it.score), w = Number(it.weight);
      if (it.score === "" || it.weight === "" || isNaN(s) || !(w > 0)) continue;
      sum += s * w;
      weight += w;
    }
    return { grade: weight > 0 ? sum / weight : null, weightUsed: weight };
  }

  // Quebec R-score (cote R) for one course.
  // R = ((Z * IDGZ) + IFGZ + 5) * 5 ; Z = (grade - groupAvg) / groupSD
  function rScore(grade, groupAvg, groupSD, idgz, ifgz) {
    const sd = Number(groupSD);
    if (!(sd > 0)) return null;
    const z = (Number(grade) - Number(groupAvg)) / sd;
    return { z, r: (z * Number(idgz) + Number(ifgz) + 5) * 5 };
  }

  const Calc = { letterFromPercent, pointsForLetter, truncate2, weightedAverage, finalNeeded, weightedGrade, rScore };
  if (typeof module !== "undefined" && module.exports) module.exports = Calc;
  else root.Calc = Calc;
})(typeof window !== "undefined" ? window : globalThis);
