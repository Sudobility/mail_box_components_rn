/**
 * Keyboard shortcut combos: parsing and matching. Pure, and the same file in
 * `@sudobility/components` and `@sudobility/components-rn` (keep the two
 * copies identical); the listening half is `keyboard-shortcut.tsx`.
 *
 * A combo is modifiers and one key joined by `+`: `'mod+k'`, `'shift+/'`,
 * `'Escape'`, `'ctrl+alt+Delete'`, `'?'`. Case does not matter.
 *
 * - Modifiers: `mod` (Cmd on macOS/iOS, Ctrl elsewhere), `meta`/`cmd`/
 *   `command`/`win`, `ctrl`/`control`, `alt`/`option`/`opt`, `shift`.
 * - Key: a character (`k`, `/`, `1`), or a key name as `KeyboardEvent.key`
 *   spells it (`Escape`, `Enter`, `Tab`, `ArrowUp`, `Backspace`, `Delete`,
 *   `Home`, `End`, `PageUp`, `PageDown`, `F1`…), with the aliases `esc`,
 *   `return`, `space`, `del`, `up`/`down`/`left`/`right`, `plus`.
 *
 * Matching:
 * - Cmd, Ctrl and Alt must be exactly as the combo says.
 * - Shift must be as the combo says, except for a combo whose key is a symbol
 *   and that names no `shift` (`'?'`, `'mod+/'`): which symbols need Shift
 *   depends on the keyboard layout, so Shift is then not compared.
 * - The key is compared with the event's `key`, case-insensitively. With
 *   Shift held, the event carries the shifted character, so `'shift+/'` also
 *   matches `key: '?'` (US layout pairs).
 * - The physical `code` (`KeyK`, `Slash`) is used only when `key` is
 *   unusable: missing, `Unidentified`, `Dead`, or not ASCII (Option+K on a
 *   Mac is `˚`; react-native-windows reports punctuation as `Unidentified`).
 *   Using it always would fire `mod+q` for Cmd+A on an AZERTY keyboard.
 */

/** The fields of a key event the matcher reads (a DOM or RN desktop event). */
export interface KeyEventLike {
  key?: string | null;
  code?: string | null;
  metaKey?: boolean | null;
  ctrlKey?: boolean | null;
  altKey?: boolean | null;
  shiftKey?: boolean | null;
}

/** What a shortcut handler receives, on every platform. */
export interface KeyboardShortcutEvent {
  /** The key, as `KeyboardEvent.key` (`'k'`, `'?'`, `'Escape'`). */
  key: string;
  /** The physical key (`'KeyK'`); empty on react-native-macos. */
  code: string;
  metaKey: boolean;
  ctrlKey: boolean;
  altKey: boolean;
  shiftKey: boolean;
  /** The combo that matched, as it was registered. */
  combo: string;
  /**
   * Web: cancels the browser's own handling. React Native: stops the event
   * going further in JS; the native handling of a registered combo is already
   * cancelled by `KeyboardShortcutRoot` (see `preventDefault` in the options).
   */
  preventDefault(): void;
}

export interface KeyboardShortcutOptions {
  /** Listen at all. Default true. */
  enabled?: boolean;
  /** Also fire while a text field has focus. Default false. */
  allowInInputs?: boolean;
  /**
   * Cancel the platform's own handling of the combo. Default true. Web: calls
   * `event.preventDefault()` before the handler. React Native desktop: the
   * combo is declared as handled on `KeyboardShortcutRoot` (`keyDownEvents`).
   */
  preventDefault?: boolean;
}

export interface MatchShortcutOptions {
  /** Whether `mod` means Cmd (true) or Ctrl (false). Default: this platform. */
  mac?: boolean;
}

/** A parsed combo. `mod` is not yet resolved to Cmd or Ctrl. */
export interface ParsedShortcut {
  /** Lower-cased key: a character, or a key name (`'escape'`, `'arrowup'`). */
  key: string;
  mod: boolean;
  meta: boolean;
  ctrl: boolean;
  alt: boolean;
  shift: boolean;
}

const MODIFIERS: Record<string, 'mod' | 'meta' | 'ctrl' | 'alt' | 'shift'> = {
  mod: 'mod',
  meta: 'meta',
  cmd: 'meta',
  command: 'meta',
  win: 'meta',
  ctrl: 'ctrl',
  control: 'ctrl',
  alt: 'alt',
  option: 'alt',
  opt: 'alt',
  shift: 'shift',
};

const KEY_ALIASES: Record<string, string> = {
  esc: 'escape',
  return: 'enter',
  space: ' ',
  spacebar: ' ',
  del: 'delete',
  up: 'arrowup',
  down: 'arrowdown',
  left: 'arrowleft',
  right: 'arrowright',
  plus: '+',
};

/** US-layout pairs: the character a key gives, and with Shift. */
const SHIFTED: Record<string, string> = {
  '`': '~',
  '1': '!',
  '2': '@',
  '3': '#',
  '4': '$',
  '5': '%',
  '6': '^',
  '7': '&',
  '8': '*',
  '9': '(',
  '0': ')',
  '-': '_',
  '=': '+',
  '[': '{',
  ']': '}',
  '\\': '|',
  ';': ':',
  "'": '"',
  ',': '<',
  '.': '>',
  '/': '?',
};

