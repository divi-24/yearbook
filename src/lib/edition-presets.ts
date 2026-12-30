export const themeIds = ["editorial", "scrapbook", "afterhours", "golden", "blueprint", "pop", "cinema"] as const;
export const toneIds = ["Wholesome", "Funny", "Roast", "Nostalgic", "Cinematic", "Poetic", "Hype"] as const;
export const looks = [
  { id: "editorial", name: "Editorial", detail: "Clean & timeless", note: "Quiet confidence. A modern classic." },
  { id: "scrapbook", name: "Scrapbook", detail: "Playful & personal", note: "A little messy. A lot of heart." },
  { id: "afterhours", name: "Afterhours", detail: "Electric & nocturnal", note: "For a year that glows differently after dark." },
  { id: "golden", name: "Golden", detail: "Warm & nostalgic", note: "Like an afternoon you wish could last forever." },
  { id: "blueprint", name: "Blueprint", detail: "Precise & curious", note: "A field guide to the life you’re building." },
  { id: "pop", name: "Pop", detail: "Loud & unapologetic", note: "Big feelings. Bright pages. Absolutely you." },
  { id: "cinema", name: "Cinema", detail: "Rich & cinematic", note: "Your year deserves the opening credits." },
] as const;
export const voices = [
  { id: "Wholesome", mark: "♡", detail: "A little warmth in every margin." },
  { id: "Funny", mark: "☺", detail: "Your year, with the comic timing." },
  { id: "Roast", mark: "♨", detail: "Affectionate slander. Receipts included." },
  { id: "Nostalgic", mark: "◷", detail: "Already feels like the good old days." },
  { id: "Cinematic", mark: "▶", detail: "Every detour gets its movie moment." },
  { id: "Poetic", mark: "✧", detail: "Small moments, a little more wonder." },
  { id: "Hype", mark: "↗", detail: "The friend cheering from the front row." },
] as const;
