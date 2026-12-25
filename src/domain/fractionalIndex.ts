/**
 * Base-62 lexicographical fractional indexing (ASCII-ordered alphabet).
 * Moving or inserting an issue updates ONLY 1 rank string in O(1) time.
 *
 * Invariant: No valid rank ever ends with DIGITS[0] ('0'), ensuring an
 * infinite dense order where a midpoint always exists between any two ranks.
 */
const DIGITS = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';
const BASE = DIGITS.length; // 62
const ZERO_CHAR = DIGITS[0]!; // '0'
const MID_CHAR = DIGITS[Math.floor(BASE / 2)]!; // 'V'

function getDigitIndex(char: string): number {
  const idx = DIGITS.indexOf(char);
  if (idx === -1) {
    throw new Error(`Invalid fractional index character: "${char}"`);
  }
  return idx;
}

function validateRank(rank: string): void {
  if (rank.length === 0) return;
  if (rank.endsWith(ZERO_CHAR)) {
    throw new Error(
      `Invalid fractional rank "${rank}": trailing "${ZERO_CHAR}" is forbidden`,
    );
  }
  for (let i = 0; i < rank.length; i++) {
    getDigitIndex(rank[i]!);
  }
}

function midpoint(a: string, b: string): string {
  if (b !== '' && a >= b) {
    throw new Error(
      `Invalid rank order: prev "${a}" must be lexicographically < next "${b}"`,
    );
  }

  if (b !== '') {
    let commonPrefixLen = 0;
    while ((a[commonPrefixLen] ?? ZERO_CHAR) === b[commonPrefixLen]) {
      commonPrefixLen++;
    }
    if (commonPrefixLen > 0) {
      return (
        b.slice(0, commonPrefixLen) +
        midpoint(a.slice(commonPrefixLen), b.slice(commonPrefixLen))
      );
    }
  }

  const digitA = a !== '' ? getDigitIndex(a[0]!) : 0;
  const digitB = b !== '' ? getDigitIndex(b[0]!) : BASE;

  if (digitB - digitA > 1) {
    const midIndex = Math.round(0.5 * (digitA + digitB));
    return DIGITS[midIndex]!;
  }

  if (b.length > 1) {
    return b.slice(0, 1);
  }

  return DIGITS[digitA]! + midpoint(a.slice(1), '');
}

/**
 * Generates a lexicographical rank strictly between `prev` and `next`.
 * - `generateRankBetween(undefined, undefined)` -> initial middle rank (`"V"`)
 * - `generateRankBetween(undefined, firstRank)` -> prepend before `firstRank`
 * - `generateRankBetween(lastRank, undefined)`  -> append after `lastRank`
 * - `generateRankBetween(prevRank, nextRank)`   -> insert strictly between `prevRank` and `nextRank`
 */
export function generateRankBetween(prev?: string, next?: string): string {
  const cleanPrev = prev ?? '';
  const cleanNext = next ?? '';

  validateRank(cleanPrev);
  validateRank(cleanNext);

  if (cleanPrev === '' && cleanNext === '') {
    return MID_CHAR;
  }

  return midpoint(cleanPrev, cleanNext);
}

/**
 * Generates `count` strictly increasing, compact base-62 ranks in O(count) time.
 * Uses prefix 'M' + 3 base-62 digits + 'V' suffix (capacity 238,328 items),
 * leaving ample headroom below 'M' for prepends and above 'M' for appends.
 */
export function generateInitialRanks(count: number): string[] {
  if (count <= 0) return [];
  if (count > BASE * BASE * BASE) {
    throw new Error(`Count ${count} exceeds 3-digit base-62 initial block capacity`);
  }

  const ranks = new Array<string>(count);
  for (let i = 0; i < count; i++) {
    const d0 = DIGITS[i % BASE]!;
    const d1 = DIGITS[Math.floor(i / BASE) % BASE]!;
    const d2 = DIGITS[Math.floor(i / (BASE * BASE)) % BASE]!;
    ranks[i] = `M${d2}${d1}${d0}${MID_CHAR}`;
  }
  return ranks;
}

export function compareRanks(a: string, b: string): number {
  if (a === b) return 0;
  return a < b ? -1 : 1;
}
