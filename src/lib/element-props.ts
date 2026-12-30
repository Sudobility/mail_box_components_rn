/**
 * Props every element-like component of the package takes the same way as
 * the web `@sudobility/components` (which exports the same names), so shared
 * `@sudobility/ui` code says them once for both platforms.
 */
import type { TextStyle, ViewStyle } from 'react-native';

/**
 * Values for the web's `data-*` attributes. React Native has no such
 * attributes: components accept the prop and ignore it.
 */
export type DataAttributes = Record<
  string,
  string | number | boolean | undefined
>;

/**
 * Inline style for values that come from data (a colour picked by the user,
 * a measured size, a percentage): what a class cannot say. Numbers are
 * points (the web: CSS pixels); strings are percentages (the web also takes
 * CSS lengths, which React Native does not). Layout and theme colours stay
 * classes.
 */
export interface DynamicStyle {
  color?: string;
  backgroundColor?: string;
  borderColor?: string;
  opacity?: number;
  width?: number | string;
  height?: number | string;
  minWidth?: number | string;
  minHeight?: number | string;
  maxWidth?: number | string;
  maxHeight?: number | string;
  top?: number | string;
  left?: number | string;
  right?: number | string;
  bottom?: number | string;
  flexGrow?: number;
  flexShrink?: number;
  flexBasis?: number | string;
  aspectRatio?: number;
  zIndex?: number;
  borderWidth?: number;
  borderRadius?: number;
  fontSize?: number;
  /**
   * A number is points (not a multiplier). A string is the web's CSS
   * length: a plain number in it (`'18'`, `'18px'`) is taken as points, any
   * other unit is ignored here.
   */
  lineHeight?: number | string;
  /** A font the app has loaded (the family's CSS / native name). */
  fontFamily?: string;
  fontWeight?: 'normal' | 'bold' | number;
  fontStyle?: 'normal' | 'italic';
  textDecorationLine?:
    'none' | 'underline' | 'line-through' | 'underline line-through';
  /** React Native: iOS only. */
  textDecorationStyle?: 'solid' | 'double' | 'dotted' | 'dashed';
  borderTopColor?: string;
  borderRightColor?: string;
  borderBottomColor?: string;
  borderLeftColor?: string;
  position?: 'absolute' | 'relative';
  /** A shift, in points (a transform: no layout change). */
  translateX?: number;
  translateY?: number;
  /** A scale factor (1: unchanged). */
  scale?: number;
  /** A rotation in degrees, clockwise. */
  rotate?: number;
  /**
   * The web's CSS `box-shadow`. Passed on as `boxShadow`, which React
   * Native draws on the new architecture (0.76 and later); ignored
   * elsewhere.
   */
  boxShadow?: string;
}

const TRANSFORM_KEYS = ['translateX', 'translateY', 'scale', 'rotate'] as const;

/** The transform keys of a `DynamicStyle` as React Native's `transform`. */
function withTransform(
  style: Record<string, unknown>
): Record<string, unknown> {
  const transform: Record<string, unknown>[] = [];
  if (style.translateX !== undefined) {
    transform.push({ translateX: style.translateX });
  }
  if (style.translateY !== undefined) {
    transform.push({ translateY: style.translateY });
  }
  if (style.scale !== undefined) transform.push({ scale: style.scale });
  if (style.rotate !== undefined) {
    transform.push({ rotate: `${String(style.rotate)}deg` });
  }
  if (transform.length === 0) return style;
  const rest = { ...style };
  for (const key of TRANSFORM_KEYS) delete rest[key];
  return { ...rest, transform };
}

const TEXT_ONLY = [
  'color',
  'fontSize',
  'lineHeight',
  'fontFamily',
  'fontWeight',
  'fontStyle',
  'textDecorationLine',
  'textDecorationStyle',
] as const;

/** A string line height as points: `'18'` / `'18px'`; other units: none. */
function pointsOf(lineHeight: number | string | undefined): number | undefined {
  if (typeof lineHeight !== 'string') return lineHeight;
  const match = /^\s*(\d+(?:\.\d+)?)\s*(?:px)?\s*$/.exec(lineHeight);
  return match ? Number(match[1]) : undefined;
}

/**
 * A `DynamicStyle` for a `View`: the text properties (`color`, the font,
 * `lineHeight`, the decoration) are left out, since a React Native view has none and its
 * children do not inherit them.
 */
export function dynamicViewStyle(
  style: DynamicStyle | undefined
): ViewStyle | undefined {
  if (!style) return undefined;
  const view: Record<string, unknown> = { ...style };
  for (const key of TEXT_ONLY) delete view[key];
  return withTransform(view) as ViewStyle;
}

