import * as React from 'react';
import {
  TextInput,
  type GestureResponderEvent,
  type TextInputProps,
} from 'react-native';
import {
  toPointerEvent,
  type WebEventHandler,
  type WebPointerEvent,
} from '../../lib/web-events';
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
import type { DataAttributes, InputHandle } from '../../lib/element-props';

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
  /**
   * The web's bounds of a number or date input. A React Native field has
   * no such validation: accepted and ignored.
   */
  min?: number | string;
  max?: number | string;
  /** Shows the value without letting it be edited (not dimmed). */
  readOnly?: boolean;
  /** Reported to assistive technology; nothing is validated. */
  required?: boolean;
  /** The web's `data-*` attributes; ignored. */
  data?: DataAttributes;
  /** The web's step of a number input; accepted and ignored. */
  step?: number | string;
  /** Marks the value as invalid for assistive technology (and as `error`). */
  'aria-invalid'?: boolean;
  /** The web's tooltip; accepted and ignored. */
  title?: string;
  /**
   * A handle on the field: `focus()`, `blur()`, `select()` (all its text).
   * Any React ref. (`ref` stays the `TextInput`.)
   */
  handle?: React.Ref<InputHandle>;
  /** Selects the text whenever the field takes focus (`selectTextOnFocus`). */
  selectOnFocus?: boolean;
  /**
   * No look of its own (no surface, padding or state colours): `className`
   * is the whole look, for a field drawn inline in a row.
   */
  unstyled?: boolean;
  /**
   * The web: a click in the field does not reach a pressable around it. A
   * touch in a React Native field never does: accepted for parity.
   */
  stopPressPropagation?: boolean;
  /** The web's double click in the field; never called here. */
  onDoubleClick?: () => void;
  /** A press in the field, with a web-style event. */
  onClick?: WebEventHandler<WebPointerEvent>;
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
      min: _min,
      max: _max,
      readOnly,
      required,
      data: _data,
      step: _step,
      'aria-invalid': ariaInvalid,
      title: _title,
      handle,
      selectOnFocus,
      unstyled,
      stopPressPropagation: _stopPressPropagation,
      onDoubleClick: _onDoubleClick,
      onClick,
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
    const currentText = React.useRef<string>('');
    currentText.current =
      typeof props.value === 'string' ? props.value : currentText.current;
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

    const isEditable = editable !== false && !disabled && !readOnly;

    return (
      <TextInput
        ref={inputRef}
        /*
          Before `{...props}`, so it stays a default a caller can turn back on.
          See `lib/text-input.ts` for why the package turns Android's
          fullscreen extract mode off.
        */
        {...textInputDefaults}
        className={
          unstyled
            ? className
            : cn(
                stripWebOnlyClasses(v.input.default()),
                isFocused && inputFocusClass,
                (error || ariaInvalid) && inputErrorClass,
                disabled && inputDisabledClass,
                className
              )
        }
        {...(selectOnFocus ? { selectTextOnFocus: true } : {})}
        {...(onClick
          ? {
              onPress: (event: GestureResponderEvent) => {
                onClick(toPointerEvent('click', event, { id, name }));
              },
            }
          : {})}
        {...(ariaInvalid !== undefined ? { 'aria-invalid': ariaInvalid } : {})}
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
          // A read-only field is not a disabled one: it still reads out.
          disabled: editable === false || !!disabled,
        }}
        {...(required ? { 'aria-required': true } : {})}
        {...props}
      />
    );
  }
);

Input.displayName = 'Input';
