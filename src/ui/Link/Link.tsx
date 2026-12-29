import * as React from 'react';
import { Text, Pressable, Linking } from 'react-native';
import { cn } from '../../lib/utils';
import { textVariants } from '@sudobility/design';
import { pressProps } from '../../lib/a11y';
import {
  pressHandler,
  type WebEventHandler,
  type WebPointerEvent,
} from '../../lib/web-events';

export interface LinkProps {
  /** Link URL */
  href: string;
  /** Link content */
  children: React.ReactNode;
  /** Variant style */
  variant?: 'default' | 'primary' | 'secondary' | 'muted' | 'underline';
  /** Show external icon indicator */
  showExternalIcon?: boolean;
  /** Disabled state */
  disabled?: boolean;
  /** Additional className */
  className?: string;
  /**
   * Called when pressed, with a web-style event. The link then opens `href`
   * unless the handler calls `e.preventDefault()`.
   */
  onClick?: WebEventHandler<WebPointerEvent>;
  /** @deprecated Use `onClick`. Removed in the next release. */
  onPress?: () => void;
}

/**
 * Link Component
 *
 * Versatile link component for React Native with external link handling.
 * Opens URLs using Linking API.
 *
 * @example
 * ```tsx
 * <Link href="https://example.com">External Site</Link>
 * ```
 *
 * @example
 * ```tsx
 * <Link
 *   href="https://docs.example.com"
 *   variant="primary"
 *   showExternalIcon
 * >
 *   Documentation
 * </Link>
 * ```
 */
export const Link: React.FC<LinkProps> = ({
  href,
  children,
  variant = 'default',
  showExternalIcon = false,
  disabled = false,
  className,
  onClick,
  onPress,
}) => {
  // Auto-detect external links
  const isExternal = href.startsWith('http://') || href.startsWith('https://');

  // Variant configurations using DS textVariants.link where applicable
  const variantClasses = {
    default: textVariants.link.subtle(),
    primary: `${textVariants.link.default()} font-medium`,
    secondary: textVariants.link.muted(),
    muted: 'text-muted-foreground',
    underline: textVariants.link.default(),
  };

  const openUrl = async () => {
    try {
      const supported = await Linking.canOpenURL(href);
      if (supported) {
        await Linking.openURL(href);
      }
    } catch (error) {
      console.error('Failed to open URL:', error);
    }
  };

  /*
    The deprecated `onPress` replaces the navigation, as it always did. With
    `onClick` the link navigates, as on the web, unless the handler calls
    `e.preventDefault()`.
  */
  const handlePress = pressHandler(onClick, onPress, {
    onPressed: onPress
      ? undefined
      : () => {
          void openUrl();
        },
  });

  if (disabled) {
    return (
      <Text className={cn('opacity-50', variantClasses[variant], className)}>
        {children}
        {showExternalIcon && isExternal && <Text className='text-xs'> ↗</Text>}
      </Text>
    );
  }

  return (
    <Pressable
      {...pressProps(handlePress)}
      accessibilityRole='link'
      accessibilityLabel={typeof children === 'string' ? children : href}
    >
      <Text className={cn(variantClasses[variant], className)}>
        {children}
        {showExternalIcon && isExternal && <Text className='text-xs'> ↗</Text>}
      </Text>
    </Pressable>
  );
};
