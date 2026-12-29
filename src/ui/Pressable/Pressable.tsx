import * as React from 'react';
import {
  Pressable as RNPressable,
  type GestureResponderEvent,
} from 'react-native';
import { cn } from '../../lib/utils';
import { pressProps } from '../../lib/a11y';
import { openUrl } from '../../lib/platform-services';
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
 *
 * With `href` it is a link, as the web's `<a href>`: it announces itself as
 * a link, and a press opens the URL with the system (`openUrl`) after
 * `onClick`, unless `onClick` called `e.preventDefault()`.
 */

/** The roles a `Pressable` can announce, on both platforms. */
export type PressableRole =
  | 'button'
  | 'link'
  | 'checkbox'
  | 'switch'
  | 'tab'
  | 'menuitem'
  | 'option'
  | 'radio'
  | 'none';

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
  /** The accessible name, under its ARIA name (`label` wins if both). */
  'aria-label'?: string;
  /**
   * The role announced, when it is not `button` (or `link` with `href`).
   */
  role?: PressableRole;
  /** Makes it a link: a press opens this URL after `onClick`. */
  href?: string;
  /** Web only (where the link opens); accepted for parity. */
  target?: '_blank' | '_self' | '_parent' | '_top';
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
      'aria-label': ariaLabel,
      role,
      href,
      id,
      testID,
    },
    ref
  ) => {
    const target = { id };
    const onPressed =
      href === undefined
        ? undefined
        : () => {
            openUrl(href).catch(() => undefined);
          };
    return (
      <RNPressable
        ref={ref}
        nativeID={id}
        testID={testID}
        disabled={disabled}
        {...pressProps(
          pressHandler(onClick, onPress, { target, onPressed }),
          disabled
        )}
        onPressIn={pointerHandler(
          'pointerdown',
          onPointerDown,
          undefined,
          target
        )}
        onPressOut={pointerHandler('pointerup', onPointerUp, undefined, target)}
        accessibilityRole={href === undefined ? 'button' : 'link'}
        role={role}
        accessibilityLabel={label ?? ariaLabel}
        accessibilityState={{ disabled: !!disabled }}
        className={cn('flex-col', disabled && 'opacity-50', className)}
      >
        {children}
      </RNPressable>
    );
  }
);
Pressable.displayName = 'Pressable';
