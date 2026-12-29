/**
 * The web's input attributes (`type`, `autoCapitalize`, `autoCorrect`,
 * `autoComplete`) on a React Native `TextInput`, so shared code can write one
 * field for both platforms (plan `~/projects/sudobility/plans/ui.md`, decision
 * 1: web names).
 *
 * `inputMode` and `enterKeyHint` need no mapping: React Native 0.71+ takes
 * both under the web names with the web's values (and gives `inputMode`
 * precedence over `keyboardType`, as the web gives it over `type`).
 *
 * **`type` is a set of defaults, never an override.** Each type sets the
 * keyboard and the autofill/secure-entry props a native field of that kind
 * has; anything the caller passes itself (`keyboardType`, `secureTextEntry`,
 * `textContentType`, `autoComplete`, `autoCapitalize`, `autoCorrect`) wins.
 *
 * Types with no native picker on a `TextInput` (`date`, `datetime-local`,
 * `time`, `month`, `week`) are plain text fields with the numbers keyboard
 * (`numbers-and-punctuation` is iOS-only; Android shows its default
 * keyboard). The value is whatever the user types: unlike the web, nothing
 * guarantees an ISO date. Use `DateInput` where a real picker is needed.
 * Every other type (`checkbox`, `file`, …) renders a plain text field.
 */
import type {
  HTMLInputAutoCompleteAttribute,
  HTMLInputTypeAttribute,
} from 'react';
import type { TextInputProps } from 'react-native';

/** The web's `autoCapitalize` values. */
export type WebAutoCapitalize =
  'off' | 'none' | 'on' | 'sentences' | 'words' | 'characters';

/** The web attributes a text field takes, and the RN props each replaces. */
export interface WebInputAttributes {
  /**
   * The web input type. On React Native it picks the keyboard and the
   * autofill defaults (see `lib/web-input-attrs`); it never changes what the
   * field renders.
   */
  type?: HTMLInputTypeAttribute;
  /**
   * The web values: `'off'` is RN's `'none'`, `'on'` is `'sentences'`.
   * Written out rather than as `WebAutoCapitalize` so the contract generator
   * reads the same union on both packages.
   */
  autoCapitalize?: 'off' | 'none' | 'on' | 'sentences' | 'words' | 'characters';
  /**
   * The web's `'on'`/`'off'` (any other string is on), or RN's boolean.
   */
  autoCorrect?: string | boolean;
  /**
   * The web autofill token. A section or `shipping`/`billing` prefix is
   * dropped (RN takes one token); `'on'` leaves the platform default.
   */
  autoComplete?: HTMLInputAutoCompleteAttribute;
}

/** RN props the web attributes map onto. */
export type MappedInputProps = Pick<
  TextInputProps,
  | 'keyboardType'
  | 'secureTextEntry'
  | 'textContentType'
  | 'autoComplete'
  | 'autoCapitalize'
  | 'autoCorrect'
  | 'enterKeyHint'
>;

const NO_CORRECTION: MappedInputProps = {
  autoCapitalize: 'none',
  autoCorrect: false,
};

const DATE_LIKE = new Set(['date', 'datetime-local', 'time', 'month', 'week']);

/** The RN defaults for a web input `type`. */
export function propsForInputType(
  type: HTMLInputTypeAttribute | undefined
): MappedInputProps {
  switch (type) {
    case 'email':
      return {
        ...NO_CORRECTION,
        keyboardType: 'email-address',
        textContentType: 'emailAddress',
        autoComplete: 'email',
      };
    case 'password':
      return {
        ...NO_CORRECTION,
        secureTextEntry: true,
        textContentType: 'password',
      };
    case 'number':
      return { keyboardType: 'numeric' };
    case 'tel':
      return {
        keyboardType: 'phone-pad',
        textContentType: 'telephoneNumber',
        autoComplete: 'tel',
      };
    case 'url':
      return {
        ...NO_CORRECTION,
        keyboardType: 'url',
        textContentType: 'URL',
        autoComplete: 'url',
      };
    case 'search':
      return { keyboardType: 'web-search', enterKeyHint: 'search' };
    default:
      return type !== undefined && DATE_LIKE.has(type)
        ? { keyboardType: 'numbers-and-punctuation' }
        : {};
  }
}

/** The web's `autoCapitalize` as RN's. */
export function mapAutoCapitalize(
  value: WebAutoCapitalize | undefined
): TextInputProps['autoCapitalize'] {
  if (value === undefined) return undefined;
  if (value === 'off') return 'none';
  if (value === 'on') return 'sentences';
  return value;
}

/** The web's `autoCorrect` (`'on'`/`'off'`) or RN's boolean, as RN's. */
export function mapAutoCorrect(
  value: string | boolean | undefined
): boolean | undefined {
  if (value === undefined || typeof value === 'boolean') return value;
  const v = value.trim().toLowerCase();
  return !(v === 'off' || v === 'false');
}

/** The web's autofill token as RN's `autoComplete`. */
export function mapAutoComplete(
  value: HTMLInputAutoCompleteAttribute | undefined
): TextInputProps['autoComplete'] {
  if (value === undefined) return undefined;
  const tokens = value.trim().split(/\s+/);
  const token = tokens[tokens.length - 1];
  if (!token || token === 'on') return undefined;
  return token as TextInputProps['autoComplete'];
}

/**
 * The RN props for a field's web attributes: the `type` defaults, then the
 * mapped attributes, then what the caller passed under RN's own names.
 * Undefined values are left out so they never clear a default.
 */
export function webInputProps(
  web: WebInputAttributes,
  rn: Partial<MappedInputProps> = {}
): MappedInputProps {
  const mapped: MappedInputProps = {
    autoCapitalize: mapAutoCapitalize(web.autoCapitalize),
    autoCorrect: mapAutoCorrect(web.autoCorrect),
    autoComplete: mapAutoComplete(web.autoComplete),
  };
  const out: Record<string, unknown> = { ...propsForInputType(web.type) };
  for (const layer of [mapped, rn]) {
    for (const [key, value] of Object.entries(layer)) {
      if (value !== undefined) out[key] = value;
    }
  }
  return out as MappedInputProps;
}

/** The `nativeID` a `Label` with `htmlFor={id}` gives itself. */
export const labelNativeId = (fieldId: string) => `${fieldId}-label`;

/**
 * Fields by `id`, so a `Label`'s `htmlFor` can focus its field when pressed,
 * as a web `<label for>` does.
 */
const fields = new Map<string, { focus: () => void }>();

/** Registers a field under its `id`; returns the unregister function. */
export function registerField(
  id: string,
  field: { focus: () => void }
): () => void {
  fields.set(id, field);
  return () => {
    if (fields.get(id) === field) fields.delete(id);
  };
}

/** Focuses the field registered under `id`; false when there is none. */
export function focusField(id: string): boolean {
  const field = fields.get(id);
  if (!field) return false;
  field.focus();
  return true;
}
