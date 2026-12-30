/**
 * Keyboard shortcuts: `useKeyboardShortcut`, `KeyboardShortcutRoot`,
 * `matchesShortcut`.
 *
 * The same names, with the same signatures, as the web
 * `@sudobility/components` (`src/lib/keyboard-shortcut.tsx`), so code shared
 * through `@sudobility/ui/components` registers a shortcut without a platform
 * file. The combo syntax and the matching rules are in
 * `keyboard-shortcut.shared.ts`.
 *
 * React Native has no document to listen on, so the two halves are:
 * - `useKeyboardShortcut(combo, handler, options)` puts the shortcut in a
 *   module-level registry while mounted and `enabled`.
 * - `KeyboardShortcutRoot` is a `View` (`flex: 1`) that an app wraps around
 *   its root (or a screen). It captures hardware key events and hands each
 *   to the registry. **Without a root no shortcut fires.**
 *
 * What works where:
 * - **macOS (react-native-macos) and Windows (react-native-windows)**: the
 *   root takes `onKeyDown`, which both platforms dispatch to the focused view
 *   and bubble through its ancestors in JS. So a key reaches the root when
 *   focus is anywhere inside it; the root is itself `focusable` (without a
 *   focus ring) and takes focus when it mounts, unless a text field has it,
 *   so that keys arrive before anything inside is focused. Each registered
 *   combo with `preventDefault` (the default) is declared in the root's
 *   `keyDownEvents`, which is how those platforms cancel native handling
 *   (on macOS an unhandled key otherwise beeps): `{ key, …modifiers }` on
 *   macOS, `{ code, …modifiers, handledEventPhase }` on Windows. On Windows a
 *   bare character combo (`'k'`, `'/'`) that is not `allowInInputs` is left
 *   undeclared, so it cannot swallow typing in a text field.
 * - While a `TextInput` has focus (`TextInput.State.currentlyFocusedInput()`)
 *   only shortcuts with `allowInInputs` fire, as on web.
 * - On macOS a Cmd combo the app's menu bar claims (Cmd+Q, Cmd+W, Cmd+C…)
 *   goes to the menu and never arrives.
 * - **iOS and Android**: nothing. Plain React Native has no hardware-key
 *   event there (only `TextInput.onKeyPress`, for the field being typed in),
 *   so the root is a plain `View` and the hook never fires.
 *
 * `event.preventDefault()` in a handler stops the event's JS propagation; it
 * cannot cancel native handling after the fact (that is the declared list).
 *
 * Not verified on a device: this was written against the sources of
 * react-native-macos 0.83.0 (`RCTViewComponentView.mm` `handleKeyboardEvent`,
 * `View.js`) and react-native-windows 0.83.2
 * (`CompositionViewComponentView.cpp` `OnKeyDown`), and is tested here with
 * synthetic events only.
 */
import {
  useEffect,
  useMemo,
  useRef,
  useSyncExternalStore,
  type ReactNode,
} from 'react';
import { Platform, TextInput, View } from 'react-native';
import {
  matchesParsedShortcut,
  parseShortcut,
  shiftedShortcutKey,
  shortcutKeyCode,
  shortcutKeyName,
  unshiftedShortcutKey,
  type KeyEventLike,
  type KeyboardShortcutEvent,
  type KeyboardShortcutOptions,
  type MatchShortcutOptions,
  type ParsedShortcut,
} from './keyboard-shortcut.shared';

export type {
  KeyEventLike,
  KeyboardShortcutEvent,
  KeyboardShortcutOptions,
  MatchShortcutOptions,
} from './keyboard-shortcut.shared';

export interface KeyboardShortcutRootProps {
  children?: ReactNode;
}

/** Whether `mod` means Cmd here: an Apple platform. */
const isMac = (): boolean => Platform.OS === 'macos' || Platform.OS === 'ios';

/** Whether this platform delivers hardware key events to views. */
const isDesktop = (): boolean =>
  Platform.OS === 'macos' || Platform.OS === 'windows';

/**
 * Whether a key event is the combo (`'mod+k'`, `'shift+/'`, `'Escape'`).
 * False for a malformed combo.
 */
export function matchesShortcut(
  combo: string,
  event: KeyEventLike,
  options: MatchShortcutOptions = {}
): boolean {
  const parsed = parseShortcut(combo);
  if (!parsed) return false;
  return matchesParsedShortcut(parsed, event, options.mac ?? isMac());
}

interface Registration {
  combo: string;
  parsed: ParsedShortcut;
  allowInInputs: boolean;
  preventDefault: boolean;
  handler: { current: (event: KeyboardShortcutEvent) => void };
}

const registry = new Set<Registration>();
const listeners = new Set<() => void>();
let version = 0;

const changed = () => {
  version += 1;
  listeners.forEach(listener => listener());
};
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};
const getVersion = () => version;

const textInputFocused = (): boolean => {
  try {
    return TextInput.State.currentlyFocusedInput() != null;
  } catch {
    return false;
  }
};

/**
 * Hands a key event to every registered shortcut it matches. Returns whether
 * any handler ran. `KeyboardShortcutRoot` calls this; an app with another
 * source of key events (a native menu, a key-command module) may too.
 */
export function dispatchKeyboardShortcut(
  event: KeyEventLike,
  stopPropagation?: () => void
): boolean {
  if (registry.size === 0) return false;
  const inInput = textInputFocused();
  const mac = isMac();
  let handled = false;
  // A copy: a handler may unmount the component that registered another.
  for (const registration of [...registry]) {
    if (!registry.has(registration)) continue;
    if (inInput && !registration.allowInInputs) continue;
    if (!matchesParsedShortcut(registration.parsed, event, mac)) continue;
    handled = true;
    registration.handler.current({
      key: event.key ?? '',
      code: event.code ?? '',
      metaKey: Boolean(event.metaKey),
      ctrlKey: Boolean(event.ctrlKey),
      altKey: Boolean(event.altKey),
      shiftKey: Boolean(event.shiftKey),
      combo: registration.combo,
      preventDefault: () => stopPropagation?.(),
    });
  }
  return handled;
}

