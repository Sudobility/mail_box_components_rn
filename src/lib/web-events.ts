/**
 * Web-style events, built from React Native's (plan `ui.md`, decision 13).
 *
 * Shared code written against `@sudobility/ui/components` handles events with
 * the web's names and reads them the web's way: a press is `onClick(e)`, a
 * text change is `onChange(e)` with `e.target.value`, a key is
 * `onKeyDown(e)` with `e.key`. The components here accept those handlers and
 * call them with an object built by this module, so every component emulates
 * the same fields, and only those.
 *
 * The fields are deliberately few. Each interface below is the whole of what
 * an RN component promises; `@sudobility/ui`'s contract types list the same
 * fields, so shared code that reads anything else is a type error rather
 * than an `undefined` at run time on a phone.
 *
 * The React Native names (`onPress`, `onChangeText`, `onValueChange`, …) keep
 * working for one release as deprecated aliases, and get the native event or
 * value as before. When both are given, the web handler runs first.
 */
import type {
  GestureResponderEvent,
  NativeSyntheticEvent,
  TextInputKeyPressEventData,
} from 'react-native';

/** What every emulated event has. */
export interface WebEventBase<Target> {
  /** The web event's type: `'click'`, `'change'`, `'keydown'`, … */
  readonly type: string;
  readonly target: Target;
  readonly currentTarget: Target;
  /** Milliseconds, as `performance.now()` / the native timestamp gives it. */
  readonly timeStamp: number;
  readonly defaultPrevented: boolean;
  /**
   * Stops what the component would do next with the event: a submit after
   * `onKeyDown('Enter')`, a link's navigation after `onClick`, the close of
   * a menu after an item's `onClick`. Components document what it prevents.
   */
  preventDefault(): void;
  /**
   * Stops the press reaching an enclosing pressable component of this
   * package that would also handle it (a card around a button, a scrim
   * around a dialog).
   */
  stopPropagation(): void;
  isDefaultPrevented(): boolean;
  isPropagationStopped(): boolean;
  /**
   * The React Native event's `nativeEvent` (as on web, where it is the DOM
   * event), so RN code reading `e.nativeEvent.pageX` or `.text` keeps working
   * when its handler moves to the web name. RN only: not in the contract.
   */
  readonly nativeEvent: unknown;
}

/** The element an event targets: what web code reads off `e.target`. */
export interface WebEventTarget {
  /** The component's `id` / `nativeID` / `testID`, when it has one. */
  readonly id?: string;
  /** The component's `name`, when it has one (form fields). */
  readonly name?: string;
}

/** `onClick`, `onPointerDown`, `onPointerUp`. */
export interface WebPointerEvent extends WebEventBase<WebEventTarget> {
  /** Window coordinates, in points (the web's CSS pixels). */
  readonly clientX: number;
  readonly clientY: number;
  /** Same as `client*`: RN has no page scroll offset to add. */
  readonly pageX: number;
  readonly pageY: number;
  /** Always the primary button. */
  readonly button: 0;
  readonly altKey: boolean;
  readonly ctrlKey: boolean;
  readonly metaKey: boolean;
  readonly shiftKey: boolean;
}

/** The target of a change: the field and what it now holds. */
export interface WebChangeTarget<Value> extends WebEventTarget {
  readonly value: Value;
  /** For a checkbox, switch or radio: whether it is now on. */
  readonly checked: boolean;
}

/** `onChange` of a text field, checkbox, switch, slider or select. */
export interface WebChangeEvent<Value = string> extends WebEventBase<
  WebChangeTarget<Value>
> {}

/** The target of a text field event that reports the selection. */
export interface WebTextTarget extends WebChangeTarget<string> {
  readonly selectionStart: number | null;
  readonly selectionEnd: number | null;
}

/** `onSelect`, `onFocus` and `onBlur` of a text field. */
export interface WebTextEvent extends WebEventBase<WebTextTarget> {}

/** `onKeyDown` of a text field. */
export interface WebKeyboardEvent extends WebEventBase<
  WebChangeTarget<string>
