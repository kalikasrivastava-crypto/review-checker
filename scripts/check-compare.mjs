// Checks lib/compare.ts: cutting reviews into two periods, and describing what changed. Numbers are worked out by hand.
// Run it with:  node scripts/check-compare.mjs
import { analyseReviews } from "../lib/analysis.ts";
import { comparePeriods, describeChange, splitPeriods } from "../lib/compare.ts";

let failures = 0;
const check = (name, actual, expected) => {
  const ok = JSON.stringify(actual) === JSON.stringify(expected);
  if (!ok) failures++;
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${ok ? "" : `\n        expected ${JSON.stringify(expected)}\n        got      ${JSON.stringify(actual)}`}`);
};

const r = (date, text = "Fine meal overall, nothing special to report here.", rating = 4) => ({ text, rating, date, reviewer: null });

// ---------- Part 1: splitting ----------
// Newest review is 2026-06-30. With 30 days: current = 1 Jun to 30 Jun, previous = 2 May to 31 May.
const reviews = [r("2026-06-30"), r("2026-06-01"), r("2026-05-31"), r("2026-05-02"), r("2026-05-01"), r("2026-04-01"), r(null)];
const s = splitPeriods(reviews, 30);
check("split succeeds", s.ok, true);
check("current period range", [s.current.from, s.current.to], ["2026-06-01", "2026-06-30"]);
check("previous period range", [s.previous.from, s.previous.to], ["2026-05-02", "2026-05-31"]);
check("current has the 1 Jun and 30 Jun reviews", s.current.reviews.map((x) => x.date), ["2026-06-30", "2026-06-01"]);
check("previous has 31 May and 2 May (1 May is too old)", s.previous.reviews.map((x) => x.date), ["2026-05-31", "2026-05-02"]);
check("the undated review is counted, not used", s.undated, 1);
check("no dates at all", splitPeriods([r(null), r(null)], 30).reason, "no_dates");
check("an empty previous period is reported", splitPeriods([r("2026-06-30"), r("2026-06-01")], 7).reason, "empty_period");
check("7-day split works across a month end", splitPeriods([r("2026-03-02"), r("2026-02-22")], 7).ok, true);

// ---------- Part 2: comparing, on real analyses ----------
const slow = "The service was very slow and we waited ages for our food to arrive.";
const fine = "Lovely evening, friendly staff and a relaxed table.";
const now = analyseReviews([...Array(7).fill(0).map(() => r("2026-06-10", slow, 2)), ...Array(33).fill(0).map(() => r("2026-06-10", fine, 5))]); // 7 of 40
const before = analyseReviews([...Array(5).fill(0).map(() => r("2026-05-10", slow, 2)), ...Array(37).fill(0).map(() => r("2026-05-10", fine, 5))]); // 5 of 42
const c = comparePeriods(now, before);
const speed = c.themes.find((t) => t.key === "speed");
check("speed counts", [speed.now, speed.before, speed.nowTotal, speed.beforeTotal], [7, 5, 40, 42]);
check("speed direction is up", speed.direction, "up");
// share now 7/40 = 0.175, before 5/42 = 0.1190; (0.175 - 0.1190) / 0.1190 = 47%
check("speed relative change", speed.change, 47);
check("speed sentence", describeChange(speed), "Service speed: 7 of 40 reviews raised a concern (18%), up from 5 of 42 (12%), +47%.");
check("biggest mover is listed first", c.themes[0].key, "speed");
check("'other' is not compared", c.themes.some((t) => t.key === "other"), false);
check("review counts", [c.reviewsNow, c.reviewsBefore], [40, 42]);

const few = comparePeriods(analyseReviews([r("2026-06-10", slow, 2), r("2026-06-10", slow, 2)]), analyseReviews([r("2026-05-10", fine, 5)]));
check("two complaints are too few to call", few.themes.find((t) => t.key === "speed").direction, "few");
check("too-few sentence says so", describeChange(few.themes.find((t) => t.key === "speed")).includes("Too few reviews"), true);

const same = comparePeriods(now, now);
check("identical periods are steady", same.themes.find((t) => t.key === "speed").direction, "steady");
const down = comparePeriods(before, now);
check("fewer concerns is down", down.themes.find((t) => t.key === "speed").direction, "down");
const fromZero = comparePeriods(now, analyseReviews([r("2026-05-10", fine, 5)]));
check("from zero has no percent", [fromZero.themes.find((t) => t.key === "speed").direction, fromZero.themes.find((t) => t.key === "speed").change], ["up", null]);

console.log(failures ? `\n${failures} check(s) failed` : "\nAll checks passed");
process.exit(failures ? 1 : 0);
