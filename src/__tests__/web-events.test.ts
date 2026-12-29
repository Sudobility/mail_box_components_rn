import type { GestureResponderEvent } from 'react-native';
import {
  changeHandler,
  pressHandler,
  toChangeEvent,
  toKeyboardEvent,
  toPointerEvent,
  toTextEvent,
  webKey,
} from '../lib/web-events';

const press = (nativeEvent: object = {}) =>
  ({
    nativeEvent,
    stopPropagation: jest.fn(),
  }) as unknown as GestureResponderEvent;

describe('web events', () => {
  it('builds a pointer event from a press', () => {
    const native = press({ pageX: 3, pageY: 4, timestamp: 99, shiftKey: true });
    const event = toPointerEvent('click', native, { id: 'save' });
    expect(event).toMatchObject({
      type: 'click',
      clientX: 3,
      clientY: 4,
      pageX: 3,
      pageY: 4,
      button: 0,
      shiftKey: true,
      altKey: false,
      timeStamp: 99,
      target: { id: 'save' },
      nativeEvent: native.nativeEvent,
    });
    expect(event.currentTarget).toBe(event.target);
  });

  it('handles an assistive activation, which has no gesture', () => {
    const event = toPointerEvent('click', undefined);
    expect(event.clientX).toBe(0);
    expect(() => event.stopPropagation()).not.toThrow();
  });

  it('tracks preventDefault and forwards stopPropagation', () => {
    const native = press();
    const event = toPointerEvent('click', native);
    expect(event.defaultPrevented).toBe(false);
    event.preventDefault();
    expect(event.defaultPrevented).toBe(true);
    expect(event.isDefaultPrevented()).toBe(true);
    event.stopPropagation();
    expect(event.isPropagationStopped()).toBe(true);
    expect(native.stopPropagation).toHaveBeenCalled();
  });

  it('builds change events with value and checked', () => {
    expect(toChangeEvent('abc').target).toMatchObject({
      value: 'abc',
      checked: false,
    });
    expect(toChangeEvent(true).target.checked).toBe(true);
    expect(toChangeEvent(5, { checked: false }).target.value).toBe(5);
  });

  it('builds text events with the selection', () => {
    const event = toTextEvent('select', 'hello', {
      selection: { start: 1, end: 3 },
    });
    expect(event.target).toMatchObject({
      value: 'hello',
      selectionStart: 1,
      selectionEnd: 3,
    });
  });

  it('maps RN keys to the web', () => {
    expect(webKey('\n')).toBe('Enter');
    expect(webKey('Backspace')).toBe('Backspace');
    expect(webKey('a')).toBe('a');
    const event = toKeyboardEvent(
      { nativeEvent: { key: 'Enter' }, timeStamp: 1 } as never,
      'typed'
    );
    expect(event).toMatchObject({ key: 'Enter', type: 'keydown' });
    expect(event.target.value).toBe('typed');
  });

  it('pressHandler calls the web handler, then the RN one, then the default', () => {
    const order: string[] = [];
    const handler = pressHandler(
      () => order.push('click'),
      () => order.push('press'),
      { onPressed: () => order.push('default') }
    );
    handler?.(press());
    expect(order).toEqual(['click', 'press', 'default']);
  });

  it('pressHandler skips the default after preventDefault', () => {
    const onPressed = jest.fn();
    pressHandler(e => e.preventDefault(), undefined, { onPressed })?.(press());
    expect(onPressed).not.toHaveBeenCalled();
  });

  it('pressHandler is undefined with nothing to call', () => {
    expect(pressHandler(undefined, null)).toBeUndefined();
  });

  it('changeHandler emits a change event and keeps the RN handler', () => {
    const onChange = jest.fn();
    const onChangeText = jest.fn();
    changeHandler(onChange, onChangeText)?.('x');
    expect(onChange.mock.calls[0][0].target.value).toBe('x');
    expect(onChangeText).toHaveBeenCalledWith('x');
  });
});
