// Masks words that are not suitable for children in free text written to the
// blockchain (asset names, units, notes). Display only: ids, addresses and
// links must never be passed through here.
//
// Keep biatec-charting-widget/src/profanity.ts identical to this file.

/** Fold case, accents and look-alike characters of one code point. */
function foldChar(char: string): string {
  if (char === "$") return "s";
  if (char === "@") return "a";
  const base = Array.from(char.normalize("NFKD"))[0];
  // Cyrillic й and ё are letters of their own, not accented и and е.
  return (/\p{Script=Cyrillic}/u.test(base) ? char : base).toLowerCase();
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
  "shit",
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
  "хуе",
  "пизд",
  "ебать",
  "бляд",
  "傻逼",
  "操你",
  "他妈的",
];

// Each letter may repeat, so every letter takes a "+" (ROOTS has no letters that
// are regex syntax). Not Chinese: "他妈妈的" (his mother's) is a different phrase.
const ROOT_PATTERN = new RegExp(
  ROOTS.map((root) => fold(root).replace(/\p{L}/gu, (l) => (/\p{Script=Han}/u.test(l) ? l : `${l}+`))).join("|"),
  "gu",
);

/** Ordinary words and names that happen to contain a root. */
const ALLOWED_PATTERN =
  /harshit|akshit|takeshita|dikshit|kshitij|shital|shitij|mishit|nishit|cashit|hashit|ashita|yoshito|matsushita|yamashita|kinoshita|shiitake|shitake|scunthorpe|snigger|penistone|pussywillow|bitchat|bitchart|booboo|bitchain|openisland|popornot/g;

/**
 * Roots that are innocent inside a longer word ("застрахуй" = insure,
 * "колебаться" = hesitate): only at a word start or after a usual prefix.
 */
const WORD_START_ROOT = /^(?:ху+[йе]|е+б+а+т)/;
const WORD_START_PREFIXES = new Set([
  "", "на", "по", "о", "за", "вы", "у", "до", "про", "пере", "отъ", "разъ", "съ", "подъ", "долбо",
]);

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
    "nazis",
    "cumshot",
    "cumshots",
    "bastards",
    "orgasms",
    "rapists",
    "twats",
    "wankers",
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

// Runs of letters, digits, look-alikes and the invisible characters that can be
// put between letters; everything else separates words.
const CHUNK = /[\p{L}\p{M}\p{N}\p{Cf}$@]+/gu;
const INVISIBLE = /^[\p{M}\p{Cf}]$/u;
// Camel-case / digit boundaries inside a chunk: "AssCoin", "XMLPorn", "cum2".
const PART =
  /\p{Lu}+(?!\p{Ll})|\p{Lu}?\p{Ll}+|\p{N}+|[^\p{Lu}\p{Ll}\p{N}]+/gu;
/** What may follow a root that was written as several words: "BlowJobs". */
const ENDING = /^(?:s|er|ers|ed|ing|coins?|tokens?)?$/;
// Addresses, transaction ids, hex and IPFS ids are identifiers: never altered.
// A real address or id practically always has a digit; shouted words do not.
const IDENTIFIER =
  /(\b(?:(?=[A-Z]*[2-7])(?:[A-Z2-7]{58}|[A-Z2-7]{52})|0x[0-9a-fA-F]+|Qm[1-9A-HJ-NP-Za-km-z]{44}|baf[a-z2-7]{50,})\b)/;
/**
 * "BitChain", "iLoveIt", "NewsHitV2": capitals that really separate words,
 * unlike "sHiT".
 */
// Matches the longest such prefix. No nested quantifier may overlap another
// (digits are taken one by one): chain text must not cause backtracking.
const CAMEL_CASE = /^(?:\p{Ll}{2,})?(?:\p{Lu}+\p{Ll}+|\p{N})*/u;
/** Longer runs of one letter are cut, which also bounds regex backtracking. */
const MAX_REPEAT = 3;

/** A visible letter and the range of code points of the chunk it stands for. */
interface Letter {
  char: string;
  folded: string;
  from: number;
  to: number;
}

/** Digits stand for letters in "5h1t" and "a55", not in "455" or "53x". */
function readsAsLeet(chunk: string): boolean {
  if (/^[$@]*\p{L}/u.test(chunk)) return true;
  const count = (pattern: RegExp) => chunk.match(pattern)?.length ?? 0;
  const letters = count(/\p{L}/gu);
  return letters > 0 && letters >= count(/\p{N}/gu);
}

