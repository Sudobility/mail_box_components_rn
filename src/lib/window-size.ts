/**
 * The window's size and the screen's pixel ratio: `useWindowSize` and
 * `getPixelRatio`. The same names, with the same signatures, are exported
 * by the web `@sudobility/components` (`src/lib/window-size.ts`), which
 * reads `window` and follows its `resize` event.
 *
 * React Native (this file): `useWindowDimensions()` (it follows rotation,
 * split view and a desktop window being resized) and `PixelRatio.get()`.
 */
import { useMemo } from 'react';
import { PixelRatio, useWindowDimensions } from 'react-native';
import type { ElementSize } from './element-props';

/** The window's size in points, kept current. */
export function useWindowSize(): ElementSize {
  const { width, height } = useWindowDimensions();
  return useMemo(() => ({ width, height }), [width, height]);
}

/** How many device pixels one point is on this screen. */
export function getPixelRatio(): number {
  return PixelRatio.get();
}
