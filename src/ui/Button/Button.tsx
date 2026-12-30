import * as React from 'react';
import {
  ActivityIndicator,
  Platform,
  Pressable,
  Text,
  type GestureResponderEvent,
  type PressableProps,
} from 'react-native';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '../../lib/utils';
import { touchSlop, type HitSlop } from '../../lib/touch-target';
import { pressProps } from '../../lib/a11y';
import { openUrl } from '../../lib/platform-services';
import {
  pointerHandler,
  pressHandler,
  type WebEventHandler,
  type WebPointerEvent,
} from '../../lib/web-events';
import { extractTextColorClasses } from '../../lib/text-color';
import {
  elementHandle,
  type DataAttributes,
  type ElementHandle,
  type MeasurableView,
} from '../../lib/element-props';

/**
 * What each size needs added to reach the minimum touch target.
 *
 * Keyed by the size variant so the numbers sit beside the heights they answer
 * for — `sm` is `h-8`, `icon` is `h-10 w-10`, and the rest are already tall
 * enough that `touchSlop` returns zeros.
 */
/** See the `android_ripple` note on the `Pressable` below. */
const RIPPLE = { borderless: false } as const;
const PRESSED_STYLE = Platform.OS === 'ios' ? { opacity: 0.6 } : undefined;

const SIZE_SLOP: Record<string, HitSlop> = {
  default: touchSlop(999, 40),
  sm: touchSlop(999, 32),
  lg: touchSlop(999, 48),
  icon: touchSlop(40, 40),
};
import { variants as v } from '@sudobility/design';
import {
  ButtonBaseProps,
  extractTextClasses,
  getButtonVariantClass,
  useButtonState,
} from './Button.shared';

