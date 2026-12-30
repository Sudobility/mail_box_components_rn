import React from 'react';
import { act, render, screen, fireEvent } from '@testing-library/react-native';
import { Platform, Text, TextInput } from 'react-native';
import {
  KeyboardShortcutRoot,
  dispatchKeyboardShortcut,
  handledKeyEvents,
  matchesShortcut,
  useKeyboardShortcut,
  type KeyboardShortcutEvent,
  type KeyboardShortcutOptions,
} from '../lib/keyboard-shortcut';
import { parseShortcut } from '../lib/keyboard-shortcut.shared';

const mac = { mac: true };
const pc = { mac: false };

const originalOS = Platform.OS;
const setOS = (os: string) => {
  Object.defineProperty(Platform, 'OS', { value: os, configurable: true });
};
afterEach(() => {
  setOS(originalOS);
  jest.restoreAllMocks();
});

function Shortcut({
  combo,
  handler,
  options,
}: {
  combo: string;
  handler: (event: KeyboardShortcutEvent) => void;
  options?: KeyboardShortcutOptions;
}) {
  useKeyboardShortcut(combo, handler, options);
  return null;
}

/** The host View `KeyboardShortcutRoot` renders (the parent of its child). */
const rootView = () => screen.getByTestId('child').parent!.parent!;

const App = ({ children }: { children?: React.ReactNode }) => (
  <KeyboardShortcutRoot>
    <Text testID='child'>content</Text>
    {children}
  </KeyboardShortcutRoot>
);

describe('parseShortcut', () => {
  it('parses modifiers, aliases and the key; refuses nonsense', () => {
    expect(parseShortcut('Mod+K')).toMatchObject({ key: 'k', mod: true });
    expect(parseShortcut('cmd+option+shift+Esc')).toMatchObject({
      key: 'escape',
      meta: true,
      alt: true,
      shift: true,
    });
    expect(parseShortcut('mod++')).toMatchObject({ key: '+', mod: true });
    expect(parseShortcut('mod+')).toBeNull();
    expect(parseShortcut('hyper+k')).toBeNull();
  });
});

describe('matchesShortcut', () => {
  it('resolves mod to Cmd on a Mac and Ctrl elsewhere', () => {
    expect(matchesShortcut('mod+k', { key: 'k', metaKey: true }, mac)).toBe(
      true
    );
    expect(matchesShortcut('mod+k', { key: 'k', ctrlKey: true }, mac)).toBe(
      false
    );
    expect(matchesShortcut('mod+k', { key: 'k', ctrlKey: true }, pc)).toBe(
      true
    );
    expect(matchesShortcut('mod+k', { key: 'k', metaKey: true }, pc)).toBe(
      false
    );
  });

  it('reads the platform when not told', () => {
    setOS('macos');
    expect(matchesShortcut('mod+k', { key: 'k', metaKey: true })).toBe(true);
    setOS('windows');
    expect(matchesShortcut('mod+k', { key: 'k', ctrlKey: true })).toBe(true);
    expect(matchesShortcut('mod+k', { key: 'k', metaKey: true })).toBe(false);
  });

  it('requires the modifiers exactly', () => {
    expect(matchesShortcut('k', { key: 'k' }, pc)).toBe(true);
    expect(matchesShortcut('k', { key: 'k', ctrlKey: true }, pc)).toBe(false);
    expect(matchesShortcut('k', { key: 'K', shiftKey: true }, pc)).toBe(false);
    expect(
      matchesShortcut(
        'mod+shift+p',
        { key: 'P', metaKey: true, shiftKey: true },
        mac
      )
    ).toBe(true);
  });

  it('matches named keys, shifted symbols and the layout-free symbols', () => {
    expect(matchesShortcut('esc', { key: 'Escape' }, pc)).toBe(true);
    expect(matchesShortcut('space', { key: ' ' }, pc)).toBe(true);
    expect(matchesShortcut('shift+/', { key: '?', shiftKey: true }, mac)).toBe(
      true
    );
    expect(matchesShortcut('shift+/', { key: '/' }, mac)).toBe(false);
    expect(matchesShortcut('?', { key: '?', shiftKey: true }, mac)).toBe(true);
    expect(matchesShortcut('/', { key: '?', shiftKey: true }, mac)).toBe(false);
  });

  it('uses the physical key when the key is unusable (Windows)', () => {
    expect(
      matchesShortcut(
        'shift+/',
        { key: 'Unidentified', code: 'Slash', shiftKey: true },
        pc
      )
    ).toBe(true);
    expect(
      matchesShortcut(
        '?',
        { key: 'Unidentified', code: 'Slash', shiftKey: true },
        pc
      )
    ).toBe(true);
    expect(
      matchesShortcut('mod+q', { key: 'a', code: 'KeyQ', ctrlKey: true }, pc)
    ).toBe(false);
  });
});

