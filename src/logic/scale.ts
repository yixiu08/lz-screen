export interface ContainFit {
  scale: number;
  offsetX: number;
  offsetY: number;
  width: number;
  height: number;
}

/** Uniform scale that fits `design` inside `view`, centered. */
export function fitContain(
  viewW: number,
  viewH: number,
  designW: number,
  designH: number,
): ContainFit {
  const safeViewW = Math.max(0, viewW);
  const safeViewH = Math.max(0, viewH);
  if (designW <= 0 || designH <= 0 || safeViewW === 0 || safeViewH === 0) {
    return { scale: 1, offsetX: 0, offsetY: 0, width: designW, height: designH };
  }
  const scale = Math.min(safeViewW / designW, safeViewH / designH);
  const width = designW * scale;
  const height = designH * scale;
  return {
    scale,
    offsetX: (safeViewW - width) / 2,
    offsetY: (safeViewH - height) / 2,
    width,
    height,
  };
}
