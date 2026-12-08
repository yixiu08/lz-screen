import { giftStyle } from '../data/presets';
import { LONGZHU_RULES } from '../config/look';
import type { GiftInput, GiftStyle, Rules } from '../types';

export interface GiftGates {
  style: GiftStyle | null;
  /** Side screen ticker. Personal and guild gifts at or above 3344. Cheers never pass. */
  side: boolean;
  /** Main-screen danmu. Personal and guild gifts with a positive count. */
  danmu: boolean;
  /** Full-screen burst. Same types at or above 9999. */
  big: boolean;
}

export function classifyGift(gift: GiftInput, rules: Rules = LONGZHU_RULES): GiftGates {
  const style = giftStyle(gift.itemType);
  const count = gift.count;
  const countable = style !== null && Number.isFinite(count) && count > 0;
  const scored = countable && (rules.showCheer || style.kind !== 'cheer');
  return {
    style,
    side: scored && count >= rules.sideGiftMin,
    danmu: scored,
    big: scored && count >= rules.bigGiftMin,
  };
}
