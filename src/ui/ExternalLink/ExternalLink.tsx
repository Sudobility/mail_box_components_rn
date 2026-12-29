import * as React from 'react';
import { useCallback } from 'react';
import { Text, Pressable, Linking } from 'react-native';
import { cn } from '../../lib/utils';
import { textVariants } from '@sudobility/design';
import { pressProps } from '../../lib/a11y';
import {
  pressHandler,
  type WebEventHandler,
  type WebPointerEvent,
} from '../../lib/web-events';

export interface ExternalLinkProps {
  /** Link URL */
  href: string;
  /** Link text content */
  children: React.ReactNode;
  /** Show external icon */
  showIcon?: boolean;
  /** Icon position */
  iconPosition?: 'left' | 'right';
  /** Size variant */
  size?: 'sm' | 'md' | 'lg';
  /** Color variant */
  variant?: 'default' | 'primary' | 'muted';
  /** Additional className */
  className?: string;
  /**
   * Called when pressed, with a web-style event. The URL then opens unless
   * the handler calls `e.preventDefault()`.
   */
  onClick?: WebEventHandler<WebPointerEvent>;
  /** @deprecated Use `onClick`. Removed in the next release. */
  onPress?: () => void;
}

/**
 * ExternalLink Component
 *
 * Opens external URLs in the device browser.
 * Includes optional external link icon indicator.
 *
 * @example
 * ```tsx
 * <ExternalLink href="https://example.com">
 *   Visit Example
 * </ExternalLink>
 * ```
 *
 * @example
 * ```tsx
 * <ExternalLink
 *   href="https://docs.example.com"
 *   variant="primary"
 *   iconPosition="left"
 * >
 *   Read Documentation
 * </ExternalLink>
 * ```
 */
export const ExternalLink: React.FC<ExternalLinkProps> = ({
  href,
  children,
  showIcon = true,
  iconPosition = 'right',
  size = 'md',
  variant = 'default',
  className,
  onClick,
  onPress,
}) => {
  // Size configurations
  const sizeClasses = {
    sm: 'text-xs',
    md: 'text-sm',
    lg: 'text-base',
  };

  // Color variant configurations using DS textVariants.link
  const variantClasses = {
    default: textVariants.link.external(),
    primary: `${textVariants.link.default()} font-semibold`,
    muted: textVariants.link.muted(),
  };

  const openUrl = useCallback(async () => {
    try {
      const canOpen = await Linking.canOpenURL(href);
      if (canOpen) {
        await Linking.openURL(href);
      }
    } catch {
      // Failed to open URL
    }
  }, [href]);

  // `e.preventDefault()` in `onClick` keeps the browser closed.
  const handlePress = pressHandler(onClick, onPress, {
    onPressed: () => {
      void openUrl();
    },
  });

  return (
    <Pressable
      {...pressProps(handlePress)}
      className={cn('flex-row items-center gap-1', className)}
      accessibilityRole='link'
      accessibilityLabel={
        typeof children === 'string' ? children : 'External link'
      }
      accessibilityHint='Opens in external browser'
    >
      {showIcon && iconPosition === 'left' && (
        <Text className={cn(sizeClasses[size], variantClasses[variant])}>
          ↗
        </Text>
      )}
      <Text
        className={cn(sizeClasses[size], variantClasses[variant], 'underline')}
      >
        {children}
      </Text>
      {showIcon && iconPosition === 'right' && (
        <Text className={cn(sizeClasses[size], variantClasses[variant])}>
          ↗
        </Text>
      )}
    </Pressable>
  );
};
