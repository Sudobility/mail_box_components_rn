import * as React from 'react';
import { PanResponder, View, type GestureResponderEvent } from 'react-native';
import {
  dynamicViewStyle,
  viewOf,
  type DataAttributes,
  type DynamicStyle,
  type ElementHandle,
} from '../../lib/element-props';

/**
 * DragSurface: an area that reports a drag (a pan) across it.
 *
 * A component rather than a hook, because the handlers of a drag cannot be
 * spread the same way on a DOM element and on a React Native view. One
 * interface on both platforms (the web twin in `@sudobility/components`
 * takes the same props):
 *
 * - **Web:** pointer events with pointer capture on a `<div>`.
 * - **React Native (this file):** a `PanResponder` on a `View`. The surface
 *   claims the gesture when a touch starts on it (and on a move, when a
 *   child had taken the start), and does not give it up to an ancestor (a
 *   scroll view) while the drag lasts. A pressable child still gets its own
 *   presses: the innermost responder wins the start.
 *
 * Every callback gets a `DragPoint`: `x`/`y` relative to the surface's
 * top-left corner, `dx`/`dy` from where the drag started. `onDragEnd` is
 * also called when the system takes the gesture away, with the last point.
 * `disabled` starts no drag.
 *
 * `x`/`y` are the touch's window position minus the surface's, which is
 * measured when the surface is laid out and again when a drag starts. That
 * measurement is asynchronous in React Native, so if the surface moved
 * without a layout (it was scrolled) the first point or two of a drag can
 * be off by that movement; `dx`/`dy` are always exact.
 */

/** A point of a drag, in the surface's (or `relativeTo`'s) coordinates. */
export type DragPoint = {
  x: number;
  y: number;
  dx: number;
  dy: number;
  /** The same point in the window. */
  clientX: number;
  clientY: number;
};

export interface DragSurfaceProps {
  children?: React.ReactNode;
  onDragStart?: (p: DragPoint) => void;
  onDragMove?: (p: DragPoint) => void;
  onDragEnd?: (p: DragPoint) => void;
  disabled?: boolean;
  className?: string;
  testID?: string;
  /**
   * The drag was cancelled (the system took the gesture). Without it a
   * cancelled drag calls `onDragEnd`.
   */
  onDragCancel?: (p: DragPoint) => void;
  /**
   * Measure `x` / `y` from this element's top-left corner instead of the
   * surface's own: the `handle` of a `Box` (the board the surface sits in;
   * inside a scroller its window position moves with the scroll, so the
   * point is in the board's own coordinates). Measured when the drag
   * starts.
   */
  relativeTo?: React.RefObject<ElementHandle | null>;
  /**
   * The web: a drag that starts here does not start one on an enclosing
   * `DragSurface`. Here the innermost surface always takes the gesture:
   * accepted for parity.
   */
  stopPropagation?: boolean;
  /** The web's element; React Native has one container and ignores it. */
  as?: 'div' | 'span';
  /** The web's tooltip; accepted and ignored. */
  title?: string;
  'aria-label'?: string;
  /** The web's `data-*` attributes; ignored. */
  data?: DataAttributes;
  /** Inline style for data-driven values (see `DynamicStyle`). */
  dynamicStyle?: DynamicStyle;
}

interface Live {
  onDragStart?: (p: DragPoint) => void;
  onDragMove?: (p: DragPoint) => void;
  onDragEnd?: (p: DragPoint) => void;
  onDragCancel?: (p: DragPoint) => void;
  relativeTo?: React.RefObject<ElementHandle | null>;
  disabled: boolean;
}

export const DragSurface: React.FC<DragSurfaceProps> = ({
  children,
  onDragStart,
  onDragMove,
  onDragEnd,
  disabled = false,
  className,
  testID,
  onDragCancel,
  relativeTo,
  'aria-label': ariaLabel,
  dynamicStyle,
}) => {
  const view = React.useRef<View>(null);
  // The top-left, in the window, the points are measured from: the
  // surface's own, or `relativeTo`'s.
  const origin = React.useRef<{ x: number; y: number } | null>(null);
  const start = React.useRef<{ x: number; y: number } | null>(null);
  const last = React.useRef<DragPoint>({
    x: 0,
    y: 0,
    dx: 0,
    dy: 0,
    clientX: 0,
    clientY: 0,
  });
  // The responder is made once; it reads the current props from here.
  const live = React.useRef<Live>({ disabled });
  React.useEffect(() => {
    live.current = {
      onDragStart,
      onDragMove,
      onDragEnd,
      onDragCancel,
      relativeTo,
      disabled,
    };
  });

  const measure = React.useCallback(() => {
    const target = live.current.relativeTo
      ? viewOf(live.current.relativeTo.current)
      : view.current;
    target?.measureInWindow?.((x, y) => {
      if (typeof x === 'number' && typeof y === 'number') {
        origin.current = { x, y };
      }
    });
  }, []);

  const [responder] = React.useState(() => {
    const pointOf = (e: GestureResponderEvent): DragPoint => {
      const { pageX, pageY } = e.nativeEvent;
      const from = start.current ?? { x: pageX, y: pageY };
      const at = origin.current ?? { x: 0, y: 0 };
      const point = {
        x: pageX - at.x,
        y: pageY - at.y,
        dx: pageX - from.x,
        dy: pageY - from.y,
        clientX: pageX,
        clientY: pageY,
      };
      last.current = point;
      return point;
    };
    const finish = (e: GestureResponderEvent, cancelled: boolean) => {
      if (!start.current) return;
      // A terminated gesture may carry no position: report the last one.
      const point =
        typeof e.nativeEvent?.pageX === 'number' ? pointOf(e) : last.current;
      start.current = null;
      if (cancelled && live.current.onDragCancel) {
        live.current.onDragCancel(point);
      } else {
        live.current.onDragEnd?.(point);
      }
    };
    return PanResponder.create({
      onStartShouldSetPanResponder: () => !live.current.disabled,
      onMoveShouldSetPanResponder: () => !live.current.disabled,
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: e => {
        const { pageX, pageY, locationX, locationY } = e.nativeEvent;
        // Never measured (no layout yet): the touch's own offset, which is
        // the surface's when the touch landed on the surface itself.
        if (
          !origin.current &&
          !live.current.relativeTo &&
          typeof locationX === 'number'
        ) {
          origin.current = { x: pageX - locationX, y: pageY - locationY };
        }
        measure();
        start.current = { x: pageX, y: pageY };
        live.current.onDragStart?.(pointOf(e));
      },
      onPanResponderMove: e => {
        if (!start.current) return;
        live.current.onDragMove?.(pointOf(e));
      },
      onPanResponderRelease: e => finish(e, false),
      onPanResponderTerminate: e => finish(e, true),
    });
  });

  return (
    <View
      ref={view}
      testID={testID}
      accessibilityLabel={ariaLabel}
      className={className}
      style={dynamicViewStyle(dynamicStyle)}
      onLayout={measure}
      {...responder.panHandlers}
    >
      {children}
    </View>
  );
};

DragSurface.displayName = 'DragSurface';
