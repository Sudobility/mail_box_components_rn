/**
 * The third round's later additions (what a score editor's controls
 * needed): what each does on React Native, and that a web-only prop is
 * accepted and not handed to a native view.
 */
import * as fs from 'node:fs';
import * as path from 'node:path';
import React from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  Text as RNText,
  TextInput,
} from 'react-native';

import {
  dynamicTextStyle,
  dynamicViewStyle,
  type ElementHandle,
  type ScrollAreaHandle,
} from '../lib/element-props';
import { MIN_TOUCH_TARGET } from '../lib/touch-target';
import { Box } from '../ui/Box';
import { Pressable } from '../ui/Pressable';
import { Spinner } from '../ui/Spinner';
import { ActionMenu } from '../ui/ActionMenu';
import { ScrollArea } from '../ui/ScrollArea';
import { Reveal } from '../ui/Reveal';
import { NativeSelect } from '../ui/NativeSelect';
import { SheetSelector } from '../ui/SheetSelector';
import { Input } from '../ui/Input';
import { SvgEllipse } from '../ui/Svg';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../ui/Select';

afterEach(() => {
  jest.restoreAllMocks();
  jest.clearAllMocks();
  jest.useRealTimers();
});

describe('DynamicStyle transform and shadow', () => {
  it('turns the transform keys into a transform array, in a fixed order', () => {
    const style = dynamicViewStyle({
      rotate: 90,
      scale: 1.5,
      translateY: -2,
      translateX: 4,
      width: 10,
    });
    expect(style).toEqual({
      width: 10,
      transform: [
        { translateX: 4 },
        { translateY: -2 },
        { scale: 1.5 },
        { rotate: '90deg' },
      ],
    });
    expect(style).not.toHaveProperty('translateX');
    expect(style).not.toHaveProperty('translateY');
    expect(style).not.toHaveProperty('scale');
    expect(style).not.toHaveProperty('rotate');
  });

  it('adds no transform when no key is given', () => {
    expect(dynamicViewStyle({ width: 10 })).toEqual({ width: 10 });
    expect(dynamicTextStyle({ color: 'red' })).toEqual({ color: 'red' });
  });

  it('keeps a zero shift (it is a stated value)', () => {
    expect(dynamicViewStyle({ translateY: 0 })).toEqual({
      transform: [{ translateY: 0 }],
    });
  });

  it('does the same for a text style, with a string line height', () => {
    expect(dynamicTextStyle({ translateX: 3, color: 'red' })).toEqual({
      color: 'red',
      transform: [{ translateX: 3 }],
    });
    expect(dynamicTextStyle({ scale: 2, lineHeight: '18px' })).toEqual({
      lineHeight: 18,
      transform: [{ scale: 2 }],
    });
  });

  it('passes the box shadow through', () => {
    expect(dynamicViewStyle({ boxShadow: '0 1px 2px #000' })).toEqual({
      boxShadow: '0 1px 2px #000',
    });
    expect(dynamicTextStyle({ boxShadow: '0 1px 2px #000' })).toEqual({
      boxShadow: '0 1px 2px #000',
    });
  });

  it('reaches a Pressable through dynamicStyle', () => {
    render(
      <Pressable
        testID='key'
        dynamicStyle={{ translateY: 2, boxShadow: '0 1px 0 #000' }}
      />
    );
    expect(StyleSheet.flatten(screen.getByTestId('key').props.style)).toEqual({
      transform: [{ translateY: 2 }],
      boxShadow: '0 1px 0 #000',
    });
  });
});

