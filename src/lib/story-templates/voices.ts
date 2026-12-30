import type { Book, Highlight, Memory } from "../validation/schema";

type Voice = {
  cover: string;
  opening: string;
  collection: string;
  milestones: string;
  milestoneNote: string;
  closing: string;
  farewell: string;
  memory: Record<Memory["prompt"], [string, string]>;
  fact: (h: Highlight) => string;
};
const detail = (h: Highlight) => `${h.value}${h.unit ? ` ${h.unit}` : ""}`;
export const voiceCopy: Record<Book["tone"], Voice> = {
  Wholesome: {
    cover: "A year, entirely yours. Every little moment belongs here.",
    opening: "Before we begin.", collection: "The little things that became part of your days.",
    milestones: "Things I made happen.", milestoneNote: "A milestone you chose to celebrate.",
    closing: "The next chapter is yours.", farewell: "Keep the moments. Make room for a few more.",
    memory: {
      remember: ["A moment worth keeping.", "Some memories don’t need to be big to mean everything."],
      proud: ["Look what I made happen.", "Let yourself be proud of this one."],
      first: ["The beginning of something.", "You gave something new a little room in your life."],
      quest: ["A little off the usual path.", "Sometimes the detour is the part you want to keep."],
      someone: ["A person, a little gratitude.", "Here’s to the people who make ordinary days warmer."],
      learned: ["A little wiser, a little softer.", "A lesson you’re choosing to carry with you."],
      next: ["What comes with me.", "Take what matters. There’s room for something new."],
      future: ["A note for another you.", "Whenever you find this, I hope it feels like a small kindness."],
    },
    fact: (h) => `${h.source}: ${detail(h)}. A little piece of the rhythm that made this year yours.`,
  },
  Funny: {
    cover: "A year happened. I have the receipts and several follow-up questions.",
    opening: "A brief statement from the management.", collection: "The numbers have entered the group chat.",
    milestones: "Apparently, I did things.", milestoneNote: "Please hold your applause. Actually, don’t.",
    closing: "Same time next year?", farewell: "End of recap. Please collect your emotional baggage on the way out.",
    memory: {
      remember: ["This made the highlight reel.", "A perfectly normal moment to give its own page. Obviously."],
      proud: ["Accepting applause at this time.", "I’d like to thank me, and also the version of me that didn’t quit."],
      first: ["No tutorial. Just vibes.", "First attempt energy. An excellent addition to the lore."],
      quest: ["This was not on the itinerary.", "The plot took a left turn. Naturally, I followed."],
      someone: ["A very important recurring character.", "This year’s supporting cast deserves a group discount on gratitude."],
      learned: ["Well, now I know.", "Character development. Could have been an email."],
      next: ["Packing for the sequel.", "Taking the lessons. Leaving the browser tabs."],
      future: ["Dear me: quick question.", "If you’re reading this, please tell me we figured it out."],
    },
    fact: (h) => `${detail(h)} on ${h.source}. The annual report would like a word.`,
  },
  Roast: {
    cover: "You called it “just a year.” Then made an entire book about it.",
    opening: "A statement from the accused.", collection: "You said “not that much.” The receipts disagree.",
    milestones: "Finally, something for the résumé.", milestoneNote: "You did the thing. We can retire the excuses now.",
    closing: "Same chaos. New calendar.", farewell: "A whole year of material. Try giving the next one a slightly better script.",
    memory: {
      remember: ["Of course this got its own page.", "You were there once. You’ve mentally replayed it approximately forever."],
      proud: ["Look who finally did the thing.", "The procrastination era would like to file a formal complaint."],
      first: ["A beginner. With main-character confidence.", "Zero experience, full commitment to making it everybody’s business."],
      quest: ["Anything but the original plan.", "Avoiding the main task, but make it a personality trait."],
      someone: ["Someone put up with all this.", "A round of applause for your unpaid emotional support cast."],
      learned: ["The lesson finally loaded.", "Some people learn from advice. You apparently needed a plot arc."],
      next: ["Taking the baggage, calling it growth.", "New year, new you? Let’s start with closing a few tabs."],
      future: ["A message from your previous management.", "If you’re still making the same excuses, this is an intervention."],
    },
    fact: (h) => `${detail(h)} on ${h.source}. And somehow your official story was “I barely use it.”`,
  },
  Nostalgic: {
    cover: "One day, this will be the year you wish you could visit for an afternoon.",
    opening: "If I could keep this feeling.", collection: "The familiar little rituals of that year.",
    milestones: "Remember when this was only a wish?", milestoneNote: "A small marker of who you were becoming.",
    closing: "Until we meet this year again.", farewell: "Some days pass. Some stay folded between the pages.",
    memory: {
      remember: ["I wish I could stay a little longer.", "The kind of moment that gets warmer with a little distance."],
      proud: ["I remember what this meant.", "Keep a little space for the person who worked their way here."],
      first: ["Back when it was all new.", "Before it became familiar, there was this first time."],
      quest: ["The way we wandered.", "Funny how the unplanned bits become the stories we tell."],
      someone: ["When I think of this year, I think of you.", "Some people become part of how we remember a season."],
      learned: ["What that year taught me.", "A lesson with the texture of the days it came from."],
      next: ["A little of then, for tomorrow.", "Not everything has to be left behind."],
      future: ["A postcard from who I was.", "I hope you remember how it felt to be here."],
    },
    fact: (h) => `${detail(h)} on ${h.source}. Someday, even this little number might take you back.`,
  },
  Cinematic: {
    cover: "One year. A changing cast. A story only you could have lived.",
    opening: "Before the opening credits.", collection: "Every detail earns its place in the montage.",
    milestones: "The scene where it comes together.", milestoneNote: "Hold the frame. This part matters.",
    closing: "Fade out. Not the end.", farewell: "The credits can wait. There’s another chapter on the way.",
    memory: {
      remember: ["Hold this frame.", "If the year had a trailer, this moment would make the cut."],
      proud: ["The payoff scene.", "This is the part where we let the moment speak."],
      first: ["A new storyline begins.", "Every first time changes the story’s direction."],
      quest: ["The unexpected subplot.", "A turn off the main road. A scene worth keeping."],
      someone: ["An unforgettable supporting role.", "Some people change the whole feeling of a story."],
      learned: ["The character-development scene.", "You don’t come out of every chapter quite the same."],
      next: ["Coming in the next chapter.", "A glimpse of where this story goes from here."],
      future: ["A scene for the sequel.", "Leave this here. Your future self will know when to press play."],
    },
    fact: (h) => `${h.source}. ${detail(h)}. A small detail in the bigger picture. Roll the montage.`,
  },
  Poetic: {
    cover: "A year is a pocket full of moments. These are the ones I kept.",
    opening: "A few words before the pages turn.", collection: "The small arithmetic of a life being lived.",
    milestones: "Quiet proof of becoming.", milestoneNote: "Even a small step changes the view.",
    closing: "Leave a little room for wonder.", farewell: "The year closes like a book. The light stays a little longer.",
    memory: {
      remember: ["A small forever.", "A moment, pressed between the pages before it could disappear."],
      proud: ["Something took root.", "Growth is sometimes simply this: a thing that wasn’t, now is."],
      first: ["A door I hadn’t opened.", "The familiar world made unfamiliar, just for a moment."],
      quest: ["Where the path loosened.", "A detour is still a way of moving toward something."],
      someone: ["A little light with a name.", "Some people leave warmth in the spaces they pass through."],
      learned: ["What settled into knowing.", "A lesson, carried lightly enough to keep."],
      next: ["Seeds for another season.", "A little of what was, becoming what comes next."],
      future: ["Words across a little distance.", "From this version of me, to the one still unfolding."],
    },
    fact: (h) => `${detail(h)} on ${h.source}. A number on the page; a rhythm underneath it.`,
  },
  Hype: {
    cover: "Your year. Your energy. Give yourself the headline.",
    opening: "Make some noise for this edition.", collection: "The receipts are in. You showed up.",
    milestones: "Put some respect on the progress.", milestoneNote: "That’s your win. Own it.",
    closing: "Next chapter. Same main character.", farewell: "Keep the momentum. There’s more you haven’t done yet.",
    memory: {
      remember: ["Put this in the highlight reel.", "This moment? It gets a permanent spot."],
      proud: ["You actually did that.", "No shrinking the win. Give yourself the credit."],
      first: ["New experience unlocked.", "You showed up for something new. That counts."],
      quest: ["Bonus chapter energy.", "You took the detour and brought back a story. We love range."],
      someone: ["Give them their flowers.", "The right people deserve a place in the highlight reel."],
      learned: ["That’s called levelling up.", "A lesson learned is something you get to take forward."],
      next: ["Keep that energy.", "You’re taking the good stuff into the next chapter."],
      future: ["A pep talk, from you.", "When you need a reminder, start right here."],
    },
    fact: (h) => `${detail(h)} on ${h.source}. Put it on the board. That’s part of your year.`,
  },
};
