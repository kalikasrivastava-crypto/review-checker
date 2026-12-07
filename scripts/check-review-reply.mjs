// Checks lib/review-reply.ts: which reply fits which review, and that every reply is safe to post.
// Run it with:  node scripts/check-review-reply.mjs
import "./ts-resolve.mjs";
const { KIND_LABEL, draftReply, needsContact, reviewConcern, suggestKind } = await import("../lib/review-reply.ts");

let failures = 0;
const check = (name, actual, expected) => {
  const ok = JSON.stringify(actual) === JSON.stringify(expected);
  if (!ok) failures++;
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${ok ? "" : `\n        expected ${JSON.stringify(expected)}\n        got      ${JSON.stringify(actual)}`}`);
};

check("complaint wording is detected", reviewConcern("The food was cold and the service was very slow."), "negative");
check("praise has no concern", reviewConcern("Lovely evening, friendly staff and a relaxed table."), "none");
check("mixed wording is detected", ["mixed", "negative"].includes(reviewConcern("Delicious food but we waited 50 minutes for a table.")), true);

check("1 star: apologise", suggestKind(1, "none"), "apology");
check("2 stars: apologise", suggestKind(2, "negative"), "apology");
check("3 stars, no concern found: invite contact", suggestKind(3, "none"), "contact");
check("3 stars with a concern: apologise", suggestKind(3, "mixed"), "apology");
check("5 stars: thank", suggestKind(5, "none"), "thanks");
check("4 stars with a concern: thank and note", suggestKind(4, "negative"), "thanks_note");
check("no rating, complaint: apologise", suggestKind(null, "negative"), "apology");
check("no rating, praise: thank", suggestKind(null, "none"), "thanks");

const kinds = Object.keys(KIND_LABEL);
const banned = /\b(refund|compensat\w*|fake|liar|lying|records?|cctv|footage)\b/i;
let all = 0, bad = [];
for (const kind of kinds) for (const language of ["en", "hi", "hinglish"]) for (const style of ["warm", "professional", "short"]) {
  const text = draftReply({ kind, language, style, contact: "9876543210" });
  all++;
  if (!text.trim() || banned.test(text) || /\d{3,}/.test(text.replace("9876543210", "")) || text.includes("{c}")) bad.push(`${kind}/${language}/${style}`);
  if (style === "short" && language === "en" && text.split(/\s+/).length > 30) bad.push(`too long: ${kind}/${language}/${style}`);
}
check(`all ${all} replies are non-empty, with no blame words, amounts or leftover placeholders`, bad, []);
check("contact is filled in", draftReply({ kind: "apology", language: "en", style: "short", contact: "hello@cafe.in" }).includes("hello@cafe.in"), true);
check("missing contact leaves a visible gap", needsContact(draftReply({ kind: "contact", language: "en", style: "warm", contact: "" })), true);
check("thank-you replies need no contact", needsContact(draftReply({ kind: "thanks", language: "hi", style: "warm", contact: "" })), false);
check("Hindi reply is in Devanagari", /[ऀ-ॿ]/.test(draftReply({ kind: "thanks", language: "hi", style: "short", contact: "" })), true);

console.log(failures ? `\n${failures} check(s) failed` : "\nAll checks passed");
process.exit(failures ? 1 : 0);
