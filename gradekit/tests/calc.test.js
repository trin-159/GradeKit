const assert = require("assert");
const C = require("../src/calc");
const { SCHOOLS } = require("../src/schools");
const s = (slug) => SCHOOLS.find((x) => x.slug === slug);

// percent -> letter
assert.equal(C.letterFromPercent(s("mcgill").scale, 85)[0], "A");
assert.equal(C.letterFromPercent(s("mcgill").scale, 84)[0], "A-");
assert.equal(C.letterFromPercent(s("mcgill").scale, 49)[0], "F");
assert.equal(C.letterFromPercent(s("uoft").scale, 90)[0], "A+");
assert.equal(C.letterFromPercent(s("uoft").scale, 77)[0], "B+");
assert.equal(C.letterFromPercent(s("queens").scale, 89.95)[0], "A");
assert.equal(C.letterFromPercent(s("concordia").scale, 90), null);

// GPA weighting
let r = C.weightedAverage([{ credits: 3, points: 3.7 }, { credits: 3, points: 3.0 }, { credits: 3, points: 4.0 }]);
assert.ok(Math.abs(r.term - 3.5666) < 1e-3);
assert.equal(C.truncate2(3.596), 3.59);
assert.equal(C.truncate2(3.6), 3.6);
// blank rows ignored, prior combined
r = C.weightedAverage([{ credits: 3, points: 4 }, { credits: 3, points: null }], { gpa: 3.0, credits: 3 });
assert.equal(r.term, 4); assert.equal(r.cumulative, 3.5); assert.equal(r.totalCredits, 6);

// final needed
assert.ok(Math.abs(C.finalNeeded(78, 80, 40) - 83) < 1e-9);
assert.equal(C.finalNeeded(78, 80, 0), null);

// weighted
r = C.weightedGrade([{ score: 85, weight: 30 }, { score: 72, weight: 30 }, { score: "", weight: 40 }]);
assert.equal(r.grade, 78.5); assert.equal(r.weightUsed, 60);

// R-score: average student in average group = 25
assert.equal(C.rScore(75, 75, 10, 1, 0).r, 25);
// one SD above, IDGZ 1, IFGZ 0 => 30
assert.equal(C.rScore(85, 75, 10, 1, 0).r, 30);

// every scale ordered high->low and contiguous
for (const sc of SCHOOLS) {
  for (let i = 1; i < sc.scale.length; i++) {
    const [a, b] = [sc.scale[i - 1], sc.scale[i]];
    if (a[1] !== null) assert.ok(a[1] >= b[1], sc.slug + " points order");
    if (a[2] !== null) assert.ok(Math.abs(a[2] - (b[3] + (Number.isInteger(b[3]) ? 1 : 0.1))) < 1e-9, `${sc.slug} gap ${a[0]}/${b[0]}`);
  }
}
console.log("All calc tests passed");
