/**
 * Dismissing on a press outside: `useOutsidePress` and `OutsidePressLayer`.
 *
 * The same names, with the same signatures, as the web
 * `@sudobility/components` (`src/lib/outside-press.tsx`). Shared code uses
 * both together, and each platform does its half:
 *
 * ```tsx
 * const ref = useRef(null);
 * useOutsidePress(ref, close, { enabled: open });
 * …
 * {open && <OutsidePressLayer onPress={close} />}
 * <Box ref={ref}>…</Box>
 * ```
 *
 * - Web: the hook listens for `pointerdown` on `document`; the layer renders
 *   nothing.
 * - React Native (this file): there is no document to listen on, so
 *   **`useOutsidePress` does nothing** and `OutsidePressLayer` does the work:
 *   a transparent `Pressable` that fills its parent (absolute, all four
 *   edges at 0) and calls `onPress`. Render it *before* the content it sits
 *   behind, inside a container that covers the area a press should dismiss
 *   from (a screen root, a modal's root): it reaches only as far as its
 *   parent, and a press on a later sibling drawn over it does not reach it.
 */
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { pressProps } from './a11y';

/**
 * A ref to the element (web) or view (React Native) presses are inside of:
 * a view, or the `ElementHandle` a `Box` gives through `handle`.
 */
export interface OutsidePressRef {
  readonly current: unknown;
}

export interface OutsidePressOptions {
  /** Listen at all. Default true. */
  enabled?: boolean;
}

export interface OutsidePressLayerProps {
  /** Called when the layer is pressed (React Native only). */
  onPress: () => void;
  /** Render the layer at all. Default true. */
  enabled?: boolean;
}

/**
 * Does nothing on React Native, which has no document-wide press to listen
 * for: render an `OutsidePressLayer`. Kept so shared code has one interface.
 */
export function useOutsidePress(
  _ref: OutsidePressRef,
  _handler: () => void,
  _options: OutsidePressOptions = {}
): void {}

/**
 * The transparent pressable behind the content; a press on it is a press
 * outside. Web renders nothing here.
 */
export function OutsidePressLayer({
  onPress,
  enabled = true,
}: OutsidePressLayerProps): ReactNode {
  if (!enabled) return null;
  return (
    <Pressable
      {...pressProps(() => onPress())}
      // Not a control to announce: the content has its own way to close.
      accessible={false}
      importantForAccessibility='no'
      testID='outside-press-layer'
      style={StyleSheet.absoluteFill}
    />
  );
}
OutsidePressLayer.displayName = 'OutsidePressLayer';

export interface OutsidePressBoxProps {
  children?: ReactNode;
  /** Called on a press outside the box. */
  onOutsidePress: () => void;
  /** Listen at all (the menu is open). Default true. */
  enabled?: boolean;
  /** Classes of the box around the children. */
  className?: string;
  testID?: string;
  /** The web: which DOM event counts as a press; ignored. */
  pressEvent?: 'pointerdown' | 'mousedown';
  /**
   * Render the transparent pressable that catches the outside press: it
   * fills the nearest positioned ancestor (not the whole screen: give the
   * screen's root `relative`, or put the box in a `Modal`), behind the
   * box. Default true. `false`: the box alone, and `onOutsidePress` is
   * never called here.
   */
  nativeLayer?: boolean;
}

/**
 * A box that reports a press outside itself: `useOutsidePress` and
 * `OutsidePressLayer` behind one component. Here: the layer, then the box
 * over it.
 */
export function OutsidePressBox({
  children,
  onOutsidePress,
  enabled = true,
  className,
  testID,
  nativeLayer = true,
}: OutsidePressBoxProps): ReactNode {
  return (
    <>
      {nativeLayer ? (
        <OutsidePressLayer onPress={onOutsidePress} enabled={enabled} />
      ) : null}
      <View testID={testID} className={className}>
        {children}
      </View>
    </>
  );
}
OutsidePressBox.displayName = 'OutsidePressBox';
