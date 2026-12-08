import { describe, expect, it } from 'vitest';
import { resolveLook } from '../src/config/look';
import { labelsForLocale } from '../src/i18n';

describe('locales', () => {
  it('ships English and Chinese dictionaries', () => {
    expect(labelsForLocale('en').eliminated).toBe('Out');
    expect(labelsForLocale('zh-CN').eliminated).toBe('已淘汰');
    expect(labelsForLocale('en').place(2)).toBe('#2');
    expect(labelsForLocale('zh-CN').place(2)).toBe('第 2 名');
  });

  it('switches copy without changing the preset colors', () => {
    const chinese = resolveLook({ type: 'guaping-left', preset: 'longzhu' });
    const english = resolveLook({ type: 'guaping-left', preset: 'longzhu', locale: 'en' });
    expect(english.theme.accent).toBe(chinese.theme.accent);
    expect(english.labels.score).toBe('points');
    expect(chinese.labels.score).toBe('火力值');
  });

  it('adds a sports desk and a lantern festival', () => {
    expect(resolveLook({ type: 'zhuping', preset: 'sports' }).theme.background).toBe('#e7eef6');
    expect(resolveLook({ type: 'zhuping', preset: 'festival' }).theme.accent).toBe('#ffb020');
    expect(resolveLook({ type: 'zhuping', preset: 'festival' }).rules.showCheer).toBe(true);
  });
});
