import * as React from 'react';
import RNSvg, {
  Circle,
  Defs,
  Ellipse,
  G,
  Line,
  Marker,
  Path,
  Polyline,
  Rect,
  Text as RNSvgText,
} from 'react-native-svg';
import { cssInterop } from 'nativewind';
import { pressProps } from '../../lib/a11y';
import {
  pressHandler,
  type WebEventHandler,
  type WebPointerEvent,
} from '../../lib/web-events';
import '../../lib/svg-interop';

/**
 * Svg, SvgPath, SvgLine, SvgCircle, SvgRect, SvgG, SvgText: neutral vector
 * primitives, for drawings shared code makes itself (a chart, a board, a
 * diagram). The names are prefixed so they cannot be taken for `Text`, an
 * icon or a layout primitive.
 *
 * One interface on both platforms (the web twins in `@sudobility/components`
 * take the same props):
 *
 * - **Web:** the SVG elements themselves.
 * - **React Native (this file):** `react-native-svg`'s `Svg`, `Path`,
 *   `Line`, `Circle`, `Rect`, `G` and `Text`.
 *   - `data` is ignored (there are no `data-*` attributes).
 *   - `onClick` is react-native-svg's `onPress`, called with the emulated
 *     web event of `lib/web-events`. On the root `Svg` an assistive
 *     activation reaches it too (`pressProps`); react-native-svg does not
 *     pass `onAccessibilityTap` on to a shape, so a shape's `onClick` is
 *     pointer-only: give the same action another route (a button, the
 *     root's `onClick`).
 *   - `aria-label` is the accessibility label. `role` and `aria-hidden`
 *     apply to the root `Svg` only (`img` is announced as an image,
 *     `presentation`/`none` as nothing); react-native-svg gives a shape a
 *     label and nothing else.
 *
 * Geometry and paint are named and typed as SVG names them. A colour is
 * whatever the caller passes (`fill`, `stroke`), or `'currentColor'` with a
 * text colour class (`className='text-primary'`) on the element or on an
 * ancestor `Svg`: NativeWind resolves the class against the host's theme and
 * hands it to react-native-svg as `color` (`lib/svg-interop` for the root,
 * the registrations below for the shapes). Nothing here has a colour of its
 * own.
 *
 * @example
 * ```tsx
 * <Svg width={24} height={24} viewBox="0 0 24 24" className="text-primary">
 *   <SvgCircle cx={12} cy={12} r={10} fill="none" stroke="currentColor" />
 *   <SvgPath d="M8 12l3 3 5-6" fill="none" stroke="currentColor" />
 * </Svg>
 * ```
 */

// A class on a shape: its colour becomes the shape's `color`, which
// `currentColor` reads. Same mapping as `lib/svg-interop` has for the root.
if (typeof cssInterop === 'function') {
  for (const shape of [
    Path,
    Line,
    Circle,
    Rect,
    G,
    RNSvgText,
    Polyline,
    Ellipse,
  ]) {
    if (shape) {
      // One mapping for all of them; typed as the root's, whose props
      // include `style`.
      cssInterop(shape as unknown as typeof RNSvg, {
        className: { target: 'style', nativeStyleToProp: { color: true } },
      });
    }
  }
}

/** The roles a vector element can announce, on both platforms. */
export type SvgRole = 'img' | 'presentation' | 'button' | 'none';

/** What every vector element takes. */
export interface SvgCommonProps {
  className?: string;
  testID?: string;
  /** Web: `data-<key>` attributes. React Native: ignored. */
  data?: Record<string, string | number | boolean | undefined>;
  'aria-label'?: string;
  'aria-hidden'?: boolean;
  role?: 'img' | 'presentation' | 'button' | 'none';
  /** A click (web) or a press (React Native) on the element. */
  onClick?: WebEventHandler<WebPointerEvent>;
  transform?: string;
  fill?: string;
  stroke?: string;
  strokeWidth?: number | string;
  strokeDasharray?: number | string;
  strokeLinecap?: 'butt' | 'round' | 'square';
  strokeLinejoin?: 'miter' | 'round' | 'bevel';
  opacity?: number | string;
  fillOpacity?: number | string;
  strokeOpacity?: number | string;
  /**
   * A description of the shape (the web's SVG `<title>`): here its
   * accessible name, unless `aria-label` is given.
   */
  title?: string;
}

/** A marker reference of a line: `'url(#id)'` of an `SvgMarker`. */
export interface SvgMarkerRefs {
  markerStart?: string;
  markerMid?: string;
  markerEnd?: string;
}

export interface SvgProps extends SvgCommonProps {
  children?: React.ReactNode;
  width?: number | string;
  height?: number | string;
  viewBox?: string;
}

export interface SvgPathProps extends SvgCommonProps, SvgMarkerRefs {
  d: string;
  /** How overlapping sub-paths fill (`'evenodd'` leaves a hole). */
  fillRule?: 'nonzero' | 'evenodd';
}

export interface SvgLineProps extends SvgCommonProps, SvgMarkerRefs {
  x1?: number | string;
  y1?: number | string;
  x2?: number | string;
  y2?: number | string;
}

export interface SvgCircleProps extends SvgCommonProps {
  cx?: number | string;
  cy?: number | string;
  r?: number | string;
}

