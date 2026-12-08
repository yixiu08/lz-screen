import { describe, expect, it } from 'vitest';
import { LONGZHU_RULES, resolveLook } from '../src/config/look';
import { classifyGift } from '../src/logic/gifts';

describe('presets', () => {
  it('keeps the 2017 Longzhu rules when no preset is given', () => {
    const look = resolveLook({ type: 'guaping-left' });
    expect(look.preset).toBe('longzhu');
    expect(look.rules).toEqual(LONGZHU_RULES);
    expect(look.labels.eliminated).toBe('已淘汰');
    expect(look.theme.accent).toBe('#f0d7a4');
  });

  it('lets a caller override one color and one threshold', () => {
    const look = resolveLook({
      type: 'zhuping',
      preset: 'esports',
      theme: { accent: '#ffffff' },
      rules: { bigGiftMin: 50 },
    });
    expect(look.theme.accent).toBe('#ffffff');
    expect(look.theme.background).toBe('#070b16');
    expect(look.rules.bigGiftMin).toBe(50);
    expect(look.rules.sideGiftMin).toBe(500);
    expect(look.labels.eliminated).toBe('ELIMINATED');
  });
});

describe('configurable gift gates', () => {
  it('still hides cheers and uses 3344 / 9999 by default', () => {
    expect(classifyGift({ user: 'a', anchor: 'b', count: 3344, itemType: 'yzcmghp' }).side).toBe(
      true,
    );
    expect(classifyGift({ user: 'a', anchor: 'b', count: 9999, itemType: 'yzcmgrp' }).big).toBe(
      true,
    );
    expect(classifyGift({ user: 'a', anchor: 'b', count: 20000, itemType: 'yzcmmfp' }).danmu).toBe(
      false,
    );
  });

  it('can show cheers and lower the burst line', () => {
    const rules = { sideGiftMin: 10, bigGiftMin: 50, showCheer: true };
    const gates = classifyGift({ user: 'a', anchor: 'b', count: 50, itemType: 'yzcmmfp' }, rules);
    expect(gates.danmu).toBe(true);
    expect(gates.big).toBe(true);
  });
});
