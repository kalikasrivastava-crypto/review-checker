# Narration for `dinetrust-narration.mp4` (5:57, about 760 words)

Read each block while the video is on that part. Times are approximate. Speak slowly. If you finish early, pause; if you run late, pause the video.

## Part 1. Walkthrough (0:00 – 1:40)

**0:00 – 0:25 (home page)**
Hi, I'm [your name]. This is DineTrust, a tool for small restaurant owners. Owners get hundreds of reviews and nobody has time to read them all. DineTrust turns a file of reviews into a short list of what guests keep mentioning and where to look first.

**0:25 – 1:00 (chatbot)**
The tool is for restaurant owners and managers, not data people. There's a chatbot on every page. I ask "What is DineTrust?" and it answers straight away. I ask "Is my data private?" and it explains that the file is read in the browser and never saved.

**1:00 – 1:30 (About page)**
The About page explains the same things in plain words: what the tool does, what it keeps, and what it does not. For example, it keeps no reviews and no reviewer names.

**1:30 – 1:40 (upload page)**
Here's how the parts connect. The owner uploads a CSV. The tool reads it, labels each review by theme, counts everything, and shows the results as an overview, themes, a comparison, an action plan and reply drafts. To be honest about the type: this is a workflow with an AI step. I wrote the steps. The model doesn't decide what happens next.

## Part 2. Live test (1:40 – 3:15)

**1:40 – 1:50 (the CSV)**
This is a file I made today. I haven't tested the tool on it before. It has 32 new reviews, with sarcasm, Hinglish, and mixed opinions.

**1:50 – 2:00 (file check)**
I upload it. The tool checks the file first and tells me what it found: the review column, the ratings, the dates, and 32 reviews ready.

**2:00 – 2:25 (Overview)**
I click View results. The overview shows the rating split, the themes guests mention, and the top priorities. Service speed, food quality and pricing come first, and I can see that one review matched no theme. I'll come back to that.

**2:25 – 2:45 (Themes)**
Themes shows how many reviews mention each one and what the main concerns are. For example, long waits for food or service.

**2:45 – 3:00 (Compare periods)**
Compare periods shows what changed against the period before. Owners care more about what changed than about a single snapshot.

**3:00 – 3:10 (Action plan)**
The action plan gives suggestions to check or try for each priority.

**3:10 – 3:15 (Reply drafts)**
And for any review I can get a calm reply draft, in English, Hindi or Hinglish.

## Part 3. What the AI does (3:15 – 4:15)

**3:15 – 3:50 (chatbot)**
Now, how the AI part works. By default the tool uses simple keyword rules. The owner can switch on AI analysis. In that case, the model, Gemini, does one job: it labels each review. For every review it says which themes are mentioned and whether each is positive, negative or mixed. Let me ask the chatbot. It says the same thing: rules by default, AI if you switch it on.

**3:50 – 4:15 (About page)**
The model only sees the review text with names, emails and phone numbers removed, at most 300 reviews at a time, and its answer must be in a fixed format. It never produces a number. All counts, percentages and comparisons are worked out by code, so the AI can't make up statistics. If the key is missing, the call times out or the answer is invalid, the tool falls back to the keyword rules. The chatbot works the same way: common questions are answered from a fixed list, and only other questions go to the model, with a short answer limit.

## Part 4. Two faults (4:15 – 5:57)

**4:15 – 4:45 (fault 1 card)**
Now two things that are wrong. First, sarcasm and good news read as complaints. "Waited 15 minutes only, which is great for a Saturday" is a five-star review, but the tool marks service speed as negative, because the rule fires on the word "waited". In the sarcastic review, "Really love sitting around hungry", the word "love" adds a positive tag next to the real complaint. This happens because the rules match words and ignore context and the star rating. My fix: use the AI labelling as the default for sarcasm, flag reviews where the stars and the tone disagree, and keep these reviews as a test set.

**4:45 – 5:15 (fault 2 card)**
Second fault: complaints it misses. "Khana thanda tha" means the food was cold, but the tool doesn't know the word "thanda", so it only catches the slow service. And "we had to wait 40 minutes", at three stars, finds nothing, because only "waited" and "long wait" are patterns. This happens because the word lists are English-only and each pattern is a fixed phrase. My fix: add Hinglish words, show owners the reviews with no theme so a miss is visible, and compare the keyword results with the AI results on this same file.

**5:15 – 5:57 (Overview again)**
You can see that last point on screen already: the tool tells the owner that one review matched no theme, so it shows where it's unsure. My next step is a test set of reviews with known answers, so that every fix is measured, not guessed. Thanks for watching. The code and the link are in the submission.

---
Tips: don't say anything you didn't see on screen. Say "keyword rules" for this recording. If you recorded with a Gemini key, say "AI analysis".
