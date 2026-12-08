import { createElement, useEffect, useRef } from 'react';
import type { CSSProperties } from 'react';
import screenjs from '../index';
import type { CreateStageOptions } from '../types';

export interface LongzhuStageProps extends CreateStageOptions {
  className?: string;
  style?: CSSProperties;
}

/**
 * React wrapper. `react` is an optional peer dependency; the canvas core does not import it.
 * The canvas is created and destroyed with the component.
 */
export function LongzhuStage(props: LongzhuStageProps) {
  const { className, style, ...options } = props;
  const ref = useRef<HTMLCanvasElement>(null);
  const optionsRef = useRef(options);
  optionsRef.current = options;
  const optionsKey = JSON.stringify({
    type: options.type,
    preset: options.preset,
    locale: options.locale,
    env: options.env,
    renderer: options.renderer,
  });

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return undefined;
    const session = screenjs.createStage(canvas, optionsRef.current);
    return () => session.destroy();
  }, [optionsKey]);

  return createElement('canvas', {
    ref,
    className,
    style,
    'aria-label': 'live overlay',
  });
}
