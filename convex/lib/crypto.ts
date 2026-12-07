const ADJECTIVES = [
  "Snowy",
  "Jingle",
  "Frosty",
  "Sparkly",
  "Cozy",
  "Merry",
  "Twinkle",
  "Peppermint",
  "Ginger",
  "Holly",
  "Tinsel",
  "Cocoa",
  "Jolly",
  "Festive",
  "Starry",
  "Cinnamon",
  "Golden",
  "Winter",
  "Sugarplum",
  "Nutmeg",
  "Cranberry",
  "Snuggly",
  "Cheerful",
  "Glistening",
  "Crisp",
  "Spiced",
  "Velvet",
  "Silver",
  "Fluffy",
  "Bright",
];

const NOUNS = [
  "Penguin",
  "Reindeer",
  "Elf",
  "Star",
  "Robin",
  "Snowman",
  "Cookie",
  "Bell",
  "Mitten",
  "Comet",
  "Pinecone",
  "Lantern",
  "Snowball",
  "Garland",
  "Stocking",
  "Nutcracker",
  "Sleigh",
  "Snowflake",
  "Wreath",
  "Candle",
  "Cardinal",
  "Yeti",
  "Moose",
  "Acorn",
  "Pudding",
  "Chestnut",
  "Muffin",
  "Cupcake",
  "Narwhal",
  "Gingerbread",
];

/** Compute a lowercase SHA-256 hex digest using Web Crypto. */
export async function sha256Hex(input: string): Promise<string> {
  const encoded = new TextEncoder().encode(input);
  const hashBuffer = await crypto.subtle.digest("SHA-256", encoded);
  const bytes = new Uint8Array(hashBuffer);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

/** Generate a cryptographically random hex token. */
export function randomTokenHex(byteLength = 24): string {
  const bytes = new Uint8Array(byteLength);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

/** Generate a random 4-digit numeric PIN string. */
export function randomPin4(): string {
  const arr = new Uint32Array(1);
  crypto.getRandomValues(arr);
  const num = arr[0] % 10000;
  return String(num).padStart(4, "0");
}

/** Generate a festive Christmas codename that does not collide with `exclude`. */
export function generateCodename(exclude: Set<string> = new Set()): string {
  const arr = new Uint32Array(3);
  for (let attempt = 0; attempt < 100; attempt++) {
    crypto.getRandomValues(arr);
    const adj = ADJECTIVES[arr[0] % ADJECTIVES.length];
    const noun = NOUNS[arr[1] % NOUNS.length];
    const num = 10 + (arr[2] % 90);
    const candidate = `${adj}${noun}${num}`;
    if (!exclude.has(candidate)) {
      return candidate;
    }
  }
  return `FestiveElf${Date.now() % 10000}`;
}

/** Validate a 4–7 letter alphabetic task password. */
export function isValidTaskPassword(word: string): boolean {
  return /^[a-zA-Z]{4,7}$/.test(word.trim());
}

/** Return the current UTC YYYY-MM-DD day key (or override for testing). */
export function todayDayKey(): string {
  return new Date().toISOString().slice(0, 10);
}

/** Fisher-Yates shuffle using crypto.getRandomValues. */
export function cryptoShuffle<T>(items: T[]): T[] {
  const copy = [...items];
  const rand = new Uint32Array(1);
  for (let i = copy.length - 1; i > 0; i--) {
    crypto.getRandomValues(rand);
    const j = rand[0] % (i + 1);
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}
