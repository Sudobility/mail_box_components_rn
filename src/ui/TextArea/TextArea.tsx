import * as React from 'react';
import { View, TextInput, Text, TextInputProps } from 'react-native';
import { cn } from '../../lib/utils';
import { textInputDefaults } from '../../lib/text-input';
import {
  labelNativeId,
  mapAutoCapitalize,
  mapAutoCorrect,
  registerField,
  type WebInputAttributes,
} from '../../lib/web-input-attrs';

export interface TextAreaProps
  extends
    Omit<TextInputProps, 'onChange' | 'autoCapitalize' | 'autoCorrect'>,
    Pick<WebInputAttributes, 'autoCapitalize' | 'autoCorrect'> {
  /**
   * The field's id (its `nativeID`). A `Label` with `htmlFor` set to it
   * names the field and focuses it when pressed.
   */
  id?: string;
  /** The field's accessible name. */
  'aria-label'?: string;
  /** Current value */
  value: string;
  /** Called with the new text, as on web. */
  onChange?: (value: string) => void;
  /** @deprecated Use `onChange`. Removed in the next release. */
  onChangeText?: (value: string) => void;
  /** Placeholder text */
  placeholder?: string;
  /** Number of visible lines (used to calculate height) */
  numberOfLines?: number;
  /** Disabled state */
  disabled?: boolean;
  /** Read-only state */
  readOnly?: boolean;
  /** Show character count */
  showCount?: boolean;
  /** Maximum character count */
  maxLength?: number;
  /** Size variant */
  size?: 'sm' | 'md' | 'lg';
  /** Additional className for container */
  className?: string;
  /** Additional className for the input */
  inputClassName?: string;
}

/**
 * TextArea Component
 *
 * Multi-line text input with character counting and consistent styling.
 *
 * @example
 * ```tsx
 * <TextArea
 *   value={message}
 *   onChange={setMessage}
 *   placeholder="Write your message..."
 *   numberOfLines={5}
 * />
 * ```
 *
 * @example
 * ```tsx
 * <TextArea
 *   value={bio}
 *   onChange={setBio}
 *   showCount
 *   maxLength={500}
 *   placeholder="Tell us about yourself..."
 * />
 * ```
 */
export const TextArea: React.FC<TextAreaProps> = ({
  value,
  onChange,
  onChangeText,
  placeholder,
  numberOfLines = 4,
  disabled = false,
  readOnly = false,
  showCount = false,
  maxLength,
  size = 'md',
  className,
  inputClassName,
  id,
  autoCapitalize,
  autoCorrect,
  ...textInputProps
}) => {
  const inputRef = React.useRef<TextInput>(null);
  React.useEffect(() => {
    if (id === undefined) return undefined;
    return registerField(id, { focus: () => inputRef.current?.focus() });
  }, [id]);

  // Size configurations
  const sizeClasses = {
    sm: 'p-2 text-sm',
    md: 'p-3 text-base',
    lg: 'p-4 text-lg',
  };

  const handleChangeText = (newValue: string) => {
    // Enforce maxLength if provided
    if (maxLength && newValue.length > maxLength) {
      return;
    }

    onChange?.(newValue);
    onChangeText?.(newValue);
  };

  const characterCount = value.length;
  const showCountInfo = showCount || maxLength !== undefined;

  return (
    <View className={cn('w-full', className)}>
      <TextInput
        ref={inputRef}
        /* A default, so it sits before `{...textInputProps}` below. */
        {...textInputDefaults}
        id={id}
        {...(id !== undefined && textInputProps['aria-label'] === undefined
          ? { 'aria-labelledby': labelNativeId(id) }
          : {})}
        {...(autoCapitalize !== undefined
          ? { autoCapitalize: mapAutoCapitalize(autoCapitalize) }
          : {})}
        {...(autoCorrect !== undefined
          ? { autoCorrect: mapAutoCorrect(autoCorrect) }
          : {})}
        value={value}
        onChangeText={handleChangeText}
        placeholder={placeholder}
        numberOfLines={numberOfLines}
        editable={!disabled && !readOnly}
        maxLength={maxLength}
        multiline
        textAlignVertical='top'
        className={cn(
          !textInputProps.placeholderTextColor &&
            'placeholder:text-muted-foreground',
          'w-full rounded-lg border',
          'bg-background',
          'text-foreground',
          'border-input',
          sizeClasses[size],
          disabled && 'opacity-50',
          readOnly && 'bg-muted',
          inputClassName
        )}
        accessibilityRole='text'
        accessibilityState={{ disabled }}
        {...textInputProps}
      />

      {/* Character count */}
      {showCountInfo && (
        <View className='flex flex-row justify-end mt-1'>
          <Text
            className={cn(
              'text-xs',
              maxLength && characterCount > maxLength * 0.9
                ? 'text-warning'
                : 'text-muted-foreground',
              maxLength && characterCount >= maxLength && 'text-destructive'
            )}
          >
            {characterCount}
            {maxLength && ` / ${maxLength}`}
          </Text>
        </View>
      )}
    </View>
  );
};