describe('KeyboardShortcutRoot on desktop', () => {
  it('captures key events on macOS and dispatches to the hook', () => {
    setOS('macos');
    const handler = jest.fn();
    render(
      <App>
        <Shortcut combo='mod+k' handler={handler} />
      </App>
    );
    const root = rootView();
    expect(root.props.focusable).toBe(true);
    expect(root.props.enableFocusRing).toBe(false);
    expect(root.props.keyDownEvents).toEqual([
      {
        key: 'k',
        metaKey: true,
        ctrlKey: false,
        altKey: false,
        shiftKey: false,
      },
    ]);

    const stopPropagation = jest.fn();
    act(() => {
      root.props.onKeyDown({
        nativeEvent: { key: 'k', metaKey: true, ctrlKey: false },
        stopPropagation,
      });
    });
    expect(handler).toHaveBeenCalledTimes(1);
    const event = handler.mock.calls[0][0];
    expect(event).toMatchObject({
      key: 'k',
      code: '',
      metaKey: true,
      ctrlKey: false,
      altKey: false,
      shiftKey: false,
      combo: 'mod+k',
    });
    event.preventDefault();
    expect(stopPropagation).toHaveBeenCalledTimes(1);

    act(() => {
      root.props.onKeyDown({ nativeEvent: { key: 'j', metaKey: true } });
      root.props.onKeyDown({ nativeEvent: { key: 'k', ctrlKey: true } });
    });
    expect(handler).toHaveBeenCalledTimes(1);
  });

  it('matches by code on Windows, where mod is Ctrl', () => {
    setOS('windows');
    const handler = jest.fn();
    render(
      <App>
        <Shortcut combo='mod+/' handler={handler} />
      </App>
    );
    const root = rootView();
    expect(root.props.keyDownEvents).toEqual([
      {
        code: 'Slash',
        metaKey: false,
        ctrlKey: true,
        altKey: false,
        shiftKey: false,
        handledEventPhase: 3,
      },
      {
        code: 'Slash',
        metaKey: false,
        ctrlKey: true,
        altKey: false,
        shiftKey: true,
        handledEventPhase: 3,
      },
    ]);
    act(() => {
      root.props.onKeyDown({
        nativeEvent: {
          key: 'Unidentified',
          code: 'Slash',
          ctrlKey: true,
          altKey: false,
          metaKey: false,
          shiftKey: false,
        },
      });
    });
    expect(handler).toHaveBeenCalledTimes(1);
    expect(handler.mock.calls[0][0].code).toBe('Slash');
  });

  it('follows the registry: enabled, unmount, latest handler', () => {
    setOS('macos');
    const first = jest.fn();
    const second = jest.fn();
    const press = () =>
      act(() => {
        rootView().props.onKeyDown({ nativeEvent: { key: 'Escape' } });
      });
    const tree = (node: React.ReactNode) => <App>{node}</App>;
    const { rerender } = render(
      tree(
        <Shortcut combo='Escape' handler={first} options={{ enabled: false }} />
      )
    );
    expect(rootView().props.keyDownEvents).toEqual([]);
    press();
    expect(first).not.toHaveBeenCalled();

    rerender(tree(<Shortcut combo='Escape' handler={first} />));
    expect(rootView().props.keyDownEvents).toHaveLength(1);
    press();
    expect(first).toHaveBeenCalledTimes(1);

    rerender(tree(<Shortcut combo='Escape' handler={second} />));
    press();
    expect(first).toHaveBeenCalledTimes(1);
    expect(second).toHaveBeenCalledTimes(1);

    rerender(tree(null));
    expect(rootView().props.keyDownEvents).toEqual([]);
    press();
    expect(second).toHaveBeenCalledTimes(1);
  });

  it('fires in a text field only with allowInInputs', () => {
    setOS('macos');
    const plain = jest.fn();
    const everywhere = jest.fn();
    render(
      <App>
        <Shortcut combo='k' handler={plain} />
        <Shortcut
          combo='mod+s'
          handler={everywhere}
          options={{ allowInInputs: true }}
        />
      </App>
    );
    jest
      .spyOn(TextInput.State, 'currentlyFocusedInput')
      .mockReturnValue({} as never);
    act(() => {
      rootView().props.onKeyDown({ nativeEvent: { key: 'k' } });
      rootView().props.onKeyDown({ nativeEvent: { key: 's', metaKey: true } });
    });
    expect(plain).not.toHaveBeenCalled();
    expect(everywhere).toHaveBeenCalledTimes(1);
  });

  it('dispatches an event once through nested roots', () => {
    setOS('macos');
    const handler = jest.fn();
    render(
      <KeyboardShortcutRoot>
        <App>
          <Shortcut combo='k' handler={handler} />
        </App>
      </KeyboardShortcutRoot>
    );
    const inner = rootView();
    let outer = inner.parent!;
    while (typeof outer.props.onKeyDown !== 'function') outer = outer.parent!;
    expect(outer).not.toBe(inner);
    const event = { nativeEvent: { key: 'k' } };
    act(() => {
      inner.props.onKeyDown(event);
      outer.props.onKeyDown(event);
    });
    expect(handler).toHaveBeenCalledTimes(1);
  });

  it('declares what preventDefault asks for, per platform', () => {
    setOS('macos');
    render(
      <App>
        <Shortcut combo='shift+/' handler={() => {}} />
        <Shortcut combo='Escape' handler={() => {}} />
        <Shortcut combo='k' handler={() => {}} />
        <Shortcut
          combo='mod+j'
          handler={() => {}}
          options={{ preventDefault: false }}
        />
      </App>
    );
    const none = { metaKey: false, ctrlKey: false, altKey: false };
    expect(handledKeyEvents('macos')).toEqual([
      { key: '/', ...none, shiftKey: true },
      { key: '?', ...none, shiftKey: true },
      { key: 'Escape', ...none, shiftKey: false },
      { key: 'k', ...none, shiftKey: false },
    ]);
    // Windows: by code, and bare characters (`k`, `?`) stay undeclared, so
    // they cannot swallow typing.
    expect(handledKeyEvents('windows')).toEqual([
      { code: 'Escape', ...none, shiftKey: false, handledEventPhase: 3 },
    ]);
  });
});

describe('on iOS and Android', () => {
  it('the root is a plain View and the hook never fires', () => {
    expect(Platform.OS).toBe('ios');
    const handler = jest.fn();
    render(
      <App>
        <Shortcut combo='k' handler={handler} />
      </App>
    );
    const root = rootView();
    expect(root.props.onKeyDown).toBeUndefined();
    expect(root.props.keyDownEvents).toBeUndefined();
    expect(root.props.focusable).toBeUndefined();
    expect(root.props.style).toEqual({ flex: 1 });
    fireEvent.press(screen.getByTestId('child'));
    expect(handler).not.toHaveBeenCalled();
  });

  it('dispatchKeyboardShortcut still reaches the registry', () => {
    const handler = jest.fn();
    render(<Shortcut combo='mod+k' handler={handler} />);
    expect(dispatchKeyboardShortcut({ key: 'k', metaKey: true })).toBe(true);
    expect(dispatchKeyboardShortcut({ key: 'k' })).toBe(false);
    expect(handler).toHaveBeenCalledTimes(1);
  });
});
