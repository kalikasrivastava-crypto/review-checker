// Checks lib/weekly.ts: sign-up checks, and the text of the two emails.
// Run it with:  node scripts/check-weekly.mjs
import "./ts-resolve.mjs";
const { ACTION, LABEL, cleanEmail, confirmMail, parseSnapshot, weeklyMail } = await import("../lib/weekly.ts");

let failures = 0;
const check = (name, actual, expected) => {
  const ok = JSON.stringify(actual) === JSON.stringify(expected);
  if (!ok) failures++;
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${ok ? "" : `\n        expected ${JSON.stringify(expected)}\n        got      ${JSON.stringify(actual)}`}`);
};

check("email is trimmed and lower-cased", cleanEmail("  Asha@Example.COM "), "asha@example.com");
for (const bad of ["nope", "a@b", "a b@c.com", "a@b.com, c@d.com", "<x>@y.com", "", 5, null, "a@b.co\r\nBcc: x@y.com"]) check(`bad email rejected: ${JSON.stringify(bad)}`, cleanEmail(bad), null);

const today = "2026-12-07";
const good = { reviewCount: 150, priorities: [{ key: "speed", concerned: 44 }, { key: "food", concerned: 33 }, { key: "price", concerned: 26 }] };
check("good snapshot is kept, with the server's date", parseSnapshot(good, today), { ...good, savedOn: today });
check("a date from the browser is ignored", parseSnapshot({ ...good, savedOn: "1999-01-01", extra: "<script>" }, today).savedOn, today);
check("unknown theme rejected", parseSnapshot({ ...good, priorities: [{ key: "<b>hi</b>", concerned: 3 }] }, today), null);
check("'other' is not a priority", parseSnapshot({ ...good, priorities: [{ key: "other", concerned: 3 }] }, today), null);
check("more than three rejected", parseSnapshot({ ...good, priorities: [{ key: "food", concerned: 3 }, { key: "speed", concerned: 3 }, { key: "price", concerned: 3 }, { key: "clean", concerned: 3 }] }, today), null);
check("duplicate theme rejected", parseSnapshot({ ...good, priorities: [{ key: "food", concerned: 3 }, { key: "food", concerned: 4 }] }, today), null);
check("more concerned than reviews rejected", parseSnapshot({ reviewCount: 10, priorities: [{ key: "food", concerned: 11 }] }, today), null);
check("non-integer count rejected", parseSnapshot({ ...good, reviewCount: 1.5 }, today), null);
check("too many reviews rejected", parseSnapshot({ ...good, reviewCount: 5001 }, today), null);
check("empty priorities are allowed", parseSnapshot({ reviewCount: 10, priorities: [] }, today)?.priorities, []);
check("junk rejected", [parseSnapshot(null, today), parseSnapshot("x", today), parseSnapshot({}, today)], [null, null, null]);

const snap = parseSnapshot(good, today);
const w = weeklyMail({ to: "a@b.co", snapshot: snap, unsubscribeUrl: "https://x.test/u?id=1", siteUrl: "https://x.test" });
check("weekly subject", w.subject, "Your weekly DineTrust summary");
check("weekly text lists the three things in order", [w.text.indexOf("1. Service speed"), w.text.indexOf("2. Food quality"), w.text.indexOf("3. Pricing")].every((n, i, a) => n >= 0 && (i === 0 || n > a[i - 1])), true);
check("weekly text has the counts", w.text.includes("44 of 150 reviews (29%) raised a concern."), true);
check("each thing has its action", [ACTION.speed, ACTION.food, ACTION.price].every((a) => w.text.includes(a)), true);
check("weekly has an unsubscribe link in body and header", [w.text.includes("Unsubscribe: https://x.test/u?id=1"), w.html.includes('href="https://x.test/u?id=1"'), w.headers["List-Unsubscribe"]], [true, true, "<https://x.test/u?id=1>"]);
check("it says it is a summary of the upload, with the date", w.text.includes("uploaded on 7 Dec 2026") && w.text.includes("doesn't keep your reviews"), true);
check("subject is one line", /[\r\n]/.test(w.subject), false);
const none = weeklyMail({ to: "a@b.co", snapshot: parseSnapshot({ reviewCount: 10, priorities: [] }, today), unsubscribeUrl: "u", siteUrl: "s" });
check("no priorities says so, and still has the nudge", [none.text.includes("No theme was raised"), none.text.includes("upload this week's reviews")], [true, true]);
const c = confirmMail({ to: "a@b.co", snapshot: snap, confirmUrl: "https://x.test/c?id=1", siteUrl: "https://x.test" });
check("confirmation holds the confirm link and a preview", [c.text.includes("https://x.test/c?id=1"), c.text.includes("3. Pricing")], [true, true]);
check("confirmation says what to do if it wasn't them", c.text.includes("ignore this email"), true);
check("all themes have a label and an action", Object.keys(LABEL).every((k) => ACTION[k]?.length > 20), true);

console.log(failures ? `\n${failures} check(s) failed` : "\nAll checks passed");
process.exit(failures ? 1 : 0);