const buttonVariants = cva(
  'min-h-[44px] items-center justify-center flex-row',
  {
    variants: {
      variant: {
        default: '',
        primary: '',
        secondary: '',
        outline: '',
        ghost: '',
        destructive: '',
        'destructive-outline': '',
        success: '',
        link: '',
        gradient: '',
        'gradient-secondary': '',
        'gradient-success': '',
        wallet: '',
        connect: '',
        disconnect: '',
      },
      size: {
        default: '',
        sm: 'h-8 px-3',
        lg: 'h-12 px-6',
        icon: 'h-10 w-10 p-0',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  }
);

export interface ButtonProps
  extends
    ButtonBaseProps,
    Omit<
      PressableProps,
      | 'children'
      | 'disabled'
      | 'onPointerDown'
      | 'onPointerUp'
      | 'aria-expanded'
    >,
    Omit<VariantProps<typeof buttonVariants>, 'variant' | 'size'> {
  /** Called when the button is pressed, with a web-style event. */
  onClick?: WebEventHandler<WebPointerEvent>;
  /** Called when a press starts, with a web-style event. */
  onPointerDown?: WebEventHandler<WebPointerEvent>;
  /** Called when a press ends, with a web-style event. */
  onPointerUp?: WebEventHandler<WebPointerEvent>;
  /** @deprecated Use `onClick`. Removed in the next release. */
  onPress?: (event: GestureResponderEvent) => void;
  /** @deprecated Use `onPointerDown`. Removed in the next release. */
  onPressIn?: PressableProps['onPressIn'];
  /** @deprecated Use `onPointerUp`. Removed in the next release. */
  onPressOut?: PressableProps['onPressOut'];
  /** Accessibility label for screen readers */
  accessibilityLabel?: string;
  /** Additional text styles for the button text */
  textClassName?: string;
  /**
   * Makes the button a link, as on web (`<a href>`): a press opens the URL
   * with the system after `onClick`, unless `onClick` called
   * `preventDefault()`, and the button announces itself as a link.
   */
  href?: string;
  /** Web only (`<a download>`); accepted for parity. */
  download?: boolean | string;
  /**
   * A handle on the button: focus on demand (macOS, Windows), its window box,
   * and the ref an `ActionMenu anchor` takes. Any React ref.
   */
  handle?: React.Ref<ElementHandle>;
  /**
   * The web's form-button type. A no-op on React Native, which has no
   * forms: a `'submit'` button does not submit anything, so do the work in
   * `onClick` on both platforms.
   */
  type?: 'button' | 'submit' | 'reset';
  /**
   * Whether what this button controls is expanded (a disclosure or menu
   * trigger). Reported as the expanded accessibility state.
   */
  'aria-expanded'?: boolean | 'true' | 'false';
  /**
   * The id of the element this button controls. Accepted for parity; React
   * Native has no equivalent relation, so nothing reads it.
   */
  'aria-controls'?: string;
  /**
   * A toggle button's pressed state. Reported as a toggle button with the
   * checked accessibility state (`'mixed'` stays mixed).
   */
  'aria-pressed'?: boolean | 'true' | 'false' | 'mixed';
  /** The web's tooltip. React Native has none: accepted and ignored. */
  title?: string;
  /**
   * Web: keeps keyboard focus where it is on a pointer press. A React
   * Native press never moves focus: accepted for parity.
   */
  keepFocus?: boolean;
  /** Web only (which popup it opens); accepted for parity. */
  'aria-haspopup'?: boolean | 'menu' | 'listbox' | 'dialog';
  /** The web's `data-*` attributes; ignored. */
  data?: DataAttributes;
}

/** The web's `boolean | 'true' | 'false'` as a boolean. */
const booleanish = (value: boolean | 'true' | 'false' | undefined) =>
  value === undefined ? undefined : value === true || value === 'true';

/**
 * Button component for React Native
 *
 * @example
 * ```tsx
 * <Button variant="primary" onClick={() => console.log('pressed')}>
 *   Press me
 * </Button>
 * ```
 */
export const Button = React.forwardRef<
  React.ElementRef<typeof Pressable>,
  ButtonProps
>(
  (
    {
      className,
      textClassName,
      variant = 'default',
      size = 'default',
      disabled,
      loading,
      onClick,
      onPress,
      onPointerDown,
      onPointerUp,
      onPressIn,
      onPressOut,
      accessibilityLabel,
      children,
      href,
      download: _download,
      handle,
      type: _type,
      'aria-expanded': ariaExpanded,
      'aria-controls': _ariaControls,
      'aria-pressed': ariaPressed,
      title: _title,
      keepFocus: _keepFocus,
      'aria-haspopup': _ariaHaspopup,
      data: _data,
      ...props
    },
    forwardedRef
  ) => {
    const view = React.useRef<MeasurableView | null>(null);
    const ref = React.useCallback(
      (node: React.ElementRef<typeof Pressable> | null) => {
        view.current = node as unknown as MeasurableView | null;
        if (typeof forwardedRef === 'function') forwardedRef(node);
        else if (forwardedRef) forwardedRef.current = node;
      },
      [forwardedRef]
    );
    React.useImperativeHandle(
      handle,
      () => elementHandle(() => view.current),
      []
    );
    const { isDisabled, showSpinner } = useButtonState(loading, disabled);
    const expanded = booleanish(ariaExpanded);
    const pressed =
      ariaPressed === 'mixed' ? ('mixed' as const) : booleanish(ariaPressed);

    const variantName = variant || 'default';
    const sizeName =
      size && size !== 'default' && size !== 'icon' ? size : undefined;

    const designSystemClass = getButtonVariantClass(variantName, sizeName, v);
    // RN doesn't inherit text color from the container; apply the variant's
    // text/font classes directly to the inner Text so it matches the web.
    const variantTextClass = extractTextClasses(designSystemClass);

    return (
      <Pressable
        ref={ref}
        className={cn(
          buttonVariants({ variant, size }),
          designSystemClass,
          isDisabled && 'opacity-50',
          className
        )}
        disabled={isDisabled}
        /*
          An assistive press calls `onPress` directly. On iOS VoiceOver falls
          back to a synthesized touch when `onAccessibilityTap` is absent, but
          macOS has no such fallback, so without it a button there cannot be
          pressed by VoiceOver or any other accessibility client. This was
          written out here first; it is `pressProps` now because every other
          touchable in the package needs the same pair.
        */
        {...pressProps(
          pressHandler(onClick, onPress, {
            onPressed:
              href === undefined
                ? undefined
                : () => {
                    openUrl(href).catch(() => undefined);
                  },
          }),
          isDisabled
        )}
        onPressIn={pointerHandler('pointerdown', onPointerDown, onPressIn)}
        onPressOut={pointerHandler('pointerup', onPointerUp, onPressOut)}
        /*
          `sm` is 32pt tall and `icon` is 40 — both under the 44/48 both
          platforms ask for. The hit region is extended rather than the button,
          because growing them would relayout every screen in every app that
          uses this library, and both platforms are explicit that it is the
          *touch area* the figure applies to. A caller passing its own hitSlop
          still wins: `props` is spread after this.
        */
        hitSlop={SIZE_SLOP[size ?? 'default']}
        /*
          What the button does while the finger is still down.

          It used to do nothing: the fill only changed once the touch *ended*,
          which reads as a control that did not notice the press — and on a
          slow frame as one that ignored it. Every native button on both
          platforms answers on touch-**down**, each in its own way, so this is
          two answers rather than one drawn compromise.

          Android gets the platform's own `RippleDrawable`, drawn by the OS
          from the touch point outwards on the UI thread — so it appears even
          while JavaScript is busy. iOS has no ripple; a `UIButton` dims the
          instant it is touched and restores on release, which is the pressed
          opacity. Deliberately not `TouchableOpacity`, whose 150ms fade is its
          own invention rather than UIKit's.

          A caller that wants neither passes its own: `props` spreads after.
        */
        android_ripple={RIPPLE}
        style={({ pressed }) =>
          pressed && !isDisabled ? PRESSED_STYLE : undefined
        }
        accessibilityRole={
          href !== undefined
            ? 'link'
            : pressed !== undefined
              ? 'togglebutton'
              : 'button'
        }
        accessibilityLabel={accessibilityLabel}
        accessibilityState={{
          disabled: isDisabled,
          ...(expanded !== undefined ? { expanded } : {}),
          ...(pressed !== undefined ? { checked: pressed } : {}),
        }}
        {...props}
      >
        {/*
          The spinner is drawn in the label's colour: NativeWind maps a text
          colour class onto `ActivityIndicator`'s `color`. It used to be
          `color='currentColor'`, which React Native cannot resolve, so the
          platform drew its own grey or accent on every variant.
        */}
        {showSpinner && (
          <ActivityIndicator
            size='small'
            className={cn(
              'mr-2',
              extractTextColorClasses(variantTextClass),
              extractTextColorClasses(textClassName)
            )}
          />
        )}
        {typeof children === 'string' ? (
          <Text
            className={cn(
              'text-center font-medium',
              variantTextClass,
              textClassName
            )}
          >
            {children}
          </Text>
        ) : (
          children
        )}
      </Pressable>
    );
  }
);

Button.displayName = 'Button';

export { buttonVariants };
