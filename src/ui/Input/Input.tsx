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
import {
  labelNativeId,
  registerField,
  webInputProps,
  type WebInputAttributes,
} from '../../lib/web-input-attrs';

// CSS pseudo-class selectors (focus:, disabled:) and focus rings don't work in
// RN, so we apply state classes via component state. The shared variant now
// uses a filled muted surface instead of a visible border.
const inputFocusClass = 'bg-background';
const inputErrorClass = 'bg-destructive/10';
const inputDisabledClass = 'opacity-50 bg-muted';

/** RN props replaced by the web attributes of the same name. */
type WebAttributeProps =
  | 'autoCapitalize'
  | 'autoCorrect'
  | 'autoComplete'
  | 'inputMode'
  | 'enterKeyHint';

export interface InputProps
  extends
    Omit<TextInputProps, 'style' | ReplacedTextInputProps | WebAttributeProps>,
    WebInputAttributes,
    WebTextInputHandlers,
    RnTextInputHandlers {
  /**
   * The web's virtual-keyboard hint. React Native takes it natively and
   * prefers it over `keyboardType` (and so over `type`), as the web does.
   */
  inputMode?:
    | 'none'
    | 'text'
    | 'decimal'
    | 'numeric'
    | 'tel'
    | 'search'
    | 'email'
    | 'url';
  /**
   * The web's name for the return key (RN's `returnKeyType`, which still
   * works and wins when both are given).
   */
  enterKeyHint?:
    'enter' | 'done' | 'go' | 'next' | 'previous' | 'search' | 'send';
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
 * Takes the web's input attributes: `type` picks the keyboard and autofill
 * defaults (email, password → secure entry, number, tel, url, search; date
 * types are plain text with the numbers keyboard), and `inputMode`,
 * `enterKeyHint`, `autoCapitalize`, `autoCorrect` and `autoComplete` take
 * the web values — see `lib/web-input-attrs`. RN's own props still win.
 *
 * @example
 * ```tsx
 * <Input
 *   type="email"
 *   placeholder="Enter your email"
 *   value={email}
 *   onChange={e => setEmail(e.target.value)}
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
      type,
      autoCapitalize,
      autoCorrect,
      autoComplete,
      keyboardType,
      secureTextEntry,
      textContentType,
      ...props
    },
    ref
  ) => {
    const [isFocused, setIsFocused] = React.useState(false);
    const inputRef = React.useRef<TextInput>(null);
    React.useImperativeHandle(ref, () => inputRef.current as TextInput);

    // A `Label` with `htmlFor={id}` focuses this field when pressed.
    React.useEffect(() => {
      if (id === undefined) return undefined;
      return registerField(id, { focus: () => inputRef.current?.focus() });
    }, [id]);

    const attributes = webInputProps(
      { type, autoCapitalize, autoCorrect, autoComplete },
      { keyboardType, secureTextEntry, textContentType }
    );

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
        ref={inputRef}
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
        {...attributes}
        /*
          Named by the `Label` whose `htmlFor` is this id (it takes the
          matching `nativeID`), as a web `<label for>` names its field. A
          caller's own label props, spread below, win.
        */
        {...(id !== undefined && props['aria-label'] === undefined
          ? { 'aria-labelledby': labelNativeId(id) }
          : {})}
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
