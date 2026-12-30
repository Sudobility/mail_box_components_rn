import * as React from 'react';
import {
  Pressable as RNPressable,
  type GestureResponderEvent,
} from 'react-native';
import { cn } from '../../lib/utils';
import { MIN_TOUCH_TARGET } from '../../lib/touch-target';
import { pressProps } from '../../lib/a11y';
import { openUrl } from '../../lib/platform-services';
import {
  pointerHandler,
  pressHandler,
  type WebEventHandler,
  type WebPointerEvent,
} from '../../lib/web-events';
import {
  dynamicViewStyle,
  type DataAttributes,
  type DynamicStyle,
  type PressModifiers,
} from '../../lib/element-props';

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
  /**
   * A long press (a touch held on the area). The web has no such gesture
   * and ignores the prop there.
   */
  onLongPress?: () => void;
  /**
   * A toggle and whether it is on. Reported as the selected accessibility
   * state ("selected" in VoiceOver and TalkBack), the web's `aria-pressed`.
   */
  'aria-pressed'?: boolean;
  /** Whether it is the selected one of a set (a `tab`, an `option`). */
  'aria-selected'?: boolean;
  /** Whether it is checked (a `checkbox`, `radio` or `switch`). */
  'aria-checked'?: boolean;
  /** The web's tooltip. React Native has none: accepted and ignored. */
  title?: string;
  /**
   * The opacity while the area is touched (1: no dimming). Left out, the
   * area draws nothing while touched, as before. The web ignores it.
   */
  activeOpacity?: number;
  /**
   * Web: keeps keyboard focus where it is on a pointer press. A React
   * Native press never moves focus: accepted for parity.
   */
  keepFocus?: boolean;
  /** The web's form-button type. React Native has no forms: ignored. */
  type?: 'button' | 'submit' | 'reset';
  /** Whether what it controls (a menu, a panel) is showing. */
  'aria-expanded'?: boolean;
  /** Web only (which popup it opens); accepted for parity. */
  'aria-haspopup'?: boolean | 'menu' | 'listbox' | 'dialog';
  /** Web only (the id of what it controls); accepted for parity. */
  'aria-controls'?: string;
  /** The web's `data-*` attributes; ignored. */
  data?: DataAttributes;
  /** Inline style for data-driven values (see `DynamicStyle`). */
  dynamicStyle?: DynamicStyle;
  /**
   * Extends the touch area this many points past each edge. The web sizes
   * its target with padding and ignores it.
   */
  hitSlop?: number;
  /**
   * A pointer over it or not: macOS and Windows only; a touch screen has
   * no hover.
   */
  onHoverChange?: (hovered: boolean) => void;
  /**
   * Whether a disabled pressable is dimmed (half opacity). Default true;
   * `false` leaves the look to `className`.
   */
  dimDisabled?: boolean;
  /**
   * The web's double click. Delivered where the platform reports click
   * counts (macOS, Windows); a touch screen has none.
   */
  onDoubleClick?: () => void;
  /** Work is under way: the busy accessibility state. */
  'aria-busy'?: boolean;
  /**
   * A longer description read after the name: the accessibility hint (the
   * web's `aria-description`).
   */
  'aria-description'?: string;
  /**
   * Android: the system's borderless ripple while touched (an icon
   * button's). Other platforms ignore it.
   */
  ripple?: boolean;
  /**
   * The web's `pointercancel`. Here a press-out always follows a press-in
   * (`onPointerUp`), also when the system takes the touch: accepted for
   * parity and never called (the web passes the modifier keys held).
   */
  onPointerCancel?: (event: PressModifiers) => void;
  /** The web's pointer capture; a press-out always arrives here: ignored. */
  capturePointer?: boolean;
  /** The web's element (`'div'`: not a `<button>`); ignored. */
  as?: 'button' | 'div';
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
      onLongPress,
      'aria-pressed': ariaPressed,
      'aria-selected': ariaSelected,
      'aria-checked': ariaChecked,
      activeOpacity,
      'aria-expanded': ariaExpanded,
      dynamicStyle,
      hitSlop,
      onHoverChange,
      dimDisabled = true,
      onDoubleClick,
      'aria-busy': ariaBusy,
      'aria-description': ariaDescription,
      ripple = false,
    },
    ref
  ) => {
    const selected = ariaSelected ?? ariaPressed;
    const dynamic = dynamicViewStyle(dynamicStyle);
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
        hitSlop={hitSlop}
        accessibilityHint={ariaDescription}
        {...(ripple
          ? {
              android_ripple: {
                borderless: true,
                radius: MIN_TOUCH_TARGET / 2,
              },
            }
          : {})}
        {...(onHoverChange
          ? {
              onHoverIn: () => onHoverChange(true),
              onHoverOut: () => onHoverChange(false),
            }
          : {})}
        {...pressProps(
          pressHandler(
            onClick,
            onDoubleClick
              ? event => {
                  onPress?.(event);
                  // The desktop platforms count clicks on the press.
                  const clicks = (
                    event.nativeEvent as { clickCount?: number } | undefined
                  )?.clickCount;
                  if (clicks === 2) onDoubleClick();
                }
              : onPress,
            { target, onPressed }
          ),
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
        onLongPress={onLongPress && !disabled ? () => onLongPress() : undefined}
        accessibilityState={{
          disabled: !!disabled,
          ...(ariaBusy !== undefined ? { busy: ariaBusy } : {}),
          ...(selected !== undefined ? { selected } : {}),
          ...(ariaChecked !== undefined ? { checked: ariaChecked } : {}),
          ...(ariaExpanded !== undefined ? { expanded: ariaExpanded } : {}),
        }}
        style={
          activeOpacity === undefined
            ? dynamic
            : ({ pressed }) => [
                dynamic,
                pressed && !disabled ? { opacity: activeOpacity } : undefined,
              ]
        }
        className={cn(
          'flex-col',
          disabled && dimDisabled && 'opacity-50',
          className
        )}
      >
        {children}
      </RNPressable>
    );
  }
);
Pressable.displayName = 'Pressable';
