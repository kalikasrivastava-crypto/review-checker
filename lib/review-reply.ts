import { analyseReviews } from "./analysis";
import { templateReply } from "./reply-templates";
import type { ReplyLanguage, ReplyStyle } from "./types";

/**
 * Ready-to-edit replies for any review. They are written in advance (no AI), so they are instant, free and never
 * say anything surprising. Complaints get an apology and an invitation to get in touch; praise gets a thank-you.
 * A reply never uses the reviewer's name, repeats what they wrote, or mentions records, refunds or blame.
 */

export type ReplyKind = "apology" | "contact" | "thanks" | "thanks_note";

export const KIND_LABEL: Record<ReplyKind, string> = {
  apology: "Apologise and invite them to get in touch",
  contact: "Ask them to get in touch",
  thanks: "Thank them",
  thanks_note: "Thank them and note their feedback",
};

type Concern = "none" | "mixed" | "negative";

/** Whether a review voices a concern about anything, by the same keyword rules the Themes screen uses. */
export function reviewConcern(text: string): Concern {
  const themes = analyseReviews([{ text, rating: null, date: null, reviewer: null }]).themes;
  if (themes.some((t) => t.negative > 0)) return "negative";
  if (themes.some((t) => t.mixed > 0)) return "mixed";
  return "none";
}

/** Picks the kind of reply that fits: the star rating decides when there is one, the wording when there is not. */
export function suggestKind(rating: number | null, concern: Concern): ReplyKind {
  if (rating !== null) {
    if (rating <= 2) return "apology";
    if (rating === 3) return concern === "none" ? "contact" : "apology";
    return concern === "none" ? "thanks" : "thanks_note";
  }
  return concern === "negative" ? "apology" : concern === "mixed" ? "thanks_note" : "thanks";
}

const THANKS: Record<"thanks" | "thanks_note", Record<ReplyLanguage, Record<ReplyStyle, string>>> = {
  thanks: {
    en: {
      warm: "Thank you so much for your kind words! We're delighted you enjoyed your visit, and we'll pass your praise on to our team. We hope to welcome you again soon.",
      professional: "Thank you for your positive feedback. We are pleased that you had a good experience, and we will share your comments with our team. We look forward to welcoming you again.",
      short: "Thank you for your lovely review! We hope to see you again soon.",
    },
    hi: {
      warm: "आपके अच्छे शब्दों के लिए बहुत धन्यवाद! हमें खुशी है कि आपको हमारे यहाँ आना अच्छा लगा। हम आपकी तारीफ़ अपनी टीम तक पहुँचाएँगे। आशा है जल्द ही फिर आपका स्वागत करेंगे।",
      professional: "आपकी सकारात्मक प्रतिक्रिया के लिए धन्यवाद। हमें प्रसन्नता है कि आपका अनुभव अच्छा रहा, और हम आपकी टिप्पणी अपनी टीम के साथ साझा करेंगे। हम आपका फिर स्वागत करने की प्रतीक्षा करेंगे।",
      short: "आपकी प्यारी समीक्षा के लिए धन्यवाद! आशा है जल्द ही फिर मिलेंगे।",
    },
    hinglish: {
      warm: "Aapke pyaare words ke liye bahut thank you! Hamein khushi hai ki aapko hamare yahan aana accha laga. Hum aapki tareef apni team tak pahunchayenge. Umeed hai jaldi hi phir aapka swagat karenge.",
      professional: "Aapke positive feedback ke liye dhanyavaad. Hamein prasannata hai ki aapka experience accha raha, aur hum aapki tippani apni team ke saath share karenge. Hum aapka phir swagat karne ki prateeksha karenge.",
      short: "Aapke pyaare review ke liye thank you! Umeed hai jaldi hi phir milenge.",
    },
  },
  thanks_note: {
    en: {
      warm: "Thank you for the kind words, and for being honest with us too. We're glad you enjoyed your visit, and we've noted what could be better so we can keep improving. We hope to see you again soon.",
      professional: "Thank you for your feedback. We are pleased you enjoyed your visit, and we have noted the points that could be improved. We look forward to welcoming you again.",
      short: "Thank you for the review, and for the honest feedback. We've noted it and hope to see you again.",
    },
    hi: {
      warm: "अच्छे शब्दों और ईमानदार सुझाव के लिए धन्यवाद। हमें खुशी है कि आपको आना अच्छा लगा, और जहाँ हम बेहतर कर सकते हैं उसे हमने नोट कर लिया है। आशा है जल्द ही फिर मिलेंगे।",
      professional: "आपकी प्रतिक्रिया के लिए धन्यवाद। हमें प्रसन्नता है कि आपका अनुभव अच्छा रहा, और सुधार के बिंदुओं को हमने नोट कर लिया है। हम आपका फिर स्वागत करने की प्रतीक्षा करेंगे।",
      short: "समीक्षा और ईमानदार सुझाव के लिए धन्यवाद। हमने इसे नोट कर लिया है, आशा है फिर मिलेंगे।",
    },
    hinglish: {
      warm: "Pyaare words aur honest feedback ke liye thank you. Hamein khushi hai ki aapko aana accha laga, aur jahan hum behtar kar sakte hain use humne note kar liya hai. Umeed hai jaldi hi phir milenge.",
      professional: "Aapke feedback ke liye dhanyavaad. Hamein prasannata hai ki aapka experience accha raha, aur sudhaar ke bindu humne note kar liye hain. Hum aapka phir swagat karne ki prateeksha karenge.",
      short: "Review aur honest feedback ke liye thank you. Humne ise note kar liya hai, umeed hai phir milenge.",
    },
  },
};

/** The reply text. `contact` is the owner's phone or email, filled in where a reply invites the guest to get in touch. */
export function draftReply(opts: { kind: ReplyKind; language: ReplyLanguage; style: ReplyStyle; contact: string }): string {
  if (opts.kind === "thanks" || opts.kind === "thanks_note") return THANKS[opts.kind][opts.language][opts.style];
  return templateReply({ approach: opts.kind, language: opts.language, style: opts.style, contact: opts.contact });
}

/** Whether a reply still has the "[phone or email]" gap to fill in before it is posted. */
export const needsContact = (reply: string) => reply.includes("[phone or email]");
