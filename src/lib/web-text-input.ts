/**
 * The web handlers of a text field, on a React Native `TextInput`.
 *
 * `Input`, `SearchInput` and `TextArea` all take the web's text field
 * handlers (plan `ui.md`, decisions 4 and 13) and spread what this returns
 * into their `TextInput`, so the three map them the same way:
 *
 * | Web handler | Fires on RN when | Event |
 * | --- | --- | --- |
 * | `onChange` | the text changes (`onChangeText`) | `target.value` |
 * | `onKeyDown` | a key is pressed (`onKeyPress`); Enter on a single-line field comes from `onSubmitEditing` | `key`, `target.value` |
 * | `onSelect` | the selection changes (`onSelectionChange`) | `target.selectionStart/End`, `target.value` |
 * | `onFocus`, `onBlur` | focus is gained / lost | `target.value` |
 *
 * Enter on a single-line field: iOS reports no key press for it, only a
 * submit, and Android reports both. So on a single-line field the Enter of
 * `onKeyDown` is the submit's, and the key press's is dropped; shared code
 * handles Enter one way on every platform, `if (e.key === 'Enter')`.
 *
 * The React Native handlers keep working beside them (deprecated where a web
 * name replaces them) and run after the web one, with what RN gives them.
 */
import { useRef } from 'react';
import type {
  BlurEvent,
  FocusEvent,
  NativeSyntheticEvent,
  TextInputKeyPressEventData,
  TextInputProps,
  TextInputSelectionChangeEventData,
  TextInputSubmitEditingEventData,
} from 'react-native';

import {
  toChangeEvent,
  toKeyboardEvent,
  toTextEvent,
  type WebChangeEvent,
  type WebEventHandler,
  type WebEventTarget,
  type WebKeyboardEvent,
  type WebTextEvent,
} from './web-events';

/** The web handlers a text field component accepts. */
export interface WebTextInputHandlers {
  /** The text changed: read it from `e.target.value`. */
  onChange?: WebEventHandler<WebChangeEvent<string>>;
  /** A key was pressed: `e.key` is the web's key name (`'Enter'`, …). */
  onKeyDown?: WebEventHandler<WebKeyboardEvent>;
  /** The selection changed: `e.target.selectionStart` / `selectionEnd`. */
  onSelect?: WebEventHandler<WebTextEvent>;
  /** The field gained focus. */
  onFocus?: WebEventHandler<WebTextEvent>;
  /** The field lost focus: `e.target.value` is its final text. */
  onBlur?: WebEventHandler<WebTextEvent>;
  /** The field's name, reported as `e.target.name`. */
  name?: string;
  /** The field's id, reported as `e.target.id` (also its `nativeID`). */
  id?: string;
}

/** The RN handlers kept beside them (deprecated where replaced). */
export interface RnTextInputHandlers {
  /** @deprecated Use `onChange` and read `e.target.value`. */
  onChangeText?: TextInputProps['onChangeText'];
  /** @deprecated Use `onKeyDown`. */
  onKeyPress?: TextInputProps['onKeyPress'];
  /** @deprecated Use `onKeyDown` and check `e.key === 'Enter'`. */
  onSubmitEditing?: TextInputProps['onSubmitEditing'];
  /** @deprecated Use `onSelect`. */
  onSelectionChange?: TextInputProps['onSelectionChange'];
}

/** The props of `TextInput` the web handlers replace. */
export type ReplacedTextInputProps =
  'onChange' | 'onFocus' | 'onBlur' | keyof RnTextInputHandlers;

/** What the hook hands to a `TextInput`. */
export type WebTextInputProps = Pick<
  TextInputProps,
  | 'onChangeText'
  | 'onKeyPress'
  | 'onSubmitEditing'
  | 'onSelectionChange'
  | 'onFocus'
  | 'onBlur'
  | 'nativeID'
>;

/**
 * The `TextInput` props for the web handlers and the RN ones beside them.
 * `value` / `defaultValue` seed the text the events report before the first
 * change; `multiline` decides where Enter comes from.
 */
export function useWebTextInput(
  web: WebTextInputHandlers,
  rn: RnTextInputHandlers,
  field: { value?: string; defaultValue?: string; multiline?: boolean }
): WebTextInputProps {
  const text = useRef(field.value ?? field.defaultValue ?? '');
  // A controlled field reports what its owner says it holds.
  if (field.value !== undefined) text.current = field.value;
  const selection = useRef<{ start: number; end: number } | undefined>(
    undefined
  );
  const target: WebEventTarget = { id: web.id, name: web.name };

  const enter = (timeStamp: number) =>
    toKeyboardEvent(
      {
        nativeEvent: { key: 'Enter' },
        timeStamp,
      } as NativeSyntheticEvent<TextInputKeyPressEventData>,
      text.current,
      target
    );

  return {
    nativeID: web.id,
    // Tracked whenever a web handler reports the text, not only for
    // onChange: an uncontrolled field's onBlur needs it too.
    onChangeText:
      web.onChange ||
      rn.onChangeText ||
      web.onKeyDown ||
      web.onSelect ||
      web.onFocus ||
      web.onBlur
        ? (value: string) => {
            text.current = value;
            web.onChange?.(toChangeEvent(value, { target, checked: false }));
            rn.onChangeText?.(value);
          }
        : undefined,
    onKeyPress:
      web.onKeyDown || rn.onKeyPress
        ? (e: NativeSyntheticEvent<TextInputKeyPressEventData>) => {
            const isEnter = e.nativeEvent.key === 'Enter';
            if (web.onKeyDown && !(isEnter && !field.multiline)) {
              web.onKeyDown(toKeyboardEvent(e, text.current, target));
            }
            rn.onKeyPress?.(e);
          }
        : undefined,
    onSubmitEditing:
      (web.onKeyDown && !field.multiline) || rn.onSubmitEditing
        ? (e: NativeSyntheticEvent<TextInputSubmitEditingEventData>) => {
            if (web.onKeyDown && !field.multiline) {
              if (typeof e?.nativeEvent?.text === 'string') {
                text.current = e.nativeEvent.text;
              }
              web.onKeyDown(enter(e?.timeStamp ?? Date.now()));
            }
            rn.onSubmitEditing?.(e);
          }
        : undefined,
    onSelectionChange:
      web.onSelect || rn.onSelectionChange
        ? (e: NativeSyntheticEvent<TextInputSelectionChangeEventData>) => {
            selection.current = e.nativeEvent.selection;
            web.onSelect?.(
              toTextEvent('select', text.current, {
                selection: selection.current,
                target,
                nativeEvent: e.nativeEvent,
              })
            );
            rn.onSelectionChange?.(e);
          }
        : undefined,
    onFocus: web.onFocus
      ? (e: FocusEvent) =>
          void web.onFocus?.(
            toTextEvent('focus', text.current, {
              selection: selection.current,
              target,
              nativeEvent: e?.nativeEvent,
            })
          )
      : undefined,
    onBlur: web.onBlur
      ? (e: BlurEvent) =>
          void web.onBlur?.(
            toTextEvent('blur', text.current, {
              selection: selection.current,
              target,
              nativeEvent: e?.nativeEvent,
            })
          )
      : undefined,
  };
}
