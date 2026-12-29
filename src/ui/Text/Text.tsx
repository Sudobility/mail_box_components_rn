import * as React from 'react';
import { Text as RNText } from 'react-native';
import { cn } from '../../lib/utils';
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
  as?: 'p' | 'span' | 'div' | 'label' | 'strong' | 'em' | 'small';
  /** Additional className */
  className?: string;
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
  size = 'base',
  weight = 'normal',
  color = 'default',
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
}) => {
  return (
    <RNText
      className={cn(
        typography.size[size],
        typography.weight[weight],
        colorClasses[color],
        align ? typography.align[align] : '',
        transform !== 'none' ? typography.transform[transform] : '',
        className
      )}
      numberOfLines={numberOfLines ?? lineClamp ?? (truncate ? 1 : undefined)}
      selectable={selectable}
      role={role}
      aria-live={ariaLive}
      aria-label={ariaLabel}
    >
      {children}
    </RNText>
  );
};
