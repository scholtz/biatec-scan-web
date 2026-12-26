// Masks words that are not suitable for children in free text written to the
// blockchain (asset names, units, notes). Display only: ids, addresses and
// links must never be passed through here.
//
// Keep biatec-charting-widget/src/profanity.ts identical to this file.

/** Fold case, accents and look-alike characters of one code point. */
function foldChar(char: string): string {
  if (char === "$") return "s";
  if (char === "@") return "a";
  return Array.from(char.normalize("NFKD"))[0].toLowerCase();
}

const LEET: Record<string, string> = { "0": "o", "1": "i", "3": "e", "4": "a", "5": "s" };

const fold = (text: string): string => Array.from(text, foldChar).join("");

/**
 * Strong words: masked wherever they occur, also inside a longer word
 * ("ShutTheFuckUp"). Only add a root that does not occur in ordinary words.
 * Each letter may be repeated ("fuuuck").
 */
const ROOTS = [
  "fuck",
  "shit(?!ake|o)", // not "shiitake", "Hashito"
  "bitch",
  "cunt",
  "nigg(?:a|er)",
  "faggot",
  "porn",
  "pussy",
  "whore",
  "slut",
  "dildo",
  "jizz",
  "penis",
  "vagina",
  "boob",
  "titty",
  "tittie",
  "asshole",
  "dickhead",
  "cocksuc",
  "blowjob",
  "handjob",
  "hentai",
  "pizd",
  "хуй",
  "пизд",
  "ебать",
  "бляд",
  "傻逼",
  "操你",
  "他妈的",
];

const ROOT_PATTERN = new RegExp(
  ROOTS.map((root) =>
    fold(root).replace(/(?<![\\?])(\p{L})/gu, "$1+"),
  ).join("|"),
  "gu",
);

/**
 * Words that are also part of harmless ones ("class", "cocktail", "analog"):
 * masked only as a whole word or camel-case part.
 */
const WORDS = new Set(
  [
    "anal",
    "anus",
    "arse",
    "ass",
    "asses",
    "bastard",
    "cock",
    "cocks",
    "crap",
    "cum",
    "dick",
    "dicks",
    "fag",
    "fags",
    "fuk",
    "fukit",
    "horny",
    "milf",
    "nazi",
    "nude",
    "nudes",
    "orgasm",
    "piss",
    "rape",
    "rapes",
    "rapist",
    "retard",
    "retards",
    "semen",
    "sex",
    "sexy",
    "stfu",
    "tit",
    "tits",
    "twat",
    "wank",
    "wanker",
    "wtf",
    "xxx",
    "hitler",
    // compounds seen on chain that have no word boundary to split on
    "bigcock",
    "bigdick",
    "crazycock",
    "cumwave",
    "fishdick",
    "fishdicks",
    "nigalarp",
    // other languages of the app
    "chuj",
    "kokot",
    "kurva",
    "kurwa",
    "mierda",
    "puta",
    "joder",
    "fick",
    "fotze",
    "scheisse",
    "сука",
  ].map(fold),
);

/** "asscoin", "titTOKEN": a listed word glued to the usual asset suffix. */
const SUFFIX = /(?:coin|token)s?$/;

// Runs of letters, digits and the look-alikes; everything else separates words.
const CHUNK = /[\p{L}\p{M}\p{N}$@]+/gu;
// Camel-case / digit boundaries inside a chunk: "AssCoin", "XMLPorn", "cum2".
const PART =
  /\p{Lu}+(?!\p{Ll})|\p{Lu}?\p{Ll}+|\p{N}+|[^\p{Lu}\p{Ll}\p{N}]+/gu;

/** How many leading characters of `word` are a listed word (0 = none). */
function listedLength(word: string): number {
  if (WORDS.has(word)) return word.length;
  const stem = word.replace(SUFFIX, "");
  return WORDS.has(stem) ? stem.length : 0;
}

/** Keep the first character, so different assets stay distinguishable. */
function star(chars: string[], start: number, end: number): void {
  for (let i = start + 1; i < end; i++) chars[i] = "*";
}

function maskChunk(chunk: string): string {
  const chars = Array.from(chunk);
  const hasLetter = /\p{L}/u.test(chunk);
  // One folded code unit per code point, so match indexes line up with chars.
  const folded = chars
    .map((char) => {
      const f = foldChar(char);
      const mapped = hasLetter ? (LEET[f] ?? f) : f;
      return mapped.length === 1 ? mapped : " ";
    })
    .join("");

  for (const match of folded.matchAll(ROOT_PATTERN)) {
    star(chars, match.index, match.index + match[0].length);
  }

  // The chunk as a whole ("FukIt"), also without a cashtag "$" / "@" prefix,
  // then each of its camel-case parts.
  const prefix = /^[$@]*/.exec(chunk)![0].length;
  for (const start of prefix ? [0, prefix] : [0]) {
    star(chars, start, start + listedLength(folded.slice(start)));
  }
  for (const part of chunk.matchAll(PART)) {
    const start = Array.from(chunk.slice(0, part.index)).length;
    const end = start + Array.from(part[0]).length;
    star(chars, start, start + listedLength(folded.slice(start, end)));
  }
  return chars.join("");
}

export function maskProfanity(text: string): string {
  return text.replace(CHUNK, maskChunk);
}
