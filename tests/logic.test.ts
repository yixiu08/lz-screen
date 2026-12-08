import { describe, expect, it } from 'vitest';
import { classifyGift } from '../src/logic/gifts';
import { formatScore, truncateName } from '../src/logic/format';
import { parseInbound, normalizeBoard } from '../src/logic/messages';
import { applyRankMessage, sumScores } from '../src/logic/rank';
import { fitContain } from '../src/logic/scale';
import { eliminateLowest, seedAnchors, tickAnchorScores } from '../src/logic/simulate';
import { LEFT_ANCHORS } from '../src/data/presets';

describe('format', () => {
  it('groups scores in a stable en-US format', () => {
    expect(formatScore(1234567)).toBe('1,234,567');
    expect(formatScore(1.6)).toBe('2');
    expect(formatScore(Number.NaN)).toBe('0');
  });

  it('truncates by code point and keeps short names', () => {
    expect(truncateName('艾米酱', 8)).toBe('艾米酱');
    expect(truncateName('情久传媒情久传', 6)).toBe('情久传媒情...');
    expect(truncateName('abcd', 3)).toBe('ab...');
  });
});

describe('rank messages', () => {
  const rooms = [
    { roomId: 1, score: 0, rank: 1, out: false },
    { roomId: 2, score: 50, rank: 2, out: false },
  ];

  it('updates everyone when the finalist list is empty', () => {
    const updates = applyRankMessage(rooms, {
      finalists: [],
      items: [
        { roomId: 1, score: 10, rank: 2 },
        { roomId: 2, score: 80, rank: 1 },
      ],
    });
    expect(updates).toEqual([
      { roomId: 1, score: 10, rank: 2, out: false, justEliminated: false },
      { roomId: 2, score: 80, rank: 1, out: false, justEliminated: false },
    ]);
  });

  it('eliminates a room missing from finalists without wiping a known score', () => {
    const updates = applyRankMessage(rooms, {
      finalists: [1],
      items: [
        { roomId: 1, score: 20, rank: 1 },
        { roomId: 2, score: 99, rank: 2 },
      ],
    });
    expect(updates).toEqual([
      { roomId: 1, score: 20, rank: 1, out: false, justEliminated: false },
      { roomId: 2, score: 50, rank: 2, out: true, justEliminated: true },
    ]);
  });

  it('still writes the first score when an unseen room is already out of the match', () => {
    const updates = applyRankMessage([{ roomId: 3, score: 0, rank: 1, out: false }], {
      finalists: [9],
      items: [{ roomId: 3, score: 40, rank: 4 }],
    });
    expect(updates[0]).toMatchObject({ score: 40, rank: 4, out: true, justEliminated: true });
  });

  it('keeps elimination sticky when the room later returns to the list', () => {
    const updates = applyRankMessage([{ roomId: 2, score: 50, rank: 2, out: true }], {
      finalists: [2],
      items: [{ roomId: 2, score: 70, rank: 1 }],
    });
    expect(updates[0]).toMatchObject({ score: 70, out: true, justEliminated: false });
  });

  it('sums every item, including rooms that are not on this screen', () => {
    expect(sumScores([{ score: 10 }, { score: 15 }, { score: Number.NaN }])).toBe(25);
  });
});

describe('gifts', () => {
  it('keeps the 2017 thresholds', () => {
    expect(classifyGift({ user: 'a', anchor: 'b', count: 100, itemType: 'yzcmgrp' })).toMatchObject(
      {
        side: false,
        danmu: true,
        big: false,
      },
    );
    expect(
      classifyGift({ user: 'a', anchor: 'b', count: 3344, itemType: 'yzcmghp' }),
    ).toMatchObject({
      side: true,
      danmu: true,
      big: false,
    });
    expect(
      classifyGift({ user: 'a', anchor: 'b', count: 9999, itemType: 'yzcmgrp' }),
    ).toMatchObject({
      side: true,
      big: true,
    });
    expect(
      classifyGift({ user: 'a', anchor: 'b', count: 20000, itemType: 'yzcmmfp' }),
    ).toMatchObject({
      side: false,
      danmu: false,
      big: false,
    });
  });
});

describe('scale', () => {
  it('letterboxes the wider view', () => {
    const fit = fitContain(2000, 500, 1000, 500);
    expect(fit.scale).toBe(1);
    expect(fit.offsetX).toBe(500);
    expect(fit.offsetY).toBe(0);
  });
});

describe('simulation', () => {
  it('drops the lowest surviving room out of the finalist list', () => {
    const anchors = seedAnchors(LEFT_ANCHORS);
    const message = eliminateLowest(anchors);
    expect(message).not.toBeNull();
    const lowest = [...anchors].sort((a, b) => a.score - b.score)[0];
    expect(message?.finalists.includes(lowest.roomId)).toBe(false);
    expect(message?.finalists).toHaveLength(anchors.length - 1);
  });

  it('increases score without eliminating on a rank tick', () => {
    const anchors = seedAnchors(LEFT_ANCHORS);
    const before = anchors.reduce((sum, anchor) => sum + anchor.score, 0);
    const message = tickAnchorScores(anchors, () => 0);
    const after = message.items.reduce((sum, item) => sum + item.score, 0);
    expect(after).toBeGreaterThan(before);
    expect(message.finalists).toHaveLength(anchors.length);
  });
});

describe('inbound messages', () => {
  it('parses rank and gift frames and ignores junk', () => {
    const rank = parseInbound(
      JSON.stringify({
        type: 'eventroomrank',
        msg: { f: [2], items: [{ roomId: 2, score: 8, rank: 1, name: '破狼' }] },
      }),
    );
    expect(rank).toEqual({
      kind: 'rank',
      total: 8,
      message: { finalists: [2], items: [{ roomId: 2, score: 8, rank: 1, name: '破狼' }] },
    });

    const gift = parseInbound(
      JSON.stringify({
        type: 'gift',
        msg: { itemType: 'yzcmgrp', number: 3344, hostName: '破狼', user: { username: '南风' } },
      }),
    );
    expect(gift).toEqual({
      kind: 'gift',
      gift: { user: '南风', anchor: '破狼', count: 3344, itemType: 'yzcmgrp' },
    });
    expect(parseInbound('not-json')).toBeNull();
    expect(parseInbound('{"type":"other","msg":{}}')).toBeNull();
  });

  it('reads guild and user boards from either a bare array or a data envelope', () => {
    expect(normalizeBoard([{ name: '情久', score: 3 }, { userName: 'skip' }], 'name')).toEqual([
      { name: '情久', score: 3, hue: expect.any(Number) },
    ]);
    expect(
      normalizeBoard({ data: [{ userName: '轻轻摇摆', score: '12' }] }, 'userName')[0],
    ).toMatchObject({
      name: '轻轻摇摆',
      score: 12,
    });
  });
});