> {
  /** The web's `KeyboardEvent.key`: `'a'`, `'Enter'`, `'Backspace'`, … */
  readonly key: string;
  readonly altKey: boolean;
  readonly ctrlKey: boolean;
  readonly metaKey: boolean;
  readonly shiftKey: boolean;
  readonly repeat: false;
}

/** A handler of a web-style event. `unknown` return: async handlers pass. */
export type WebEventHandler<Event> = (event: Event) => unknown;

interface Flags {
  defaultPrevented: boolean;
  propagationStopped: boolean;
}

// React Native has `performance.now()`; the package's lib types do not.
const perf = (globalThis as { performance?: { now(): number } }).performance;
const now = () => (perf ? perf.now() : Date.now());

function base<Target>(
  type: string,
  target: Target,
  nativeEvent: unknown,
  timeStamp: number,
  onStopPropagation?: () => void
): WebEventBase<Target> & { readonly flags: Flags } {
  const flags: Flags = { defaultPrevented: false, propagationStopped: false };
  return {
    type,
    target,
    currentTarget: target,
    timeStamp,
    get defaultPrevented() {
      return flags.defaultPrevented;
    },
    preventDefault() {
      flags.defaultPrevented = true;
    },
    stopPropagation() {
      flags.propagationStopped = true;
      onStopPropagation?.();
    },
    isDefaultPrevented: () => flags.defaultPrevented,
    isPropagationStopped: () => flags.propagationStopped,
    nativeEvent,
    flags,
  };
}

/**
 * A pointer event from a press. `event` is absent for an assistive
 * activation (see `accessibilityTap` in ./a11y), which has no gesture: the
 * coordinates are then 0.
 */
export function toPointerEvent(
  type: 'click' | 'pointerdown' | 'pointerup',
  event: GestureResponderEvent | undefined,
  target: WebEventTarget = {}
): WebPointerEvent {
  const native = event?.nativeEvent as
    | (GestureResponderEvent['nativeEvent'] & {
        altKey?: boolean;
        ctrlKey?: boolean;
        metaKey?: boolean;
        shiftKey?: boolean;
      })
    | undefined;
  const x = native?.pageX ?? 0;
  const y = native?.pageY ?? 0;
  // Extended in place, not spread: a spread would copy `defaultPrevented`'s
  // value once instead of keeping its getter.
  return Object.assign(
    base(
      type,
      target,
      native,
      native?.timestamp ?? now(),
      // Stops the gesture reaching an enclosing responder, as on web.
      () => event?.stopPropagation?.()
    ),
    {
      clientX: x,
      clientY: y,
      pageX: x,
      pageY: y,
      button: 0 as const,
      // react-native-macos and react-native-windows report modifier keys on
      // the press; elsewhere they are false.
      altKey: native?.altKey ?? false,
      ctrlKey: native?.ctrlKey ?? false,
      metaKey: native?.metaKey ?? false,
      shiftKey: native?.shiftKey ?? false,
    }
  );
}

/** A change event for a field that now holds `value`. */
export function toChangeEvent<Value>(
  value: Value,
  options: {
    checked?: boolean;
    target?: WebEventTarget;
    nativeEvent?: unknown;
  } = {}
): WebChangeEvent<Value> {
  const target: WebChangeTarget<Value> = {
    ...options.target,
    value,
    checked: options.checked ?? value === (true as unknown as Value),
  };
  return base('change', target, options.nativeEvent, now());
}

/** A text field event (`select`, `blur`, `submit`) for its current text. */
export function toTextEvent(
  type: 'select' | 'focus' | 'blur' | 'submit',
  value: string,
  options: {
    selection?: { start: number; end: number };
    target?: WebEventTarget;
    nativeEvent?: unknown;
  } = {}
): WebTextEvent {
  const target: WebTextTarget = {
    ...options.target,
    value,
    checked: false,
    selectionStart: options.selection?.start ?? null,
    selectionEnd: options.selection?.end ?? null,
  };
  return base(type, target, options.nativeEvent, now());
}