/** A `DynamicStyle` for a `Text`. */
export function dynamicTextStyle(
  style: DynamicStyle | undefined
): TextStyle | undefined {
  if (!style) return undefined;
  if (typeof style.lineHeight !== 'string') {
    return withTransform(style as Record<string, unknown>) as TextStyle;
  }
  const { lineHeight, ...rest } = style;
  const points = pointsOf(lineHeight);
  return withTransform(
    points === undefined ? rest : { ...rest, lineHeight: points }
  ) as TextStyle;
}

/** The size a component reports to `onResize`, in points. */
export interface ElementSize {
  width: number;
  height: number;
}

/**
 * A key press reaching a container (`Box` `onKeyDown`): the fields of the
 * web's keyboard event both platforms can give.
 */
export interface ElementKeyEvent {
  /** The web's `KeyboardEvent.key`: `'a'`, `'Enter'`, `'Escape'`, … */
  readonly key: string;
  readonly altKey: boolean;
  readonly ctrlKey: boolean;
  readonly metaKey: boolean;
  readonly shiftKey: boolean;
  preventDefault(): void;
  stopPropagation(): void;
}

/** A point in the window, in points (the web: CSS pixels). */
export interface WindowPoint {
  x: number;
  y: number;
}

/**
 * Where a press landed in the pressed element (`onPressAt` of `Box`): `x` /
 * `y` from the element's own top-left corner, the element's drawn size, and
 * the same point in the window.
 */
export interface PressPoint {
  x: number;
  y: number;
  /** The element's size on screen now. */
  width: number;
  height: number;
  clientX: number;
  clientY: number;
  /**
   * The press was on the element itself, not on something inside it (the
   * bare background of a board). React Native: on the view that took the
   * touch.
   */
  self: boolean;
}

/**
 * What an element-like component hands out through its `handle` prop: the
 * few things shared code does to an element on both platforms. It is also
 * what `useOutsidePress` takes as its ref.
 */
export interface ElementHandle {
  /** Gives it keyboard focus (it needs a `tabIndex`). */
  focus(): void;
  blur(): void;
  /**
   * Scrolls the nearest scroller so the element shows (`block: 'nearest'`).
   * React Native: does nothing (a `ScrollArea` scrolls by its own handle).
   */
  scrollIntoView(): void;
  /** Its box in the window, or `null` while it is not mounted. */
  measure(): Promise<{
    x: number;
    y: number;
    width: number;
    height: number;
  } | null>;
}

/** The part of a native view a handle uses. */
export interface MeasurableView {
  focus?: () => void;
  blur?: () => void;
  measureInWindow?: (
    callback: (x: number, y: number, width: number, height: number) => void
  ) => void;
}

const handleViews = new WeakMap<object, () => MeasurableView | null>();

/** The window box of a view, or `null` when it cannot be measured. */
export function measureView(view: MeasurableView | null): Promise<{
  x: number;
  y: number;
  width: number;
  height: number;
} | null> {
  return new Promise(resolve => {
    if (!view?.measureInWindow) {
      resolve(null);
      return;
    }
    view.measureInWindow((x, y, width, height) =>
      resolve({ x, y, width, height })
    );
  });
}

/** An `ElementHandle` over a native view (read when used, not when made). */
export function elementHandle(get: () => MeasurableView | null): ElementHandle {
  const handle: ElementHandle = {
    focus: () => get()?.focus?.(),
    blur: () => get()?.blur?.(),
    scrollIntoView: () => undefined,
    measure: () => measureView(get()),
  };
  handleViews.set(handle, get);
  return handle;
}

/** The native view behind an `ElementHandle` (or the view itself). */
export function viewOf(value: unknown): MeasurableView | null {
  if (!value || typeof value !== 'object') return null;
  const get = handleViews.get(value);
  return get ? get() : (value as MeasurableView);
}

/** What a text field hands out through its `handle` prop. */
export interface InputHandle {
  focus(): void;
  blur(): void;
  /** Selects all its text (and focuses it). */
  select(): void;
}

/** The window box of an element: what `ElementHandle.measure()` resolves. */
export interface ElementBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** The modifier keys held when a pointer event happened. */
export interface PressModifiers {
  shiftKey: boolean;
  altKey: boolean;
  ctrlKey: boolean;
  metaKey: boolean;
}

/** How far a scroller is scrolled, in points. */
export interface ScrollOffset {
  x: number;
  y: number;
}

/** What a `ScrollArea` hands out through its `handle` prop. */
export interface ScrollAreaHandle {
  /** Scrolls to an offset; an axis left out keeps its position. */
  scrollTo(to: { x?: number; y?: number; animated?: boolean }): void;
}
