import type { AnchorState, BoardEntry, GiftInput, RankMessage } from '../types';

export function seedAnchors(
  seeds: readonly { name: string; roomId: number; hue: number }[],
): AnchorState[] {
  return seeds.map((seed, index) => ({
    ...seed,
    score: (seeds.length - index) * 186_000 + 48_000,
    rank: index + 1,
    out: false,
    flip: 0,
  }));
}

export function messageFromAnchors(
  anchors: readonly AnchorState[],
  finalistIds?: number[],
): RankMessage {
  const finalists =
    finalistIds ?? anchors.filter((anchor) => !anchor.out).map((anchor) => anchor.roomId);
  return {
    finalists,
    items: anchors.map((anchor) => ({
      roomId: anchor.roomId,
      score: anchor.score,
      rank: anchor.rank,
    })),
  };
}

/** Bump two surviving rooms, then rebuild ranks from the scoreboard. */
export function tickAnchorScores(
  anchors: readonly AnchorState[],
  random: () => number,
): RankMessage {
  const next = anchors.map((anchor) => ({ ...anchor }));
  const alive = next.filter((anchor) => !anchor.out);
  const picks = alive.length > 0 ? alive : next;
  const times = Math.min(2, picks.length);
  for (let i = 0; i < times; i += 1) {
    const pick = picks[Math.floor(random() * picks.length)];
    pick.score += 800 + Math.floor(random() * 12_000);
  }
  assignRanks(next);
  return messageFromAnchors(next);
}

/** Drop the lowest surviving room out of `finalists`. Score is kept (sticky elimination). */
export function eliminateLowest(anchors: readonly AnchorState[]): RankMessage | null {
  const alive = anchors.filter((anchor) => !anchor.out);
  if (alive.length <= 1) return null;
  let lowest = alive[0];
  for (const anchor of alive) {
    if (anchor.score < lowest.score) lowest = anchor;
  }
  const finalists = alive
    .filter((anchor) => anchor.roomId !== lowest.roomId)
    .map((anchor) => anchor.roomId);
  return messageFromAnchors(anchors, finalists);
}

/** Elimination from the rank feed is sticky. Revival is an explicit local action. */
export function reviveAnchors(anchors: AnchorState[]): void {
  for (const anchor of anchors) anchor.out = false;
  assignRanks(anchors);
}

export function jitterBoard(rows: readonly BoardEntry[], random: () => number): BoardEntry[] {
  const next = rows.map((row) => ({
    ...row,
    score: Math.max(0, Math.round(row.score * (0.96 + random() * 0.1) + random() * 8000)),
  }));
  next.sort((a, b) => b.score - a.score);
  return next;
}

export function randomGift(random: () => number, mode: 'mix' | 'big'): GiftInput {
  const roll = random();
  const itemType = roll < 0.12 ? 'yzcmmfp' : roll < 0.55 ? 'yzcmgrp' : 'yzcmghp';
  let count = 100 + Math.floor(random() * 3000);
  if (mode === 'big' || random() < 0.18) count = 9999 + Math.floor(random() * 5000);
  else if (random() < 0.7) count = 3344 + Math.floor(random() * 4000);
  const users = ['轻轻摇摆', '星河', '夜航船', '不回头', '南风', '阿栗'];
  const anchors = ['艾米酱', '小仙桃', '破狼', '金禾', '珮瑜', '锐雯'];
  return {
    user: users[Math.floor(random() * users.length)],
    anchor: anchors[Math.floor(random() * anchors.length)],
    count,
    itemType,
  };
}

function assignRanks(anchors: AnchorState[]): void {
  const order = [...anchors].sort((a, b) => b.score - a.score || a.roomId - b.roomId);
  order.forEach((anchor, index) => {
    anchor.rank = index + 1;
  });
}