describe('Pressable', () => {
  /** React Native's own Pressable under ours: what it was handed. */
  const native = () => {
    const found = screen
      .UNSAFE_getAllByProps({ testID: 'p' })
      .find(node => node.type !== Pressable && typeof node.type !== 'string');
    if (!found) throw new Error('no native Pressable');
    return found;
  };

  it('reports work under way as the busy state', () => {
    render(<Pressable testID='p' aria-busy />);
    expect(screen.getByTestId('p').props.accessibilityState).toMatchObject({
      busy: true,
      disabled: false,
    });
  });

  it('has no busy state unless told', () => {
    render(<Pressable testID='p' />);
    expect(native().props.accessibilityState).not.toHaveProperty('busy');
  });

  it('reads aria-description as the accessibility hint', () => {
    render(<Pressable testID='p' aria-description='Hold to repeat' />);
    expect(screen.getByTestId('p').props.accessibilityHint).toBe(
      'Hold to repeat'
    );
  });

  it('asks for the borderless ripple only with ripple', () => {
    const { rerender } = render(<Pressable testID='p' />);
    expect(native().props.android_ripple).toBeUndefined();
    rerender(<Pressable testID='p' ripple />);
    expect(native().props.android_ripple).toEqual({
      borderless: true,
      radius: MIN_TOUCH_TARGET / 2,
    });
  });

  it('accepts the web-only pointer props and hands none to the view', () => {
    const onPointerCancel = jest.fn();
    const onPointerUp = jest.fn();
    render(
      <Pressable
        testID='p'
        as='div'
        capturePointer
        onPointerCancel={onPointerCancel}
        onPointerUp={onPointerUp}
      />
    );
    const props = native().props as Record<string, unknown>;
    expect(props).not.toHaveProperty('as');
    expect(props).not.toHaveProperty('capturePointer');
    expect(props).not.toHaveProperty('onPointerCancel');
    // Still a button to assistive technology, whatever the web element.
    expect(props.accessibilityRole).toBe('button');
    fireEvent(screen.getByTestId('p'), 'pressIn');
    fireEvent(screen.getByTestId('p'), 'pressOut');
    expect(onPointerUp).toHaveBeenCalledTimes(1);
    expect(onPointerCancel).not.toHaveBeenCalled();
  });
});

describe('Spinner', () => {
  const indicator = () => screen.UNSAFE_getByType(ActivityIndicator);

  it('is drawn in its variant by default', () => {
    render(<Spinner />);
    expect(indicator().props.className).toBe('text-primary');
    expect(indicator().props.color).toBeUndefined();
  });

  it("is drawn in the given ink with tone='ink', with no variant class", () => {
    render(<Spinner tone='ink' color='#123456' variant='error' />);
    expect(indicator().props.color).toBe('#123456');
    expect(indicator().props.className).toBeUndefined();
  });

  it('takes its box from pixelSize', () => {
    render(<Spinner pixelSize={14} />);
    expect(StyleSheet.flatten(indicator().props.style)).toEqual({
      width: 14,
      height: 14,
    });
  });

  it('has no fixed box without pixelSize', () => {
    render(<Spinner />);
    expect(indicator().props.style).toBeUndefined();
  });

  it('is announced as a progress bar named Loading', () => {
    render(<Spinner testID='s' />);
    expect(screen.getByTestId('s').props).toMatchObject({
      accessibilityRole: 'progressbar',
      accessibilityLabel: 'Loading',
    });
  });

  it('is not announced with aria-hidden', () => {
    render(<Spinner testID='s' aria-hidden />);
    const props = screen.getByTestId('s', { includeHiddenElements: true })
      .props as Record<string, unknown>;
    expect(props.accessible).toBe(false);
    expect(props.accessibilityElementsHidden).toBe(true);
    expect(props.importantForAccessibility).toBe('no-hide-descendants');
    expect(props.accessibilityRole).toBeUndefined();
    expect(props.accessibilityLabel).toBeUndefined();
  });
});

describe('Box value attributes', () => {
  it('hands the range value to the view', () => {
    render(
      <Box
        testID='meter'
        role='progressbar'
        aria-label='Position'
        aria-valuenow={3}
        aria-valuemin={0}
        aria-valuemax={12}
        aria-valuetext='Bar 3 of 12'
      />
    );
    expect(screen.getByTestId('meter').props).toMatchObject({
      role: 'progressbar',
      'aria-valuenow': 3,
      'aria-valuemin': 0,
      'aria-valuemax': 12,
      'aria-valuetext': 'Bar 3 of 12',
    });
  });
});

