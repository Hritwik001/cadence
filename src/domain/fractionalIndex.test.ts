import { describe, expect, it } from 'vitest';
import { compareRanks, generateInitialRanks, generateRankBetween } from './fractionalIndex';
import { generateSeedIssues } from './seedGenerator';

describe('fractionalIndex — O(1) base-62 lexicographical ranking', () => {
  it('returns the canonical midpoint rank when both bounds are omitted', () => {
    const first = generateRankBetween();
    expect(first).toBe('V');
    expect(first.endsWith('0')).toBe(false);
  });

  it('generates a strict midpoint between two distinct ranks', () => {
    const r1 = generateRankBetween(undefined, undefined); // 'V'
    const r2 = generateRankBetween(r1, undefined); // > 'V'
    const mid = generateRankBetween(r1, r2);

    expect(mid > r1).toBe(true);
    expect(mid < r2).toBe(true);
    expect(compareRanks(r1, mid)).toBe(-1);
    expect(compareRanks(r2, mid)).toBe(1);
    expect(compareRanks(mid, mid)).toBe(0);
  });

  it('handles tricky prefix & single-digit adjacency edge cases without trailing zero', () => {
    const betweenPrefix = generateRankBetween('a', 'a1');
    expect(betweenPrefix > 'a').toBe(true);
    expect(betweenPrefix < 'a1').toBe(true);
    expect(betweenPrefix.endsWith('0')).toBe(false);

    const betweenCarry = generateRankBetween('1z', '2');
    expect(betweenCarry > '1z').toBe(true);
    expect(betweenCarry < '2').toBe(true);
    expect(betweenCarry.endsWith('0')).toBe(false);

    const shortened = generateRankBetween('1', '2V');
    expect(shortened).toBe('2');
    expect(shortened > '1').toBe(true);
    expect(shortened < '2V').toBe(true);
  });

  it('supports 150 consecutive prepends without collision or order violation', () => {
    const ranks: string[] = [generateRankBetween()];
    for (let i = 0; i < 150; i++) {
      const nextPrepend = generateRankBetween(undefined, ranks[0]);
      expect(nextPrepend < ranks[0]!).toBe(true);
      expect(nextPrepend.endsWith('0')).toBe(false);
      ranks.unshift(nextPrepend);
    }

    const unique = new Set(ranks);
    expect(unique.size).toBe(151);

    const sorted = [...ranks].sort(compareRanks);
    expect(sorted).toEqual(ranks);
  });

  it('supports 150 consecutive appends without collision or order violation', () => {
    const ranks: string[] = [generateRankBetween()];
    for (let i = 0; i < 150; i++) {
      const currentLast = ranks[ranks.length - 1]!;
      const nextAppend = generateRankBetween(currentLast, undefined);
      expect(nextAppend > currentLast).toBe(true);
      expect(nextAppend.endsWith('0')).toBe(false);
      ranks.push(nextAppend);
    }

    const unique = new Set(ranks);
    expect(unique.size).toBe(151);

    const sorted = [...ranks].sort(compareRanks);
    expect(sorted).toEqual(ranks);
  });

  it('supports 100 repeated bisections between the same narrow pair', () => {
    let lower = 'M000V';
    const upper = 'M001V';
    const seen = new Set<string>([lower, upper]);

    for (let i = 0; i < 100; i++) {
      const mid = generateRankBetween(lower, upper);
      expect(mid > lower).toBe(true);
      expect(mid < upper).toBe(true);
      expect(seen.has(mid)).toBe(false);
      seen.add(mid);
      lower = mid;
    }
  });

  it('generates 50,000 strictly monotonic initial ranks', () => {
    expect(generateInitialRanks(0)).toEqual([]);
    const ranks = generateInitialRanks(50_000);
    expect(ranks).toHaveLength(50_000);

    for (let i = 1; i < ranks.length; i++) {
      expect(ranks[i]! > ranks[i - 1]!).toBe(true);
    }

    // Verify O(1) prepend before #0 and append after #49,999
    const beforeFirst = generateRankBetween(undefined, ranks[0]);
    const afterLast = generateRankBetween(ranks[49_999], undefined);
    expect(beforeFirst < ranks[0]!).toBe(true);
    expect(afterLast > ranks[49_999]!).toBe(true);
  });

  it('throws descriptive errors on invalid bounds, trailing zeros, or invalid chars', () => {
    expect(() => generateRankBetween('b', 'a')).toThrow(/Invalid rank order/);
    expect(() => generateRankBetween('a', 'a')).toThrow(/Invalid rank order/);
    expect(() => generateRankBetween('a0', 'b')).toThrow(/trailing "0" is forbidden/);
    expect(() => generateRankBetween('a$b', 'c')).toThrow(/Invalid fractional index/);
    expect(() => generateInitialRanks(300_000)).toThrow(/exceeds 3-digit base-62/);
  });

  it('generates deterministic realistic engineering seed issues across all statuses & priorities', () => {
    const batchA = generateSeedIssues(500, 42);
    const batchB = generateSeedIssues(500, 42);

    expect(batchA).toEqual(batchB);
    expect(batchA[0]?.key).toBe('CAD-1001');
    expect(batchA[499]?.key).toBe('CAD-1500');

    const statuses = new Set(batchA.map((i) => i.status));
    const priorities = new Set(batchA.map((i) => i.priority));
    expect(statuses.size).toBe(4);
    expect(priorities.size).toBe(4);
  });
});
