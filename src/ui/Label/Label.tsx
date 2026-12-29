import * as React from 'react';
import { Text, type GestureResponderEvent, TextProps } from 'react-native';
import { cn } from '../../lib/utils';
import { textVariants } from '@sudobility/design';
import { pressProps } from '../../lib/a11y';
import { focusField, labelNativeId } from '../../lib/web-input-attrs';

export interface LabelProps extends TextProps {
  /** Label content */
  children: React.ReactNode;
  /** Whether the associated input is required */
  required?: boolean;
  /** Whether the label is disabled */
  disabled?: boolean;
  /** Additional className */
  className?: string;
  /**
   * The `id` of the field this labels, as on web. The label takes the
   * `nativeID` the `Input`/`TextArea` with that `id` is labelled by (its
   * `aria-labelledby`), and a press focuses that field, as a web
   * `<label for>` does.
   */
  htmlFor?: string;
}

/**
 * Label Component
 *
 * Text label for form inputs with proper styling.
 *
 * @example
 * ```tsx
 * <Label>Email Address</Label>
 * <Input placeholder="Enter your email" />
 * ```
 *
 * @example
 * ```tsx
 * <Label required>Password</Label>
 * <Input secureTextEntry />
 * ```
 */
export const Label = React.forwardRef<Text, LabelProps>(
  (
    { children, required, disabled, className, htmlFor, onPress, ...props },
    ref
  ) => {
    const handlePress =
      htmlFor === undefined
        ? onPress
        : (e: GestureResponderEvent) => {
            onPress?.(e);
            if (!disabled) focusField(htmlFor);
          };
    return (
      <Text
        ref={ref}
        {...(htmlFor !== undefined && props.id === undefined
          ? { nativeID: labelNativeId(htmlFor) }
          : {})}
        {...(handlePress ? pressProps(handlePress) : {})}
        className={cn(
          textVariants.label.default(),
          disabled && 'opacity-70',
          className
        )}
        accessibilityRole='text'
        {...props}
      >
        {children}
        {required && <Text className='text-destructive ml-1'>*</Text>}
      </Text>
    );
  }
);

Label.displayName = 'Label';