export interface SvgRectProps extends SvgCommonProps {
  x?: number | string;
  y?: number | string;
  width?: number | string;
  height?: number | string;
  rx?: number | string;
  ry?: number | string;
}

export interface SvgGProps extends SvgCommonProps {
  children?: React.ReactNode;
}

export interface SvgPolylineProps extends SvgCommonProps, SvgMarkerRefs {
  /** The corners: `'0,0 10,5 20,0'`. */
  points: string;
}

export interface SvgDefsProps {
  children?: React.ReactNode;
}

/**
 * An arrowhead (or another end shape) lines refer to with
 * `markerEnd='url(#id)'`. Its children are drawn in a box of
 * `markerWidth` x `markerHeight`, with (`refX`, `refY`) on the line's end.
 * Inside an `SvgDefs`.
 */
export interface SvgMarkerProps {
  id: string;
  children?: React.ReactNode;
  markerWidth?: number | string;
  markerHeight?: number | string;
  refX?: number | string;
  refY?: number | string;
  /** `'auto'`: turned along the line. */
  orient?: 'auto' | 'auto-start-reverse' | number;
  markerUnits?: 'strokeWidth' | 'userSpaceOnUse';
  viewBox?: string;
}

export interface SvgTextProps extends SvgCommonProps {
  children?: React.ReactNode;
  x?: number | string;
  y?: number | string;
  fontSize?: number | string;
  fontWeight?: number | string;
  fontStyle?: 'normal' | 'italic';
  fontFamily?: string;
  textAnchor?: 'start' | 'middle' | 'end';
}

export interface SvgEllipseProps extends SvgCommonProps {
  cx?: number | string;
  cy?: number | string;
  rx?: number | string;
  ry?: number | string;
}

/**
 * What a shape hands react-native-svg: everything but the props that have
 * another name there. Typed loosely on purpose, since each react-native-svg
 * element types the same attribute its own way (`fontWeight` is a union of
 * the CSS keywords, `transform` also takes an array).
 */
function shapeProps<P extends SvgCommonProps>({
  data: _data,
  'aria-label': ariaLabel,
  'aria-hidden': ariaHidden,
  role: _role,
  onClick,
  title,
  ...rest
}: P): Record<string, unknown> {
  const name = ariaLabel ?? title;
  return {
    ...rest,
    ...(onClick
      ? pressProps(
          pressHandler(onClick, undefined, { target: { id: rest.testID } })
        )
      : null),
    ...(name !== undefined && !ariaHidden
      ? { accessibilityLabel: name, accessible: true }
      : null),
  };
}

const ROLES = {
  img: 'image',
  button: 'button',
  presentation: 'none',
  none: 'none',
} as const;

export const Svg: React.FC<SvgProps> = ({
  data: _data,
  'aria-label': ariaLabel,
  'aria-hidden': ariaHidden,
  role,
  onClick,
  title,
  ...rest
}) => (
  <RNSvg
    {...(rest as Record<string, unknown>)}
    {...(onClick
      ? pressProps(
          pressHandler(onClick, undefined, { target: { id: rest.testID } })
        )
      : null)}
    accessibilityLabel={ariaLabel ?? title}
    accessibilityRole={role ? ROLES[role] : undefined}
    accessible={
      ariaHidden
        ? false
        : ariaLabel !== undefined || role === 'img' || role === 'button'
          ? true
          : undefined
    }
    accessibilityElementsHidden={ariaHidden}
    importantForAccessibility={ariaHidden ? 'no-hide-descendants' : undefined}
  />
);
Svg.displayName = 'Svg';

export const SvgPath: React.FC<SvgPathProps> = props => (
  <Path {...shapeProps(props)} />
);
SvgPath.displayName = 'SvgPath';

export const SvgLine: React.FC<SvgLineProps> = props => (
  <Line {...shapeProps(props)} />
);
SvgLine.displayName = 'SvgLine';

export const SvgCircle: React.FC<SvgCircleProps> = props => (
  <Circle {...shapeProps(props)} />
);
SvgCircle.displayName = 'SvgCircle';

export const SvgRect: React.FC<SvgRectProps> = props => (
  <Rect {...shapeProps(props)} />
);
SvgRect.displayName = 'SvgRect';

export const SvgG: React.FC<SvgGProps> = props => <G {...shapeProps(props)} />;
SvgG.displayName = 'SvgG';

export const SvgText: React.FC<SvgTextProps> = props => (
  <RNSvgText {...shapeProps(props)} />
);
SvgText.displayName = 'SvgText';

export const SvgPolyline: React.FC<SvgPolylineProps> = props => (
  <Polyline {...(shapeProps(props) as { points: string })} />
);
SvgPolyline.displayName = 'SvgPolyline';

export const SvgDefs: React.FC<SvgDefsProps> = ({ children }) => (
  <Defs>{children}</Defs>
);
SvgDefs.displayName = 'SvgDefs';

export const SvgMarker: React.FC<SvgMarkerProps> = ({ orient, ...props }) => (
  <Marker
    {...props}
    orient={typeof orient === 'number' ? String(orient) : orient}
  />
);
SvgMarker.displayName = 'SvgMarker';

export const SvgEllipse: React.FC<SvgEllipseProps> = props => (
  <Ellipse {...shapeProps(props)} />
);
SvgEllipse.displayName = 'SvgEllipse';
