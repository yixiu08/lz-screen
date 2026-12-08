import type { AnchorState, RankMessage, RankUpdate } from '../types';

interface RoomState {
  roomId: number;
  score: number;
  rank: number;
  out: boolean;
}

/**
 * Apply one `eventroomrank` snapshot.
 *
 * `finalists` (`msg.f`) is the rooms still in the match. A room missing from a non-empty
 * list is eliminated once. Its score is written on that path only when it is still 0
 * (first paint). An empty finalist list updates every matched room and eliminates nobody.
 * Elimination is sticky: later snapshots do not flip a card back to the front.
 */
export function applyRankMessage(rooms: readonly RoomState[], message: RankMessage): RankUpdate[] {
  const byId = new Map(message.items.map((item) => [item.roomId, item]));
  const finalists = message.finalists;
  const useFinalists = finalists.length > 0;
  const updates: RankUpdate[] = [];

  for (const room of rooms) {
    const item = byId.get(room.roomId);
    if (!item) continue;

    let out = room.out;
    let justEliminated = false;
    let applyScore = true;

    if (useFinalists && !finalists.includes(room.roomId)) {
      if (!out) {
        out = true;
        justEliminated = true;
      }
      applyScore = room.score === 0;
    }

    if (!applyScore) {
      if (justEliminated) {
        updates.push({
          roomId: room.roomId,
          score: room.score,
          rank: room.rank,
          out,
          justEliminated,
        });
      }
      continue;
    }

    updates.push({
      roomId: room.roomId,
      score: finiteScore(item.score),
      rank: normalizeRank(item.rank),
      out,
      justEliminated,
    });
  }

  return updates;
}

export function sumScores(items: readonly { score: number }[]): number {
  let total = 0;
  for (const item of items) total += finiteScore(item.score);
  return total;
}

export function commitUpdates(anchors: AnchorState[], updates: readonly RankUpdate[]): void {
  const byId = new Map(updates.map((update) => [update.roomId, update]));
  for (const anchor of anchors) {
    const update = byId.get(anchor.roomId);
    if (!update) continue;
    anchor.score = update.score;
    anchor.rank = update.rank;
    anchor.out = update.out;
  }
}

function finiteScore(value: number): number {
  if (!Number.isFinite(value) || value < 0) return 0;
  return value;
}

function normalizeRank(value: number): number {
  if (!Number.isFinite(value) || value < 1) return 1;
  return Math.round(value);
}
