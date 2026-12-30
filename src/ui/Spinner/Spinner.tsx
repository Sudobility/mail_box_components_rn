import React from 'react';
import { View, ActivityIndicator, Text, type ViewProps } from 'react-native';
import { cn } from '../../lib/utils';
import { textVariants } from '@sudobility/design';

/**
 * Props for the Spinner loading indicator component.
 */
export interface SpinnerProps extends ViewProps {
  /** Size of the activity indicator. */
  size?: 'small' | 'default' | 'large' | 'extraLarge';
  /** Color variant for the spinner. */
  variant?: 'default' | 'white' | 'success' | 'warning' | 'error';
  /** The accessible name announced for the spinner. Default `'Loading'`. */
  ariaLabel?: string;
  /** @deprecated Use `ariaLabel`. Removed in the next release. */
  accessibilityLabel?: string;
  /** Text shown below the spinner when showText is true. */
  loadingText?: string;
  /** Whether to display loading text below the spinner. */
  showText?: boolean;
  /**
   * `'ink'`: drawn in the given `color` (a text colour around it does not
   * reach an activity indicator), not in a variant's. For a spinner that
   * takes a glyph's place in a button.
   */
  tone?: 'variant' | 'ink';
  /** With `tone='ink'`: the ink, as a colour value. */
  color?: string;
  /** The indicator's box in points, instead of `size`'s. */
  pixelSize?: number;
  /** Not announced (the control around it says it is busy). */
  'aria-hidden'?: boolean;
}

const sizeMap = {
  small: 'small' as const,
  default: 'small' as const,
  large: 'large' as const,
  extraLarge: 'large' as const,
};

/**
 * Each variant's colour, as a class. NativeWind maps a class's text colour
 * onto `ActivityIndicator`'s `color`, so the spinner follows whatever palette
 * the host applied — including one it sets at run time — with no hook.
 * `white` is for a spinner on a primary surface, so it is that surface's
 * foreground.
 */
const colorClassMap: Record<NonNullable<SpinnerProps['variant']>, string> = {
  default: 'text-primary',
  white: 'text-primary-foreground',
  success: 'text-success',
  warning: 'text-warning',
  error: 'text-destructive',
};

/**
 * Spinner component for React Native
 *
 * @example
 * ```tsx
 * <Spinner size="large" variant="default" />
 * ```
 */
export const Spinner: React.FC<SpinnerProps> = ({
  size = 'default',
  variant = 'default',
  className,
  ariaLabel,
  accessibilityLabel,
  loadingText = 'Loading...',
  showText = false,
  tone = 'variant',
  color,
  pixelSize,
  'aria-hidden': ariaHidden,
  ...props
}) => {
  const activitySize = sizeMap[size];

  return (
    <View
      className={cn('items-center justify-center', className)}
      {...(ariaHidden
        ? {
            accessible: false,
            accessibilityElementsHidden: true,
            importantForAccessibility: 'no-hide-descendants' as const,
          }
        : {
            accessibilityRole: 'progressbar' as const,
            accessibilityLabel: ariaLabel ?? accessibilityLabel ?? 'Loading',
          })}
      {...props}
    >
      <ActivityIndicator
        size={activitySize}
        {...(tone === 'ink'
          ? { color }
          : { className: colorClassMap[variant] })}
        style={
          pixelSize !== undefined
            ? { width: pixelSize, height: pixelSize }
            : undefined
        }
      />
      {showText && (
        <Text className={cn(textVariants.body.sm(), 'mt-2')}>
          {loadingText}
        </Text>
      )}
    </View>
  );
};