/**
 * The web's `key` for a React Native key press. RN reports printable keys as
 * themselves and names `Backspace` and `Enter` the web's way, except that a
 * return arrives as `'\n'` on some platforms.
 */
export function webKey(rnKey: string): string {
  if (rnKey === '\n' || rnKey === '\r') return 'Enter';
  if (rnKey === '\t') return 'Tab';
  if (rnKey === ' ') return ' ';
  return rnKey;
}

/** A keydown event from a text field's `onKeyPress`. */
export function toKeyboardEvent(
  event: NativeSyntheticEvent<TextInputKeyPressEventData>,
  value: string,
  target: WebEventTarget = {}
): WebKeyboardEvent {
  const native = event.nativeEvent as TextInputKeyPressEventData & {
    altKey?: boolean;
    ctrlKey?: boolean;
    metaKey?: boolean;
    shiftKey?: boolean;
  };
  // Extended in place, not spread: a spread would copy `defaultPrevented`'s
  // value once instead of keeping its getter.
  return Object.assign(
    base(
      'keydown',
      { ...target, value, checked: false },
      event.nativeEvent,
      event.timeStamp ?? now()
    ),
    {
      key: webKey(native.key),
      altKey: native.altKey ?? false,
      ctrlKey: native.ctrlKey ?? false,
      metaKey: native.metaKey ?? false,
      shiftKey: native.shiftKey ?? false,
      repeat: false as const,
    }
  );
}

/**
 * One RN press handler from the web `onClick` and the deprecated `onPress`:
 * calls `onClick` with a web event, then `onPress` with the native one. The
 * result's `defaultPrevented` tells the component whether to skip what it
 * does next (see `onPressed`).
 *
 * ```tsx
 * const handlePress = pressHandler(onClick, onPress);
 * <Pressable {...pressProps(handlePress, disabled)} />
 * ```
 */
export function pressHandler(
  onClick: WebEventHandler<WebPointerEvent> | null | undefined,
  onPress: ((event: GestureResponderEvent) => unknown) | null | undefined,
  options: {
    target?: WebEventTarget;
    /** Runs after the handlers unless one called `preventDefault()`. */
    onPressed?: () => void;
  } = {}
): ((event: GestureResponderEvent) => void) | undefined {
  if (!onClick && !onPress && !options.onPressed) return undefined;
  return (event: GestureResponderEvent) => {
    const web = toPointerEvent('click', event, options.target);
    onClick?.(web);
    onPress?.(event);
    if (!web.defaultPrevented) options.onPressed?.();
  };
}

/**
 * The RN `onPressIn` / `onPressOut` for the web `onPointerDown` /
 * `onPointerUp`, keeping the deprecated RN handler.
 */
export function pointerHandler(
  type: 'pointerdown' | 'pointerup',
  web: WebEventHandler<WebPointerEvent> | null | undefined,
  rn: ((event: GestureResponderEvent) => unknown) | null | undefined,
  target?: WebEventTarget
): ((event: GestureResponderEvent) => void) | undefined {
  if (!web && !rn) return undefined;
  return (event: GestureResponderEvent) => {
    web?.(toPointerEvent(type, event, target));
    rn?.(event);
  };
}

/**
 * One RN value handler (`onChangeText`, `onValueChange`) from the web
 * `onChange` and the deprecated RN handler.
 */
export function changeHandler<Value>(
  onChange: WebEventHandler<WebChangeEvent<Value>> | null | undefined,
  rn: ((value: Value) => unknown) | null | undefined,
  options: { target?: WebEventTarget; checked?: (value: Value) => boolean } = {}
): ((value: Value) => void) | undefined {
  if (!onChange && !rn) return undefined;
  return (value: Value) => {
    onChange?.(
      toChangeEvent(value, {
        target: options.target,
        checked: options.checked?.(value),
      })
    );
    rn?.(value);
  };
}

/** True when a handler exists under either name (for `accessibilityRole`s). */
export const hasHandler = (...handlers: unknown[]): boolean =>
  handlers.some(h => typeof h === 'function');