describe('ActionMenu', () => {
  const noop = () => undefined;

  it('puts the subject and the hint in the message', () => {
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    render(
      <ActionMenu
        open
        onClose={noop}
        title='Clef'
        subject='Staff 1'
        hint='Applies from this bar'
        items={[{ label: 'Treble', onClick: noop }]}
      />
    );
    expect(alert.mock.calls[0][0]).toBe('Clef');
    expect(alert.mock.calls[0][1]).toBe('Staff 1\n\nApplies from this bar');
  });

  it('uses whichever of the two is given, and no message without either', () => {
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    const items = [{ label: 'Treble', onClick: noop }];
    const { rerender } = render(
      <ActionMenu open onClose={noop} hint='Only a hint' items={items} />
    );
    expect(alert.mock.calls[0][1]).toBe('Only a hint');
    rerender(<ActionMenu open={false} onClose={noop} items={items} />);
    rerender(<ActionMenu open onClose={noop} items={items} />);
    expect(alert).toHaveBeenCalledTimes(2);
    expect(alert.mock.calls[1][1]).toBeUndefined();
  });

  it('ticks the selected entry', () => {
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    const bass = jest.fn();
    render(
      <ActionMenu
        open
        onClose={noop}
        items={[
          { label: 'Treble', onClick: noop },
          { label: 'Bass', onClick: bass, selected: true },
        ]}
      />
    );
    const buttons = alert.mock.calls[0][2];
    expect(buttons?.map(button => button.text)).toEqual([
      'Treble',
      '✓ Bass',
      'Cancel',
    ]);
    buttons?.[1].onPress?.();
    expect(bass).toHaveBeenCalledTimes(1);
  });

  it('takes a Box handle as the anchor: no system alert then', () => {
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    const anchor = React.createRef<ElementHandle>();
    render(
      <>
        <Box handle={anchor} testID='anchor' />
        <ActionMenu
          open
          onClose={noop}
          anchor={anchor}
          items={[{ label: 'Edit', onClick: noop }]}
        />
      </>
    );
    expect(anchor.current).not.toBeNull();
    // The drawn card: see action-menu-anchored.test.tsx.
    expect(alert).not.toHaveBeenCalled();
  });
});

describe('ScrollArea', () => {
  const scroller = () => screen.UNSAFE_getByType(ScrollView);
  const scrollEvent = (x: number, y: number) => ({
    nativeEvent: {
      contentOffset: { x, y },
      contentSize: { width: 2000, height: 2000 },
      layoutMeasurement: { width: 300, height: 300 },
    },
  });

  it('reports the offset it was scrolled to', () => {
    const onScroll = jest.fn();
    render(
      <ScrollArea onScroll={onScroll}>
        <RNText>x</RNText>
      </ScrollArea>
    );
    fireEvent.scroll(scroller(), scrollEvent(12, 34));
    expect(onScroll).toHaveBeenCalledWith({ x: 12, y: 34 });
    expect(scroller().props.scrollEventThrottle).toBe(16);
  });

  it('scrolls from its handle, keeping the axis left out', () => {
    const handle = React.createRef<ScrollAreaHandle>();
    const scrollTo = jest
      .spyOn(ScrollView.prototype, 'scrollTo')
      .mockImplementation(() => undefined);
    render(
      <ScrollArea direction='horizontal' handle={handle}>
        <RNText>x</RNText>
      </ScrollArea>
    );
    expect(handle.current).not.toBeNull();

    handle.current?.scrollTo({ x: 40 });
    expect(scrollTo).toHaveBeenLastCalledWith({ x: 40, y: 0, animated: false });

    fireEvent.scroll(scroller(), scrollEvent(40, 7));
    handle.current?.scrollTo({ x: 80, animated: true });
    expect(scrollTo).toHaveBeenLastCalledWith({ x: 80, y: 7, animated: true });

    handle.current?.scrollTo({ y: 5 });
    expect(scrollTo).toHaveBeenLastCalledWith({ x: 40, y: 5, animated: false });
  });

  it('tracks the offset for its handle with no onScroll given', () => {
    const handle = React.createRef<ScrollAreaHandle>();
    const scrollTo = jest
      .spyOn(ScrollView.prototype, 'scrollTo')
      .mockImplementation(() => undefined);
    render(
      <ScrollArea handle={handle}>
        <RNText>x</RNText>
      </ScrollArea>
    );
    fireEvent.scroll(scroller(), scrollEvent(3, 9));
    handle.current?.scrollTo({ x: 1 });
    expect(scrollTo).toHaveBeenLastCalledWith({ x: 1, y: 9, animated: false });
  });

  it('reports its own size when laid out', () => {
    const onResize = jest.fn();
    render(
      <ScrollArea onResize={onResize}>
        <RNText>x</RNText>
      </ScrollArea>
    );
    fireEvent(scroller(), 'layout', {
      nativeEvent: { layout: { x: 0, y: 0, width: 320, height: 48 } },
    });
    expect(onResize).toHaveBeenCalledWith({ width: 320, height: 48 });
  });

  it('listens for layout only when asked', () => {
    render(
      <ScrollArea>
        <RNText>x</RNText>
      </ScrollArea>
    );
    expect(scroller().props.onLayout).toBeUndefined();
  });

  it('can be scrolled by the reader unless scrollEnabled is false', () => {
    const { rerender } = render(
      <ScrollArea>
        <RNText>x</RNText>
      </ScrollArea>
    );
    expect(scroller().props.scrollEnabled).toBe(true);
    expect(scroller().props).not.toHaveProperty('bounces');
    rerender(
      <ScrollArea scrollEnabled={false} bounces={false}>
        <RNText>x</RNText>
      </ScrollArea>
    );
    expect(scroller().props.scrollEnabled).toBe(false);
    expect(scroller().props.bounces).toBe(false);
  });
});