/**
 * Calls `handler` when the combo is pressed on a hardware keyboard, inside a
 * `KeyboardShortcutRoot`, on macOS and Windows (see the file header). Does
 * nothing on iOS and Android.
 */
export function useKeyboardShortcut(
  combo: string,
  handler: (event: KeyboardShortcutEvent) => void,
  options: KeyboardShortcutOptions = {}
): void {
  const {
    enabled = true,
    allowInInputs = false,
    preventDefault = true,
  } = options;
  const handlerRef = useRef(handler);
  useEffect(() => {
    handlerRef.current = handler;
  });

  useEffect(() => {
    if (!enabled) return;
    const parsed = parseShortcut(combo);
    if (!parsed) return;
    const registration: Registration = {
      combo,
      parsed,
      allowInInputs,
      preventDefault,
      handler: handlerRef,
    };
    registry.add(registration);
    changed();
    return () => {
      registry.delete(registration);
      changed();
    };
  }, [combo, enabled, allowInInputs, preventDefault]);
}

type HandledKey = {
  key?: string;
  code?: string;
  metaKey: boolean;
  ctrlKey: boolean;
  altKey: boolean;
  shiftKey: boolean;
  handledEventPhase?: number;
};

/** react-native-windows `EventPhase.Bubbling`. */
const BUBBLING = 3;

/**
 * The `keyDownEvents` entries that declare the registered combos handled, in
 * the shape of the platform (`'macos'` matches on `key`, `'windows'` on
 * `code`). Exported for the tests.
 */
export function handledKeyEvents(os: string): HandledKey[] {
  const mac = os === 'macos';
  const seen = new Set<string>();
  const out: HandledKey[] = [];
  const add = (entry: HandledKey) => {
    const id = JSON.stringify(entry);
    if (seen.has(id)) return;
    seen.add(id);
    out.push(entry);
  };
  for (const { parsed, preventDefault, allowInInputs } of registry) {
    if (!preventDefault) continue;
    const { key } = parsed;
    const modifiers = {
      metaKey: parsed.meta || (parsed.mod && mac),
      ctrlKey: parsed.ctrl || (parsed.mod && !mac),
      altKey: parsed.alt,
    };
    const isLetter = /^[a-z]$/.test(key);
    const isSymbol = key.length === 1 && !isLetter && key !== ' ';
    // A symbol combo that names no Shift matches with or without it.
    const shifts = parsed.shift || !isSymbol ? [parsed.shift] : [false, true];

    if (mac) {
      // `key` is the character with Shift applied (`charactersIgnoringModifiers`).
      for (const shiftKey of shifts) {
        add({ key: shortcutKeyName(key), ...modifiers, shiftKey });
        const shifted = shiftKey ? shiftedShortcutKey(key) : undefined;
        if (shifted) add({ key: shifted, ...modifiers, shiftKey });
      }
      continue;
    }

    const bare = !modifiers.metaKey && !modifiers.ctrlKey && !modifiers.altKey;
    if (bare && key.length === 1 && !allowInInputs) continue;
    const plain = unshiftedShortcutKey(key);
    const code = shortcutKeyCode(key);
    for (const shiftKey of shifts) {
      if (code) {
        add({ code, ...modifiers, shiftKey, handledEventPhase: BUBBLING });
      }
    }
    // `'?'`: Shift + the `/` key.
    const plainCode = plain ? shortcutKeyCode(plain) : undefined;
    if (plainCode) {
      add({
        code: plainCode,
        ...modifiers,
        shiftKey: true,
        handledEventPhase: BUBBLING,
      });
    }
  }
  return out;
}

type KeyDownEvent = {
  nativeEvent?: KeyEventLike;
  stopPropagation?: () => void;
};

// A root nested in another sees the same event as it bubbles: dispatch once.
const dispatched = new WeakSet<object>();

/**
 * Wraps the part of the app whose shortcuts should work: a `View` filling
 * its parent that, on macOS and Windows, captures hardware key events for
 * `useKeyboardShortcut`. A plain `View` on iOS and Android.
 */
export function KeyboardShortcutRoot({
  children,
}: KeyboardShortcutRootProps): ReactNode {
  const desktop = isDesktop();
  const ref = useRef<View>(null);
  const registryVersion = useSyncExternalStore(
    subscribe,
    getVersion,
    getVersion
  );

  // Props react-native-macos and react-native-windows add to View; React
  // Native's own types do not know them.
  const keyProps = useMemo(() => {
    if (!desktop) return {};
    void registryVersion;
    return {
      focusable: true,
      enableFocusRing: false,
      keyDownEvents: handledKeyEvents(Platform.OS),
      onKeyDown: (event: KeyDownEvent) => {
        const native = event?.nativeEvent;
        if (!native || dispatched.has(native)) return;
        dispatched.add(native);
        dispatchKeyboardShortcut(native, () => event.stopPropagation?.());
      },
    };
  }, [desktop, registryVersion]);

  useEffect(() => {
    if (!desktop || textInputFocused()) return;
    // Keys go to the focused view: with nothing focused there is no event.
    try {
      (ref.current as { focus?: () => void } | null)?.focus?.();
    } catch {
      // A platform without programmatic focus: the first click focuses.
    }
  }, [desktop]);

  return (
    <View ref={ref} style={{ flex: 1 }} {...keyProps}>
      {children}
    </View>
  );
}
KeyboardShortcutRoot.displayName = 'KeyboardShortcutRoot';