const UNSHIFTED: Record<string, string> = Object.fromEntries(
  Object.entries(SHIFTED).map(([plain, shifted]) => [shifted, plain])
);

/** `KeyboardEvent.code` of the key that gives a character (US layout). */
const PUNCTUATION_CODES: Record<string, string> = {
  '`': 'Backquote',
  '-': 'Minus',
  '=': 'Equal',
  '[': 'BracketLeft',
  ']': 'BracketRight',
  '\\': 'Backslash',
  ';': 'Semicolon',
  "'": 'Quote',
  ',': 'Comma',
  '.': 'Period',
  '/': 'Slash',
  ' ': 'Space',
};

/** Canonical spelling of the key names, by lower-cased name. */
const KEY_NAMES: Record<string, string> = Object.fromEntries(
  [
    'Escape',
    'Enter',
    'Tab',
    'Backspace',
    'Delete',
    'Insert',
    'Home',
    'End',
    'PageUp',
    'PageDown',
    'ArrowUp',
    'ArrowDown',
    'ArrowLeft',
    'ArrowRight',
    ...Array.from({ length: 12 }, (_, i) => `F${i + 1}`),
  ].map(name => [name.toLowerCase(), name])
);

/**
 * The physical key for a parsed key, as `KeyboardEvent.code`, or undefined
 * when it has no fixed one (a shifted symbol, an unknown name).
 */
export function shortcutKeyCode(key: string): string | undefined {
  if (/^[a-z]$/.test(key)) return `Key${key.toUpperCase()}`;
  if (/^[0-9]$/.test(key)) return `Digit${key}`;
  return PUNCTUATION_CODES[key] ?? KEY_NAMES[key];
}

/**
 * The key as `KeyboardEvent.key` spells it (`'k'`, `'Escape'`), for a parsed
 * key.
 */
export function shortcutKeyName(key: string): string {
  return KEY_NAMES[key] ?? key;
}

/** The character Shift turns a parsed key into (US layout), if it has one. */
export function shiftedShortcutKey(key: string): string | undefined {
  if (/^[a-z]$/.test(key)) return key.toUpperCase();
  return SHIFTED[key];
}

/** The key that, with Shift, gives a parsed symbol key (US layout). */
export function unshiftedShortcutKey(key: string): string | undefined {
  return UNSHIFTED[key];
}

/** Parses a combo. Returns null for an empty or malformed one. */
export function parseShortcut(combo: string): ParsedShortcut | null {
  if (typeof combo !== 'string') return null;
  const text = combo.trim();
  if (!text) return null;
  // A trailing `+` is the plus key itself: `'+'`, `'mod++'`.
  const parts =
    text === '+'
      ? ['+']
      : text.endsWith('++')
        ? [...text.slice(0, -2).split('+'), '+']
        : text.split('+');
  const parsed: ParsedShortcut = {
    key: '',
    mod: false,
    meta: false,
    ctrl: false,
    alt: false,
    shift: false,
  };
  for (let i = 0; i < parts.length; i++) {
    const raw = parts[i];
    const token = raw.length === 1 ? raw : raw.trim();
    if (!token) return null;
    const lower = token.toLowerCase();
    if (i < parts.length - 1) {
      const modifier = MODIFIERS[lower];
      if (!modifier) return null;
      parsed[modifier] = true;
    } else {
      parsed.key = KEY_ALIASES[lower] ?? lower;
    }
  }
  return parsed.key ? parsed : null;
}

const usable = (key: string): boolean =>
  key !== '' &&
  key !== 'Unidentified' &&
  key !== 'Dead' &&
  !(key.length === 1 && key.charCodeAt(0) > 126);

/**
 * Whether a key event is the combo. `mac` (default false here; the
 * platform's `matchesShortcut` fills it in) decides what `mod` means.
 */
export function matchesParsedShortcut(
  parsed: ParsedShortcut,
  event: KeyEventLike,
  mac: boolean
): boolean {
  const meta = parsed.meta || (parsed.mod && mac);
  const ctrl = parsed.ctrl || (parsed.mod && !mac);
  if (Boolean(event.metaKey) !== meta) return false;
  if (Boolean(event.ctrlKey) !== ctrl) return false;
  if (Boolean(event.altKey) !== parsed.alt) return false;

  const shift = Boolean(event.shiftKey);
  const isLetter = /^[a-z]$/.test(parsed.key);
  const isSymbol = parsed.key.length === 1 && !isLetter && parsed.key !== ' ';
  // A symbol without `shift` in the combo: the layout decides, not us.
  const compareShift = parsed.shift || !isSymbol;
  if (compareShift && shift !== parsed.shift) return false;

  const key = event.key ?? '';
  if (usable(key)) {
    if (key.toLowerCase() === parsed.key) return true;
    // `'shift+/'` arrives as `?`, `'shift+1'` as `!`.
    return shift && parsed.shift && SHIFTED[parsed.key] === key;
  }

  const code = event.code ?? '';
  if (!code) return false;
  if (shortcutKeyCode(parsed.key) === code) return true;
  // `'?'` when only the physical key is known: Shift + the `/` key.
  const plain = UNSHIFTED[parsed.key];
  return plain !== undefined && shift && shortcutKeyCode(plain) === code;
}
