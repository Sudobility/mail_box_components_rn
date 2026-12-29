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

export interface ConflictResolverProps extends ViewProps {
  disabled?: boolean;
  /** Called when pressed, with a web-style event. */
  onClick?: WebEventHandler<WebPointerEvent>;
  /** @deprecated Use `onClick`. Removed in the next release. */
  onPress?: () => void;
  children?: React.ReactNode;
}

export const ConflictResolver: React.FC<ConflictResolverProps> = ({
  className,
  children,
  disabled = false,
  onClick,
  onPress,
  ...props
}) => (
  <Pressable
    {...pressProps(
      disabled ? undefined : pressHandler(onClick, onPress),
      disabled
    )}
    disabled={disabled}
    accessibilityRole='button'
    accessibilityLabel='Conflict Resolver'
    accessibilityState={{ disabled }}
    className={cn(
      'p-4 rounded-lg',
      getCardVariantColors('bordered'),
      disabled && 'opacity-50',
      className
    )}
    {...props}
  >
    {children || (
      <Text className='text-foreground'>ConflictResolver Component</Text>
    )}
  </Pressable>
);