function readLetters(chars: string[], leet: boolean): Letter[] {
  const letters: Letter[] = [];
  const toLetter = (char: string, from: number, to: number): Letter => {
    const f = foldChar(char);
    const mapped = leet ? (LEET[f] ?? f) : f;
    // One UTF-16 unit per letter, so match indexes are letter indexes.
    return { char, folded: mapped.length === 1 ? mapped : " ", from, to };
  };
  chars.forEach((char, i) => {
    const previous: Letter | undefined = letters[letters.length - 1];
    if (INVISIBLE.test(char)) {
      if (!previous) return;
      // A decomposed й / ё is composed again.
      const composed = (previous.char + char).normalize("NFC");
      if (/^[йёЙЁ]$/.test(composed)) {
        letters[letters.length - 1] = toLetter(composed, previous.from, i);
      } else previous.to = i;
      return;
    }
    const letter = toLetter(char, i, i);
    const run = letters.slice(-MAX_REPEAT);
    if (run.length === MAX_REPEAT && run.every((l) => l.folded === letter.folded)) {
      previous!.to = i;
      return;
    }
    letters.push(letter);
  });
  return letters;
}

/** How many leading characters of `word` are a listed word (0 = none). */
function listedLength(word: string): number {
  if (WORDS.has(word)) return word.length;
  const stem = word.replace(SUFFIX, "");
  return WORDS.has(stem) ? stem.length : 0;
}

/** Ranges [start, end) of the strong words to mask. */
function findRoots(letters: Letter[], folded: string): [number, number][] {
  const allowed = Array.from(folded.matchAll(ALLOWED_PATTERN), (m) => [
    m.index,
    m.index + m[0].length,
  ]);
  // Positions where a capital follows a small letter ("Bit|Chain").
  const joins: number[] = [];
  for (let i = 1; i < letters.length; i++) {
    if (/\p{Ll}/u.test(letters[i - 1].char) && /\p{Lu}/u.test(letters[i].char)) {
      joins.push(i);
    }
  }
  // How many letters from the start are camel case, computed once per chunk.
  const text = letters.map((l) => l.char).join("");
  let camelLength = Array.from(CAMEL_CASE.exec(text)![0]).length;
  // A closing acronym is a word too ("OpenISP", "BitCHF"), but only after a
  // real one: "FuCK" is not.
  const acronym = /\p{Lu}\p{Ll}{2,}(\p{Lu}{2,})$/u.exec(text);
  if (acronym && Array.from(text.slice(0, -acronym[1].length)).length === camelLength) {
    camelLength = letters.length;
  }
  const found: [number, number][] = [];
  for (const match of folded.matchAll(ROOT_PATTERN)) {
    const start = match.index;
    const end = start + match[0].length;
    if (allowed.some(([from, to]) => start >= from && end <= to)) continue;
    if (WORD_START_ROOT.test(match[0])) {
      const wordStart = Math.max(0, ...joins.filter((join) => join <= start));
      if (!WORD_START_PREFIXES.has(folded.slice(wordStart, start))) continue;
    }
    // Across a join only whole words count: "BlowJob", but not "BitChain".
    if (joins.some((join) => join > start && join < end)) {
      const startsWord = start === 0 || joins.includes(start);
      const next = joins.find((join) => join >= end) ?? letters.length;
      // Judged up to the end of that word: what follows ("NFT") says nothing.
      if (next <= camelLength && (!startsWord || !ENDING.test(folded.slice(end, next)))) {
        continue;
      }
    }
    found.push([start, end]);
  }
  return found;
}

/** Slovak and Czech words that only look listed once the accent is removed. */
const ACCENTED_HARMLESS = new Set(["horný", "horná", "nudě"]);

function maskChunk(chunk: string): string {
  if (ACCENTED_HARMLESS.has(chunk.normalize("NFC").toLowerCase())) return chunk;
  const chars = Array.from(chunk);
  const letters = readLetters(chars, readsAsLeet(chunk));
  const foldedText = () => letters.map((letter) => letter.folded).join("");

  /** Keep the first character, so different assets stay distinguishable. */
  const star = (start: number, end: number): void => {
    if (end <= start) return;
    for (let i = letters[start].from + 1; i <= letters[end - 1].to; i++) {
      chars[i] = "*";
    }
    for (let i = start + 1; i < end; i++) {
      letters[i].char = letters[i].folded = "*";
    }
  };

  for (const [start, end] of findRoots(letters, foldedText())) star(start, end);

  // Then the listed words: the chunk as a whole ("FukIt"), also without a
  // cashtag "$" / "@" prefix, then each of its camel-case parts. Parts are read
  // after the roots were starred, so "FUCKASS" loses both words.
  const folded = foldedText();
  const text = letters.map((letter) => letter.char).join("");
  const prefix = /^[$@]*/.exec(text)![0].length;
  for (const start of prefix ? [0, prefix] : [0]) {
    star(start, start + listedLength(folded.slice(start)));
  }
  let start = 0;
  for (const [part] of text.matchAll(PART)) {
    const end = start + Array.from(part).length;
    // Numbers are not leetspeak on their own: "Room455".
    if (!/^\p{N}+$/u.test(part)) {
      star(start, start + listedLength(folded.slice(start, end)));
    }
    start = end;
  }
  return chars.join("");
}

export function maskProfanity(text: string): string {
  return text
    .split(IDENTIFIER)
    .map((piece, i) => (i % 2 ? piece : piece.replace(CHUNK, maskChunk)))
    .join("");
}