describe('Reveal', () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });
  afterEach(() => {
    // The animation still running is finished inside act.
    act(() => {
      jest.runOnlyPendingTimers();
    });
  });
  const finish = (ms = 250) =>
    act(() => {
      jest.advanceTimersByTime(ms);
    });

  it('shows its children while open, as a named group', () => {
    render(
      <Reveal
        open
        role='group'
        aria-label='More options'
        testID='more'
        className='mt-2'
        contentClassName='flex flex-col gap-4'
        closedClassName='-mb-4'
      >
        <RNText>inside</RNText>
      </Reveal>
    );
    const block = screen.getByTestId('more');
    expect(screen.getByText('inside')).toBeTruthy();
    expect(block.props.role).toBe('group');
    expect(block.props.accessibilityLabel).toBe('More options');
    expect(block.props.className).toBe('mt-2 flex flex-col gap-4');
    expect(block.props.className).not.toMatch(/-mb-4/);
  });

  it('renders nothing while closed', () => {
    render(
      <Reveal open={false} testID='more'>
        <RNText>inside</RNText>
      </Reveal>
    );
    expect(screen.queryByTestId('more')).toBeNull();
    expect(screen.queryByText('inside')).toBeNull();
  });

  it('goes only when its closing animation has finished', () => {
    const view = (open: boolean) => (
      <Reveal open={open} testID='more' durationMs={200}>
        <RNText>inside</RNText>
      </Reveal>
    );
    const { rerender } = render(view(true));
    finish();
    rerender(view(false));
    // Still there while it fades.
    expect(screen.queryByText('inside')).not.toBeNull();
    finish(100);
    expect(screen.queryByText('inside')).not.toBeNull();
    finish(300);
    expect(screen.queryByText('inside')).toBeNull();
  });

  it('stays when reopened before the closing animation ends', () => {
    const view = (open: boolean) => (
      <Reveal open={open} testID='more' durationMs={200}>
        <RNText>inside</RNText>
      </Reveal>
    );
    const { rerender } = render(view(true));
    finish();
    rerender(view(false));
    finish(100);
    rerender(view(true));
    finish(1000);
    expect(screen.queryByText('inside')).not.toBeNull();
  });

  it('appears when opened later', () => {
    const view = (open: boolean) => (
      <Reveal open={open} testID='more'>
        <RNText>inside</RNText>
      </Reveal>
    );
    const { rerender } = render(view(false));
    rerender(view(true));
    expect(screen.queryByText('inside')).not.toBeNull();
    finish(1000);
    expect(screen.queryByText('inside')).not.toBeNull();
  });
});

