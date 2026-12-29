import React from 'react';
import { Text, Pressable, type ViewProps } from 'react-native';
import { cn } from '../index';
import { getCardVariantColors } from '@sudobility/design';
import {
  pressHandler,
  pressProps,
  type WebEventHandler,
  type WebPointerEvent,
} from '../index';

export interface GasTrackerProps extends ViewProps {
  disabled?: boolean;
  /** Called when pressed, with a web-style event. */
  onClick?: WebEventHandler<WebPointerEvent>;
  /** @deprecated Use `onClick`. Removed in the next release. */
  onPress?: () => void;
  children?: React.ReactNode;
}

/**
 * GasTracker component for React Native
 * A container for gas price tracking display
 */
export const GasTracker: React.FC<GasTrackerProps> = ({
  className,
  children,
  disabled = false,
  onClick,
  onPress,
  ...props
}) => {
  return (
    <Pressable
      {...pressProps(
        disabled ? undefined : pressHandler(onClick, onPress),
        disabled
      )}
      disabled={disabled}
      accessibilityRole='button'
      accessibilityLabel='Gas Tracker'
      accessibilityState={{ disabled }}
      className={cn(
        'p-4 rounded-lg',
        getCardVariantColors('bordered'),
        disabled && 'opacity-50',
        'active:bg-muted',
        className
      )}
      {...props}
    >
      {children || (
        <Text className='text-foreground'>Gas Tracker Component</Text>
      )}
    </Pressable>
  );
};
