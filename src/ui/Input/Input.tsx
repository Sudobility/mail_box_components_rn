import * as React from 'react';
import { TextInput, type TextInputProps } from 'react-native';
import { cn } from '../../lib/utils';
import { variants as v } from '@sudobility/design';
import { textInputDefaults } from '../../lib/text-input';
import { stripWebOnlyClasses } from '../Button/Button.shared';
import {
  useWebTextInput,
  type ReplacedTextInputProps,
  type RnTextInputHandlers,
  type WebTextInputHandlers,
} from '../../lib/web-text-input';

// CSS pseudo-class selectors (focus:, disabled:) and focus rings don't work in
// RN, so we apply state classes via component state. The shared variant now
// uses a filled muted surface instead of a visible border.
const inputFocusClass = 'bg-background';
const inputErrorClass = 'bg-destructive/10';
const inputDisabledClass = 'opacity-50 bg-muted';

export interface InputProps
  extends
    Omit<TextInputProps, 'style' | ReplacedTextInputProps>,
    WebTextInputHandlers,
    RnTextInputHandlers {
  /** Additional class names for styling */
  className?: string;
  /** Error state */
  error?: boolean;
  /** Disabled state */
  disabled?: boolean;
}

/**
 * Input component for React Native
 *
 * @example
 * ```tsx
 * <Input
 *   placeholder="Enter your email"
 *   value={email}
 *   onChange={e => setEmail(e.target.value)}
 *   keyboardType="email-address"
 * />
 * ```
 */
export const Input = React.forwardRef<TextInput, InputProps>(
  (
    {
      className,
      error,
      disabled,
      editable,
      onChange,
      onKeyDown,
      onSelect,
      onFocus,
      onBlur,
      name,
      id,
      onChangeText,
      onKeyPress,
      onSubmitEditing,
      onSelectionChange,
      ...props
    },
    ref
  ) => {
    const [isFocused, setIsFocused] = React.useState(false);

    const events = useWebTextInput(
      { onChange, onKeyDown, onSelect, onFocus, onBlur, name, id },
      { onChangeText, onKeyPress, onSubmitEditing, onSelectionChange },
      {
        value: props.value,
        defaultValue: props.defaultValue,
        multiline: props.multiline,
      }
    );

    const handleFocus: NonNullable<TextInputProps['onFocus']> = e => {
      setIsFocused(true);
      events.onFocus?.(e);
    };

    const handleBlur: NonNullable<TextInputProps['onBlur']> = e => {
      setIsFocused(false);
      events.onBlur?.(e);
    };

    const isEditable = editable !== false && !disabled;

    return (
      <TextInput
        ref={ref}
        /*
          Before `{...props}`, so it stays a default a caller can turn back on.
          See `lib/text-input.ts` for why the package turns Android's
          fullscreen extract mode off.
        */
        {...textInputDefaults}
        className={cn(
          stripWebOnlyClasses(v.input.default()),
          isFocused && inputFocusClass,
          error && inputErrorClass,
          disabled && inputDisabledClass,
          className
        )}
        editable={isEditable}
        {...events}
        onFocus={handleFocus}
        onBlur={handleBlur}
        accessibilityState={{
          disabled: !isEditable,
        }}
        {...props}
      />
    );
  }
);

Input.displayName = 'Input';