describe('NativeSelect', () => {
  const OPTIONS = [
    { value: 'c', label: 'C major' },
    {
      label: 'Sharps',
      options: [
        { value: 'g', label: 'G major' },
        { value: 'd', label: 'D major' },
      ],
    },
    { value: 'f', label: 'F major' },
  ];

  it('lists a group’s options in place, without its heading', () => {
    render(
      <NativeSelect
        aria-label='Key'
        value='c'
        onChange={jest.fn()}
        options={OPTIONS}
      />
    );
    const inner = screen.UNSAFE_getByType(Select);
    expect(
      inner.props.options.map((option: { value: string }) => option.value)
    ).toEqual(['c', 'g', 'd', 'f']);
    expect(inner.props.value).toBe('c');
  });

  it('is named by aria-label and carries its id, test id and classes', () => {
    render(
      <NativeSelect
        aria-label='Key'
        id='key'
        testID='key-select'
        className='w-40'
        value='g'
        onChange={jest.fn()}
        options={OPTIONS}
        data={{ kind: 'key' }}
      />
    );
    const trigger = screen.getByRole('combobox', { name: 'Key' });
    expect(trigger.props.testID).toBe('key-select');
    expect(trigger.props.nativeID).toBe('key');
    expect(trigger.props.className).toMatch(/w-40/);
    expect(screen.getByText('G major')).toBeTruthy();
    expect(screen.UNSAFE_getByType(Select).props).not.toHaveProperty('data');
  });

  it('shows the placeholder while nothing is chosen', () => {
    render(
      <NativeSelect
        aria-label='Key'
        value={null}
        placeholder='Choose a key'
        onChange={jest.fn()}
        options={OPTIONS}
      />
    );
    expect(screen.UNSAFE_getByType(Select).props.value).toBe('');
    expect(screen.getByText('Choose a key')).toBeTruthy();
  });

  it('reports the option chosen', () => {
    const onChange = jest.fn();
    render(
      <NativeSelect
        aria-label='Key'
        value='c'
        onChange={onChange}
        options={OPTIONS}
      />
    );
    fireEvent.press(screen.getByRole('combobox', { name: 'Key' }));
    fireEvent.press(screen.getByText('D major'));
    expect(onChange).toHaveBeenCalledWith('d');
  });

  it('does not open while disabled', () => {
    const onChange = jest.fn();
    render(
      <NativeSelect
        aria-label='Key'
        testID='key-select'
        value='c'
        disabled
        onChange={onChange}
        options={OPTIONS}
      />
    );
    const trigger = screen.getByTestId('key-select');
    expect(trigger.props.accessibilityState).toMatchObject({ disabled: true });
    fireEvent.press(trigger);
    expect(screen.queryByText('D major')).toBeNull();
  });
});

describe('Select with a SelectTrigger className', () => {
  const composed = (className?: string) => (
    <Select value='fr' onValueChange={jest.fn()} className={className}>
      <SelectTrigger testID='trigger' className='w-32 h-8'>
        <SelectValue placeholder='Any' />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value='fr'>France</SelectItem>
      </SelectContent>
    </Select>
  );

  it('draws the trigger with the classes SelectTrigger was given', () => {
    render(composed());
    expect(screen.getByTestId('trigger').props.className).toMatch(/w-32/);
    expect(screen.getByTestId('trigger').props.className).toMatch(/h-8/);
  });

  it('merges the Select’s own classes over them', () => {
    render(composed('w-64'));
    const className = screen.getByTestId('trigger').props.className as string;
    expect(className).toMatch(/w-64/);
    expect(className).not.toMatch(/w-32/);
    expect(className).toMatch(/h-8/);
  });
});

describe('SheetSelector', () => {
  const OPTIONS = [
    { label: 'Piano', value: 'piano' },
    { label: 'Violin', value: 'violin' },
  ];

  it('is named by aria-label, and takes a size it does not use', () => {
    render(
      <SheetSelector
        aria-label='Instrument'
        size='small'
        value='piano'
        options={OPTIONS}
        onValueChange={jest.fn()}
      />
    );
    expect(screen.getByRole('combobox', { name: 'Instrument' })).toBeTruthy();
  });

  it('prefers accessibilityLabel when both are given', () => {
    render(
      <SheetSelector
        aria-label='Instrument'
        accessibilityLabel='Sound'
        value='piano'
        options={OPTIONS}
        onValueChange={jest.fn()}
      />
    );
    expect(screen.getByRole('combobox', { name: 'Sound' })).toBeTruthy();
    expect(screen.queryByRole('combobox', { name: 'Instrument' })).toBeNull();
  });
});

describe('Input', () => {
  it('hands multiline and numberOfLines to the text input', () => {
    render(
      <Input value='a' onChange={jest.fn()} multiline numberOfLines={3} />
    );
    const field = screen.UNSAFE_getByType(TextInput);
    expect(field.props.multiline).toBe(true);
    expect(field.props.numberOfLines).toBe(3);
  });
});

describe('the package index', () => {
  it('exports the new components', () => {
    // Read, not imported: the shared setup replaces the package's own name
    // (which maps to this file) with a stub, and the real index pulls in
    // native modules that do not load here.
    const index = fs.readFileSync(
      path.join(__dirname, '..', 'index.ts'),
      'utf8'
    );
    for (const module of ['./ui/Reveal', './ui/NativeSelect', './ui/Svg']) {
      expect(index).toContain(`export * from '${module}';`);
    }
    expect(typeof Reveal).toBe('function');
    expect(typeof NativeSelect).toBe('function');
    expect(typeof SvgEllipse).toBe('function');
  });
});
