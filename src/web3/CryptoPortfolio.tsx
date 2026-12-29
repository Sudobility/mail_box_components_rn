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

export interface CryptoPortfolioProps extends ViewProps {
  disabled?: boolean;
  /** Called when pressed, with a web-style event. */
  onClick?: WebEventHandler<WebPointerEvent>;
  /** @deprecated Use `onClick`. Removed in the next release. */
  onPress?: () => void;
  children?: React.ReactNode;
}

/**
 * CryptoPortfolio component for React Native
 * A container for crypto portfolio display
 */
export const CryptoPortfolio: React.FC<CryptoPortfolioProps> = ({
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
      accessibilityLabel='Crypto Portfolio'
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
        <Text className='text-foreground'>Crypto Portfolio Component</Text>
      )}
    </Pressable>
  );
};
