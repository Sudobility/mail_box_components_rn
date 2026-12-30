import * as React from 'react';
import { Text as RNText } from 'react-native';
import { cn } from '../../lib/utils';
import { pressProps } from '../../lib/a11y';
import { openUrl } from '../../lib/platform-services';
import {
  pressHandler,
  type WebEventHandler,
  type WebPointerEvent,
} from '../../lib/web-events';
import {
  dynamicTextStyle,
  type DataAttributes,
  type DynamicStyle,
} from '../../lib/element-props';
import { designTokens } from '@sudobility/design';

const { typography } = designTokens;

// Semantic text colors mapped to the design system's theme tokens. These resolve
// to CSS variables (hsl(var(--foreground)), ...) so they reflect the active
// design style AND flip automatically between light and dark — no `dark:`
// variants needed.
const colorClasses = {
  default: 'text-foreground',
  muted: 'text-muted-foreground',
  primary: 'text-primary',
  success: 'text-success',
  warning: 'text-warning',
  danger: 'text-destructive',
} as const;

export interface TextProps {
  /** Text content */
  children: React.ReactNode;
  /** Size variant */
  size?: 'xs' | 'sm' | 'base' | 'lg' | 'xl' | '2xl' | '3xl' | '4xl';
  /** Weight variant */
  weight?: 'light' | 'normal' | 'medium' | 'semibold' | 'bold';
  /** Color variant */
  color?: 'default' | 'muted' | 'primary' | 'success' | 'warning' | 'danger';
  /** Text alignment */
  align?: 'left' | 'center' | 'right';
  /** Text transform */
  transform?: 'none' | 'uppercase' | 'lowercase' | 'capitalize';
  /** Number of lines (for truncation) */
  numberOfLines?: number;
  /** The web's name for `numberOfLines` (`numberOfLines` wins if both). */
  lineClamp?: number;
  /** The web's single-line truncation: `numberOfLines={1}`. */
  truncate?: boolean;
  /** Whether the reader can select (and copy) the text. */
  selectable?: boolean;
  /** The role announced, for text that is a live region or a heading. */
  role?: TextRole;
  /** Announces changes to the text to assistive technology. */
  'aria-live'?: 'off' | 'polite' | 'assertive';
  /**
   * The name assistive technology reads instead of the visible text (a
   * loading placeholder's "..." announced as "Loading balance").
   */
  'aria-label'?: string;
  /**
   * Web only (the HTML element rendered); accepted so shared code can pass
   * it, and ignored: React Native has one text element.
   */
  as?:
    | 'p'
    | 'span'
    | 'div'
    | 'label'
    | 'strong'
    | 'em'
    | 'small'
    | 'h1'
    | 'h2'
    | 'h3'
    | 'h4'
    | 'h5'
    | 'h6'
    | 'del'
    | 'ins'
    | 'dt'
    | 'dd'
    | 'li'
    | 'legend'
    | 'figcaption';
  /** Additional className */
  className?: string;
  /** The text's id (its `nativeID`). */
  id?: string;
  /** The web's `<label for>`; accepted and ignored (use `Label`). */
  htmlFor?: string;
  testID?: string;
  /** The web's tooltip; accepted and ignored. */
  title?: string;
  /** The web's `data-*` attributes; ignored. */
  data?: DataAttributes;
  /** Inline style for data-driven values (see `DynamicStyle`). */
  dynamicStyle?: DynamicStyle;
  /** Writing direction (the web's `dir`). */
  dir?: 'ltr' | 'rtl';
  'aria-hidden'?: boolean;
  /**
   * Makes the text a link in the line it sits in: a press opens the URL
   * with the system after `onClick`, unless `onClick` called
   * `e.preventDefault()`.
   */
  href?: string;
  /** Web only (where the link opens); accepted for parity. */
  target?: '_blank' | '_self' | '_parent' | '_top';
  /**
   * Makes the text pressable where it sits (an inline link or action inside
   * a paragraph), announced as a link. Called with a web-style event.
   */
  onClick?: WebEventHandler<WebPointerEvent>;
  /**
   * What a text with `onClick` (and no `href`) is to assistive technology.
   * `'link'` (default): announced as a link. `'none'`: a plain text that
   * takes a press (a heading pressed to edit it): no role. (The web also
   * drops the tab stop and the Enter key.)
   */
  pressRole?: 'link' | 'none';
  /**
   * No look of its own: no size, weight or colour classes, so a text
   * inside another text takes the outer one's (React Native's own
   * inheritance; a text that is not inside one takes the platform default)
   * and `className` / `dynamicStyle` are its whole look. `size`, `weight`
   * and `color` are then ignored unless stated.
   */
  bare?: boolean;
}

/** The roles a `Text` can take, on both platforms. */
export type TextRole =
  | 'alert'
  | 'status'
  | 'heading'
  | 'log'
  | 'note'
  | 'timer'
  | 'none'
  | 'presentation';

/**
 * Text Component
 *
 * Versatile text component with consistent styling.
 * Supports various sizes, weights, colors, and formatting options.
 *
 * @example
 * ```tsx
 * <Text size="lg" weight="semibold">
 *   Large semibold text
 * </Text>
 * ```
 *
 * @example
 * ```tsx
 * <Text color="muted" size="sm">
 *   Muted small text
 * </Text>
 * ```
 */
export const Text: React.FC<TextProps> = ({
  children,
  size: sizeProp,
  weight: weightProp,
  color: colorProp,
  align,
  transform = 'none',
  numberOfLines,
  lineClamp,
  truncate,
  selectable,
  role,
  'aria-live': ariaLive,
  'aria-label': ariaLabel,
  className,
  as: element,
  id,
  testID,
  dynamicStyle,
  dir,
  'aria-hidden': ariaHidden,
  href,
  onClick,
  pressRole = 'link',
  bare = false,
}) => {
  const size = sizeProp ?? 'base';
  const weight = weightProp ?? 'normal';
  const color = colorProp ?? 'default';
  const pressable = onClick !== undefined || href !== undefined;
  const dynamic = dynamicTextStyle(dynamicStyle);
  return (
    <RNText
      nativeID={id}
      testID={testID}
      aria-hidden={ariaHidden}
      style={
        dir || dynamic
          ? [dir ? { writingDirection: dir } : undefined, dynamic]
          : undefined
      }
      {...(pressable
        ? {
            ...pressProps(
              pressHandler(onClick, undefined, {
                target: { id },
                onPressed:
                  href === undefined
                    ? undefined
                    : () => {
                        openUrl(href).catch(() => undefined);
                      },
              })
            ),
            ...(pressRole === 'none' && href === undefined
              ? {}
              : { accessibilityRole: 'link' as const }),
          }
        : {})}
      className={cn(
        (!bare || sizeProp) && typography.size[size],
        (!bare || weightProp) && typography.weight[weight],
        (!bare || colorProp) && colorClasses[color],
        align ? typography.align[align] : '',
        transform !== 'none' ? typography.transform[transform] : '',
        element === 'del' && 'line-through',
        element === 'ins' && 'underline',
        className
      )}
      numberOfLines={numberOfLines ?? lineClamp ?? (truncate ? 1 : undefined)}
      selectable={selectable}
      role={
        role ??
        (!pressable && element && /^h[1-6]$/.test(element)
          ? 'heading'
          : undefined)
      }
      aria-live={ariaLive}
      aria-label={ariaLabel}
    >
      {children}
    </RNText>
  );
};
