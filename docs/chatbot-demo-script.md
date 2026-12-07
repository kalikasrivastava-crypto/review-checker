# DineTrust chatbot: demo script

Every question below gets an **instant, ready-made answer** (no AI call, no API key needed), and it is the same answer every time. That makes them safe for a live demo. Each one was run through the real `/api/chat` route and the replies below are exactly what the bot returns.

**How to demo:** open any page, click **Ask a question** (bottom-right), then type the question (or click a suggested one). Run one conversation at a time. Type the questions exactly as written, or close to it.

## 1. A first-time visitor

_Shows what the product is and gets them started._

**You:** What is DineTrust?

**Bot:** DineTrust turns a CSV file of your customer reviews into a short list of things to improve. It groups feedback into themes (food quality, service speed, cleanliness, pricing, ambience), counts how many reviews mention each one, and suggests the top three areas to look at first.

**You:** How does it work?

**Bot:** Three steps: 1) Upload a CSV with one review per row (only the review text is required). 2) DineTrust groups the feedback into themes and shows counts and real examples. 3) You get the top three priorities, each with practical next steps. You can try it on sample data first.

**You:** What file do I upload?

**Bot:** Upload a CSV with one review per row. Only the review text is required. A rating and a date are optional but make the results richer. A file can hold up to 5,000 reviews.

**You:** Is there sample data I can try?

**Bot:** Use "Explore sample data" (it opens /analyse#sample) to see a full result on made-up reviews, without uploading anything. Sample data is always labelled.

## 2. A cautious owner

_Handles privacy, AI and trust questions, the ones owners ask first._

**You:** Is my data private?

**Bot:** Your file is read in your browser and isn't saved. There is no sign-up. Only if you switch on the optional AI analysis is the review text, without names, emails, links or phone numbers, sent to Google's Gemini. If you ask for the optional weekly email, we keep your email address and your top-three counts (never the reviews) until you unsubscribe.

**You:** Is it AI?

**Bot:** By default DineTrust uses simple phrase rules, not AI. You can switch on optional AI analysis, and each result page says which method was used. Either way, every number is a count of reviews from your file, worked out by the app.

**You:** Can I trust the results?

**Bot:** Every number is a count of reviews from your file, nothing is estimated or invented. Results show what customers mention, not why it happens, so treat them as a place to start checking and compare with your own records.

**You:** Does it work in Hindi?

**Bot:** The default phrase rules read English only, and can misread sarcasm or unusual wording. Optional AI analysis can help with trickier wording.

## 3. An owner who wants to act

_Shows the results side: themes, priorities, change over time, sharing._

**You:** What themes do you find?

**Bot:** DineTrust groups feedback into five themes: food quality, service speed, cleanliness, pricing and ambience, plus "other" for anything that doesn't fit. For each theme you see how many reviews mention it, whether they lean positive, negative or mixed, the concerns raised most, and real example reviews.

**You:** What should I fix first?

**Bot:** The Action plan shows the top three areas where the most reviews raise a concern, each with practical things to check or try. It only suggests where to look first, not why something happens, so compare it with your own records before changing anything.

**You:** Can I compare this month with last month?

**Bot:** Compare periods sets the latest 7, 30 or 90 days against the period before and shows which themes went up, down or stayed steady, for example "Service speed: 28% of reviews raised a concern, down from 36%". It needs a date on each review, and when there are very few concerned reviews it says there are too few to call a change.

**You:** Can I download a report for my manager?

**Bot:** Click "Download one-page report" on the Overview or Action plan screen to get a PDF with your top three priorities, a themes table and what changed. It holds counts only, with no review text or reviewer names, so you can print it or hand it to your manager.

## 4. Saving time every week

_Shows the time-savers, then price and contact._

**You:** Can it write replies to reviews?

**Bot:** Reply drafts gives you a ready-to-edit reply for any review, in English, Hindi or Hinglish, in a warm, professional or short style. Complaints get an apology and an invitation to get in touch; praise gets a thank-you. They're written in advance, not by AI, so they're instant, and you should read each one through before posting.

**You:** Can I get a weekly email?

**Bot:** The optional weekly email is a short Monday summary: the three areas guests raised most in your latest upload, with one thing to try for each. You confirm by link first and can unsubscribe from any email. DineTrust doesn't keep your reviews, so each email asks you to upload the new week's reviews to see what changed.

**You:** How do I unsubscribe from the weekly email?

**Bot:** The optional weekly email is a short Monday summary: the three areas guests raised most in your latest upload, with one thing to try for each. You confirm by link first and can unsubscribe from any email. DineTrust doesn't keep your reviews, so each email asks you to upload the new week's reviews to see what changed.

**You:** Is it free?

**Bot:** You can start with no sign-up, and nothing on the site asks for payment. For anything about plans or pricing, please use the contact form on the home page and a person will reply.

**You:** How do I contact you?

**Bot:** Use the contact form on the home page (it's the section called "Have a concern? Tell us."). Share your name, email address and concern. You'll get a confirmation email straight away and a person replies soon after.

## Things to know before you present

- **Stay on script.** A question that isn't covered above goes to Gemini. If `GEMINI_API_KEY` isn't set on the site you're showing, the bot answers with a polite fallback instead: _"I couldn't get an answer just now. Try 'Explore sample data' to see how DineTrust works, or send us a message with the contact form on the home page."_ For example: _"Do you integrate with Zomato?"_ If this happens, it is safe, just not impressive.
- **One question at a time.** Each answer is picked from the last question you type. Follow-ups like "tell me more" or "and the other one?" aren't ready answers, so ask the full question again.
- **Questions that mention two topics** (for example "Is my CSV file private?") also go to Gemini, because the bot can't pick one ready answer. Keep each question to one topic.
- **To make off-script questions work too**, set `GEMINI_API_KEY` for the site you present (Vercel, Project Settings, Environment Variables, then redeploy).
- **The chatbot is only on the branch/preview until the pull request is merged.** Present from the Vercel preview link on the PR, or from the live site after merging.

## Bonus questions that also get instant answers

- Is it reliable?
- Does it read Hinglish reviews?
- Can I get a weekly newsletter?
- Does it show a trend over time?
- What themes does it look for?
- How much does it cost?
