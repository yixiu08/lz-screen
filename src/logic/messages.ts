import type { BoardEntry, GiftInput, RankMessage } from '../types';
import { sumScores } from './rank';

export type InboundEvent =
  { kind: 'rank'; message: RankMessage; total: number } | { kind: 'gift'; gift: GiftInput };

/** Parse a socket frame. Malformed JSON and unknown types return null. */
export function parseInbound(data: string): InboundEvent | null {
  let parsed: unknown;
  try {
    parsed = JSON.parse(data);
  } catch {
    return null;
  }
  if (!parsed || typeof parsed !== 'object') return null;
  const record = parsed as Record<string, unknown>;
  const msg = record.msg;
  if (!msg || typeof msg !== 'object') return null;
  const body = msg as Record<string, unknown>;

  if (record.type === 'eventroomrank') return parseRank(body);
  if (record.type === 'gift') return parseGift(body);
  return null;
}

function parseRank(body: Record<string, unknown>): InboundEvent | null {
  if (!Array.isArray(body.items)) return null;
  const items = [];
  for (const raw of body.items) {
    if (!raw || typeof raw !== 'object') continue;
    const item = raw as Record<string, unknown>;
    const roomId = numberValue(item.roomId);
    if (roomId === null) continue;
    items.push({
      roomId,
      score: numberValue(item.score) ?? 0,
      rank: numberValue(item.rank) ?? 0,
      name: typeof item.name === 'string' ? item.name : undefined,
    });
  }
  const finalists = Array.isArray(body.f)
    ? body.f.map((value) => numberValue(value)).filter((value): value is number => value !== null)
    : [];
  const message: RankMessage = { finalists, items };
  return { kind: 'rank', message, total: sumScores(items) };
}

function parseGift(body: Record<string, unknown>): InboundEvent | null {
  const itemType = typeof body.itemType === 'string' ? body.itemType : '';
  const count = numberValue(body.number);
  if (!itemType || count === null) return null;
  const userRecord = body.user;
  let user = '观众';
  if (userRecord && typeof userRecord === 'object') {
    const username = (userRecord as Record<string, unknown>).username;
    if (typeof username === 'string' && username) user = username;
  }
  const anchor = typeof body.hostName === 'string' && body.hostName ? body.hostName : '主播';
  return { kind: 'gift', gift: { user, anchor, count, itemType } };
}

export function normalizeBoard(payload: unknown, nameKey: 'name' | 'userName'): BoardEntry[] {
  const list = extractList(payload);
  const rows: BoardEntry[] = [];
  for (const raw of list) {
    if (!raw || typeof raw !== 'object') continue;
    const item = raw as Record<string, unknown>;
    const name = typeof item[nameKey] === 'string' ? item[nameKey] : '';
    if (!name) continue;
    rows.push({
      name,
      score: numberValue(item.score) ?? 0,
      hue: hueFromName(name),
    });
    if (rows.length === 3) break;
  }
  return rows;
}

function extractList(payload: unknown): unknown[] {
  if (Array.isArray(payload)) return payload;
  if (!payload || typeof payload !== 'object') return [];
  const record = payload as Record<string, unknown>;
  if (Array.isArray(record.data)) return record.data;
  if (Array.isArray(record.items)) return record.items;
  if (Array.isArray(record.list)) return record.list;
  return [];
}

function numberValue(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string' && value.trim() !== '') {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return null;
}

function hueFromName(name: string): number {
  let hash = 0;
  for (const char of name) hash = (hash * 33 + char.charCodeAt(0)) % 360;
  return hash;
}
