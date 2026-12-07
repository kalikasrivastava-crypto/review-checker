// Checks the chatbot helpers (lib/chat.ts): ready answers, input checks and the AI prompt. No network needed.
// Run it with:  node scripts/check-chat.mjs
import { CHAT_LIMITS, FAQS, buildPrompt, checkChat, matchFaq } from "../lib/chat.ts";

let failures = 0;
const check = (name, actual, expected) => {
  const ok = JSON.stringify(actual) === JSON.stringify(expected);
  if (!ok) failures++;
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${ok ? "" : `\n        expected ${JSON.stringify(expected)}\n        got      ${JSON.stringify(actual)}`}`);
};
const faq = (q) => matchFaq(q)?.id ?? null;

check("how it works", faq("How does it work?"), "how");
check("csv", faq("What file do I upload?"), "csv");
check("privacy", faq("Is my data private?"), "privacy");
check("AI as a whole word", faq("Is it AI?"), "ai");
check("'ai' inside another word does not match", faq("Can you explain this?"), null);
check("sample data", faq("can I try a demo"), "sample");
check("two topics go to the AI", faq("Is my csv file private?"), null);
check("long questions go to the AI", faq("privacy " + "word ".repeat(15)), null);
check("empty question", faq("   "), null);
check("unrelated question goes to the AI", faq("What's the weather like?"), null);
check("every FAQ id is unique and has an answer", [new Set(FAQS.map((f) => f.id)).size === FAQS.length, FAQS.every((f) => f.answer.length > 20)], [true, true]);

// The demo script (docs/chatbot-demo-script.md): each question must get its own ready answer, with no AI call.
const demo = [
  ["What is DineTrust?", "what"], ["How does it work?", "how"], ["What file do I upload?", "csv"], ["Is my data private?", "privacy"], ["Is it AI?", "ai"],
  ["Does it work in Hindi?", "language"], ["Is it free?", "price"], ["Is there sample data I can try?", "sample"], ["Can I trust the results?", "accuracy"],
  ["How do I contact you?", "contact"], ["What themes do you find?", "themes"], ["What should I fix first?", "plan"],
  ["Can I compare this month with last month?", "compare"], ["Can it write replies to reviews?", "reply"],
  ["Can I download a report for my manager?", "report"], ["Can I get a weekly email?", "weekly"], ["How do I unsubscribe from the weekly email?", "weekly"],
];
for (const [q, id] of demo) check(`demo question: ${q}`, faq(q), id);
check("the word DineTrust alone doesn't trigger the 'trust' answer", faq("What is DineTrust?"), "what");
check("'weekly email' is not mistaken for the contact answer", faq("Can I get a weekly email?"), "weekly");
check("an off-script question goes to the AI", faq("Do you integrate with Zomato?"), null);

const ok = checkChat({ messages: [{ role: "bot", text: "Hi" }, { role: "user", text: "  hello \n there " }] });
check("valid chat is tidied", ok, { ok: true, turns: [{ role: "bot", text: "Hi" }, { role: "user", text: "hello there" }] });
check("no messages", checkChat({}).ok, false);
check("null body", checkChat(null).ok, false);
check("must end with a user turn", checkChat({ messages: [{ role: "bot", text: "Hi" }] }).ok, false);
check("bad roles and empty text are dropped", checkChat({ messages: [{ role: "admin", text: "x" }, { role: "user", text: "" }, { role: "user", text: "ok" }] }).turns, [{ role: "user", text: "ok" }]);
check("only the last turns are kept", checkChat({ messages: Array.from({ length: 20 }, (_, i) => ({ role: "user", text: `q${i}` })) }).turns.length, CHAT_LIMITS.turns);
check("too-long question rejected", checkChat({ messages: [{ role: "user", text: "x".repeat(CHAT_LIMITS.message + 1) }] }).ok, false);
check("max-length question accepted", checkChat({ messages: [{ role: "user", text: "x".repeat(CHAT_LIMITS.message) }] }).ok, true);
check("control characters removed", checkChat({ messages: [{ role: "user", text: "hi\u0000there" }] }).turns[0].text, "hithere");
check("prompt format", buildPrompt([{ role: "user", text: "a" }, { role: "bot", text: "b" }, { role: "user", text: "c" }]), "Visitor: a\nHelper: b\nVisitor: c\nHelper:");

console.log(failures ? `\n${failures} check(s) failed` : "\nAll checks passed");
process.exit(failures ? 1 : 0);
