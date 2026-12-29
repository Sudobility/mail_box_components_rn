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

export interface WorkflowTemplateProps extends ViewProps {
  disabled?: boolean;
  /** Called when pressed, with a web-style event. */
  onClick?: WebEventHandler<WebPointerEvent>;
  /** @deprecated Use `onClick`. Removed in the next release. */
  onPress?: () => void;
  children?: React.ReactNode;
}

export const WorkflowTemplate: React.FC<WorkflowTemplateProps> = ({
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
    accessibilityLabel='Workflow Template'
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
      <Text className='text-foreground'>WorkflowTemplate Component</Text>
    )}
  </Pressable>
);
