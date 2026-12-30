import * as React from 'react';
import { View, TextInput, Text, TextInputProps } from 'react-native';
import {
  toKeyboardEvent,
  type WebEventHandler,
  type WebKeyboardEvent,
} from '../../lib/web-events';
import type { DataAttributes, InputHandle } from '../../lib/element-props';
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
    Omit<
      TextInputProps,
      | 'onChange'
      | 'autoCapitalize'
      | 'autoCorrect'
      | 'onKeyDown'
      | 'rows'
      | 'enterKeyHint'
    >,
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
  /** The web's name for `numberOfLines` (wins when both are given). */
  rows?: number;
  /** The web's form field name; accepted and ignored. */
  name?: string;
  /** Reported to assistive technology; nothing is validated. */
  required?: boolean;
  /** Key presses in the field, as a web event (`e.key`: `'Enter'`, …). */
  onKeyDown?: WebEventHandler<WebKeyboardEvent>;
  /** The web's `data-*` attributes; ignored. */
  data?: DataAttributes;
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
  /** The web's tooltip; accepted and ignored. */
  title?: string;
  /** The action key of a soft keyboard. */
  enterKeyHint?:
    'enter' | 'done' | 'go' | 'next' | 'previous' | 'search' | 'send';
  /**
   * A handle on the field: `focus()`, `blur()`, `select()` (all its text).
   * Any React ref.
   */
  handle?: React.Ref<InputHandle>;
  /** Selects the text whenever the field takes focus (`selectTextOnFocus`). */
  selectOnFocus?: boolean;
  /**
   * The bare field: the `TextInput` alone (no wrapper, no character count)
   * with no look of its own, `className` on the field as its whole look.
   * `size` and `showCount` are then ignored.
   */
  unstyled?: boolean;
  /**
   * The web: a click in the field does not reach a pressable around it. A
   * touch in a React Native field never does: accepted for parity.
   */
  stopPressPropagation?: boolean;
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
  rows,
  name: _name,
  required,
  onKeyDown,
  onKeyPress,
  data: _data,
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
  title: _title,
  enterKeyHint,
  handle,
  selectOnFocus,
  unstyled = false,
  stopPressPropagation: _stopPressPropagation,
  ...textInputProps
}) => {
  const inputRef = React.useRef<TextInput>(null);
  const currentText = React.useRef(value);
  currentText.current = value;
  React.useImperativeHandle(
    handle,
    () => ({
      focus: () => inputRef.current?.focus(),
      blur: () => inputRef.current?.blur(),
      select: () => {
        const field = inputRef.current;
        if (!field) return;
        field.focus();
        const end = currentText.current.length;
        const selectable = field as unknown as {
          setSelection?: (start: number, end: number) => void;
        };
        if (selectable.setSelection) selectable.setSelection(0, end);
        else field.setNativeProps?.({ selection: { start: 0, end } });
      },
    }),
    []
  );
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

  const fieldClassName = unstyled
    ? cn(className, inputClassName)
    : cn(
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
      );
  const field = (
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
      numberOfLines={rows ?? numberOfLines}
      onKeyPress={
        onKeyDown || onKeyPress
          ? event => {
              onKeyDown?.(toKeyboardEvent(event, value));
              onKeyPress?.(event);
            }
          : undefined
      }
      {...(required ? { 'aria-required': true } : {})}
      editable={!disabled && !readOnly}
      maxLength={maxLength}
      {...(enterKeyHint !== undefined ? { enterKeyHint } : {})}
      {...(selectOnFocus ? { selectTextOnFocus: true } : {})}
      multiline
      textAlignVertical='top'
      className={fieldClassName}
      accessibilityRole='text'
      accessibilityState={{ disabled }}
      {...textInputProps}
    />
  );
  if (unstyled) return field;

  return (
    <View className={cn('w-full', className)}>
      {field}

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
