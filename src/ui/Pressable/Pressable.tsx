import * as React from 'react';
import {
  Pressable as RNPressable,
  type GestureResponderEvent,
} from 'react-native';
import { cn } from '../../lib/utils';
import { pressProps } from '../../lib/a11y';
import {
  pointerHandler,
  pressHandler,
  type WebEventHandler,
  type WebPointerEvent,
} from '../../lib/web-events';

/**
 * Pressable: an unstyled pressable container.
 *
 * A layout primitive of `@sudobility/ui` (plan `ui.md`, phase 1b), with the
 * same props as the web `Pressable` in `@sudobility/components` (which is a
 * `<button type="button">` with its styling removed): for a card, row or tile
 * that responds to a press without looking like a button. It announces
 * itself as a button and is operable by assistive technology on every
 * platform (`pressProps`).
 */
export interface PressableProps {
  children?: React.ReactNode;
  className?: string;
  /** Called on a press, with a web-style event. */
  onClick?: WebEventHandler<WebPointerEvent>;
  onPointerDown?: WebEventHandler<WebPointerEvent>;
  onPointerUp?: WebEventHandler<WebPointerEvent>;
  /** @deprecated Use `onClick`. Removed in the next release. */
  onPress?: (event: GestureResponderEvent) => void;
  disabled?: boolean;
  /** The accessible name, when the children do not say it. */
  label?: string;
  /** Also the `nativeID`, reported as `e.target.id`. */
  id?: string;
  testID?: string;
}

export const Pressable = React.forwardRef<
  React.ElementRef<typeof RNPressable>,
  PressableProps
>(
  (
    {
      children,
      className,
      onClick,
      onPointerDown,
      onPointerUp,
      onPress,
      disabled,
      label,
      id,
      testID,
    },
    ref
  ) => {
    const target = { id };
    return (
      <RNPressable
        ref={ref}
        nativeID={id}
        testID={testID}
        disabled={disabled}
        {...pressProps(pressHandler(onClick, onPress, { target }), disabled)}
        onPressIn={pointerHandler(
          'pointerdown',
          onPointerDown,
          undefined,
          target
        )}
        onPressOut={pointerHandler('pointerup', onPointerUp, undefined, target)}
        accessibilityRole='button'
        accessibilityLabel={label}
        accessibilityState={{ disabled: !!disabled }}
        className={cn('flex-col', disabled && 'opacity-50', className)}
      >
        {children}
      </RNPressable>
    );
  }
);
Pressable.displayName = 'Pressable';
