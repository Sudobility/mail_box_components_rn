import * as React from 'react';
import { View, Text } from 'react-native';
import { cn } from '../../lib/utils';
import { colors } from '@sudobility/design';
import { useIconColor } from '../../lib/icon-color';
import { renderIcon, type IconLike } from '../../lib/web-content';

export interface IconTextProps {
  /** Icon element to display */
  icon: IconLike;
  /** Icon size, as on web (`xs` 12 … `xl` 32 points). */
  iconSize?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  /** Classes for the icon (web: on the icon component). */
  iconClassName?: string;
  /** Text content */
  children: React.ReactNode;
  /** Icon position */
  iconPosition?: 'left' | 'right' | 'top';
  /** Gap between icon and text */
  gap?: 'xs' | 'sm' | 'md' | 'lg';
  /** Text alignment (for top icon position) */
  align?: 'left' | 'center' | 'right';
  /** Color variant */
  variant?: 'default' | 'primary' | 'success' | 'warning' | 'danger' | 'muted';
  /** Additional className for the container */
  className?: string;
  /** Additional className for the text */
  textClassName?: string;
}

/**
 * IconText Component
 *
 * Displays an icon alongside text content with flexible positioning and styling.
 * Commonly used for buttons, labels, list items, and feature highlights.
 *
 * @example
 * ```tsx
 * <IconText icon={<CheckIcon />}>
 *   Feature enabled
 * </IconText>
 * ```
 *
 * @example
 * ```tsx
 * <IconText
 *   icon={<StarIcon />}
 *   iconPosition="top"
 *   align="center"
 *   variant="primary"
 * >
 *   Premium Feature
 * </IconText>
 * ```
 */
/** Points for each web icon size (`h-3` … `h-8`). */
const ICON_SIZE = { xs: 12, sm: 16, md: 20, lg: 24, xl: 32 } as const;

/** The theme colour each variant gives the icon (its text classes). */
const VARIANT_TOKEN = {
  default: 'mutedForeground',
  primary: 'info',
  success: 'success',
  warning: 'warning',
  danger: 'destructive',
  muted: 'mutedForeground',
} as const;

export const IconText: React.FC<IconTextProps> = ({
  icon,
  children,
  iconSize = 'md',
  iconClassName,
  iconPosition = 'left',
  gap = 'md',
  align = 'left',
  variant = 'default',
  className,
  textClassName,
}) => {
  // Gap configurations
  const gapClasses = {
    xs: 'gap-1',
    sm: 'gap-2',
    md: 'gap-3',
    lg: 'gap-4',
  };

  // Alignment classes (for top icon position)
  const alignClasses = {
    left: 'items-start',
    center: 'items-center',
    right: 'items-end',
  };

  // Text alignment classes
  const textAlignClasses = {
    left: 'text-left',
    center: 'text-center',
    right: 'text-right',
  };

  // Color variant configurations using DS semantic references
  const variantClasses = {
    default: 'text-muted-foreground',
    primary: colors.component.alert.info.icon,
    success: colors.component.alert.success.icon,
    warning: colors.component.alert.warning.icon,
    danger: colors.component.alert.error.icon,
    muted: 'text-muted-foreground',
  };

  const iconColor = useIconColor(VARIANT_TOKEN[variant]);

  // Layout based on icon position
  const layoutClasses = {
    left: 'flex-row items-center',
    right: 'flex-row-reverse items-center',
    top: 'flex-col',
  };

  return (
    <View
      className={cn(
        'flex',
        layoutClasses[iconPosition],
        gapClasses[gap],
        iconPosition === 'top' && alignClasses[align],
        className
      )}
    >
      {renderIcon(icon, {
        className: iconClassName,
        color: iconColor,
        size: ICON_SIZE[iconSize],
      })}
      <Text
        className={cn(
          variantClasses[variant],
          iconPosition === 'top' && textAlignClasses[align],
          textClassName
        )}
      >
        {children}
      </Text>
    </View>
  );
};
