# Loom script (target 6:30, limit 7:00)

Before you record: open `/analyse` in a clean tab. Have `docs/new-test-reviews.csv` ready on your desktop. Close any tab showing keys, `.env` files or Vercel settings. If you want the AI step in the demo, set `GEMINI_API_KEY` in Vercel first (never show it).

## 0:00 – 1:30  Walkthrough (what, who, how the parts connect)

Say:
"DineTrust helps small restaurant owners understand guest reviews without a data team. The owner uploads a CSV export of their reviews. The tool sorts them into themes (food, speed, cleanliness, price, ambience), works out what is going wrong, and gives a short action plan."

Show the parts, left to right:
1. Upload (CSV stays in the browser, nothing is stored).
2. Analysis: keyword rules, with an optional Gemini labelling step.
3. Code does all the counting.
4. Views: Overview, Themes, Compare periods, Action plan, Reply drafts, PDF report, weekly email.
5. Chatbot on every page: FAQ first, LLM only if no FAQ matches.

Be honest about the type: "This is a workflow with an LLM step. I wrote the steps, and the model does not decide what to do next."

## 1:30 – 3:30  Live test, one take, no cuts

Say: "This is a file I made today. I haven't tested the tool on it before. 32 reviews, with sarcasm, Hinglish and mixed opinions."
1. Show the CSV in a spreadsheet for 5 seconds (input).
2. Drag it onto `/analyse` (run).
3. Show Overview, Themes and Action plan (output).
4. Open Compare (30 days) and click one reply draft.
Do not edit anything. If something looks wrong, say so out loud. The next section needs it.

## 3:30 – 4:45  How it works: what the LLM does

- The LLM only labels. For each review it returns JSON: which themes, and positive, negative or mixed for each.
- It sees redacted text (no emails or phone numbers), at most 300 reviews per run.
- The reply is forced into a fixed JSON shape (schema).
- It never produces a number. Counts, percentages and comparisons are computed by code.
- If the key is missing, the call times out or the JSON is invalid, the tool falls back to keyword rules.
- Chatbot: 16 FAQ topics are answered without any model. Otherwise one short Gemini call (220 tokens, 8 seconds), per-IP limit, friendly fallback.

## 4:45 – 6:30  Two faults (from the live test file)

**Fault 1. Sarcasm and positive time remarks read as complaints.**
- Review #9 (5 stars): "Waited 15 minutes only, which is great for a Saturday." Tool says: speed NEGATIVE.
- Review #1: "Oh great, another 90 minute wait… Really love sitting around hungry." The praise words add a positive tag next to the real complaint.
- Why: rules match phrases like "waited" or "amazing" with no sense of context.
- Fix: use the AI labelling path as the default for sarcasm. Use the star rating as a sanity check: a 4–5 star review with a negative tag gets flagged for review. Add these reviews as a fixed test set so any change can be scored.

**Fault 2. Missed complaints: Hinglish and phrasing.**
- Review #3 "Khana thanda tha": cold food is missed, because "thanda" isn't in the word list.
- Review #21 (3 stars) "had to wait 40 minutes": nothing found, because "wait" alone is not a complaint pattern. Only "waited" or "long wait" are.
- Why: the rules are English-only, and each one is a hand-written phrase.
- Fix: add Hinglish vocabulary (thanda, mehenga, paisa wasool nahi). Show "reviews with no theme found" to the owner, so a miss is visible. Compare keyword and AI results on the same 32 reviews and measure how many agree.

Close: "Next step is the evaluation set, so every fix is measured, not guessed."

## Submit
- Loom link: set sharing to **Anyone with the link can view**.
- Repo: https://github.com/kalikasrivastava-crypto/review-checker (public; scanned: no keys in files or history; `.env.example` is blank).
- Live site: your Vercel URL (check it opens in a private window).

## Silent video to talk over: `demo-video/dinetrust-narration.mp4` (5:57)
Play it in the background and read the matching part of the script. A small tag in the top-right corner shows which part you are in.

| Video time | Part | What is on screen |
|---|---|---|
| 0:00 – 1:40 | 1 Walkthrough | home page, chatbot, About page, upload page |
| 1:40 – 3:15 | 2 Live test | the CSV, file check (32 reviews read), Overview, Themes, Compare, Action plan, Reply draft |
| 3:15 – 4:15 | 3 What the AI does | chatbot "Do you use AI?" and "How accurate is it?", About page |
| 4:15 – 5:15 | 4 Two faults | one card per fault: the review, what the tool said, what is true, why, fix |
| 5:15 – 5:57 | Close | the tool's own "1 review matched no theme" note, next step |

Times are close, not exact. If a part runs long, pause the video. The video shows the keyword rules (no Gemini key was available).
