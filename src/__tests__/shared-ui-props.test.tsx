/**
 * The props and components added so shared `@sudobility/ui` code needs no
 * per-platform file: the React Native side of the web package's
 * `shared-ui-props.test.tsx`, same names.
 */
import React from 'react';
import type { ReactTestInstance } from 'react-test-renderer';
import { fireEvent, render, screen } from '@testing-library/react-native';
import {
  Alert,
  FlatList,
  Linking,
  Text as RNText,
  TextInput,
  View,
} from 'react-native';
import { Pressable } from '../ui/Pressable';
import { Button } from '../ui/Button';
import { Box } from '../ui/Box';
import { Text } from '../ui/Text';
import { Input } from '../ui/Input';
import { TextArea } from '../ui/TextArea';
import { Checkbox } from '../ui/Checkbox';
import { ScrollArea } from '../ui/ScrollArea';
import { LevelSlider } from '../ui/LevelSlider';
import { Image } from '../ui/Image';
import { coverPlacement } from '../ui/Image/Image';
import { LazyFlatList } from '../ui/LazyFlatList';
import { Radio, RadioGroup } from '../ui/RadioGroup';
import { ActionMenu } from '../ui/ActionMenu';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../ui/Select';
import { triggerFromChildren } from '../ui/Select/SelectComposition';

afterEach(() => {
  jest.restoreAllMocks();
  jest.clearAllMocks();
});

const flat = (style: unknown): Record<string, unknown> =>
  Object.assign({}, ...[style].flat(Infinity).filter(Boolean));

describe('Pressable', () => {
  it('fires a long press, and not when disabled', () => {
    const onLongPress = jest.fn();
    const { rerender } = render(
      <Pressable testID='p' onLongPress={onLongPress}>
        <RNText>x</RNText>
      </Pressable>
    );
    fireEvent(screen.getByTestId('p'), 'longPress');
    expect(onLongPress).toHaveBeenCalledTimes(1);
    rerender(
      <Pressable testID='p' onLongPress={onLongPress} disabled>
        <RNText>x</RNText>
      </Pressable>
    );
    expect(screen.getByTestId('p').props.onLongPress).toBeUndefined();
  });

  it('reports pressed and selected as selected, checked and expanded', () => {
    render(
      <>
        <Pressable testID='toggle' aria-pressed title='ignored'>
          <RNText>x</RNText>
        </Pressable>
        <Pressable testID='tab' role='tab' aria-selected={false}>
          <RNText>y</RNText>
        </Pressable>
        <Pressable testID='radio' role='radio' aria-checked aria-expanded>
          <RNText>z</RNText>
        </Pressable>
        <Pressable testID='plain'>
          <RNText>w</RNText>
        </Pressable>
      </>
    );
    expect(screen.getByTestId('toggle').props.accessibilityState).toEqual({
      disabled: false,
      selected: true,
    });
    expect(screen.getByTestId('tab').props.accessibilityState).toEqual({
      disabled: false,
      selected: false,
    });
    expect(screen.getByTestId('radio').props.accessibilityState).toEqual({
      disabled: false,
      checked: true,
      expanded: true,
    });
    expect(screen.getByTestId('plain').props.accessibilityState).toEqual({
      disabled: false,
    });
  });

  it('dims to activeOpacity while pressed, and draws nothing without it', () => {
    render(
      <>
        <Pressable
          testID='dim'
          activeOpacity={0.6}
          dynamicStyle={{ backgroundColor: 'red', color: 'blue' }}
        >
          <RNText>x</RNText>
        </Pressable>
        <Pressable testID='plain' keepFocus type='submit' data={{ a: 1 }}>
          <RNText>y</RNText>
        </Pressable>
      </>
    );
    const style = screen
      .UNSAFE_getAllByProps({ testID: 'dim' })
      .map(instance => instance.props.style)
      .find(value => typeof value === 'function') as (state: {
      pressed: boolean;
    }) => unknown;
    expect(flat(style({ pressed: true }))).toEqual({
      backgroundColor: 'red',
      opacity: 0.6,
    });
    expect(flat(style({ pressed: false }))).toEqual({ backgroundColor: 'red' });
    expect(screen.getByTestId('plain').props.style).toBeUndefined();
  });
});

describe('Button', () => {
  it('accepts the web-only props without passing them to the view', () => {
    render(
      <Button
        testID='b'
        title='Pay now'
        keepFocus
        aria-haspopup='menu'
        data={{ a: 1 }}
        loading
      >
        Pay
      </Button>
    );
    const button = screen.getByTestId('b');
    expect(button.props.title).toBeUndefined();
    expect(button.props.data).toBeUndefined();
    expect(button.props.keepFocus).toBeUndefined();
    expect(button.props.accessibilityState.disabled).toBe(true);
  });
});

describe('Box', () => {
  it('ignores the element, announces role and name, and stays a view', () => {
    const { toJSON } = render(
      <Box
        as='section'
        role='group'
        aria-label='Step options'
        testID='box'
        title='ignored'
        data={{ a: 1 }}
      >
        <RNText>x</RNText>
      </Box>
    );
    const box = screen.getByTestId('box');
    expect(box.props.role).toBe('group');
    expect(box.props['aria-label']).toBe('Step options');
    expect(box.props.title).toBeUndefined();
    expect(box.props.data).toBeUndefined();
    expect((toJSON() as { type: string }).type).toBe('View');
    expect(box.props.onPress).toBeUndefined();
  });

  it('a heading element announces a heading', () => {
    render(
      <>
        <Box as='h2' testID='h'>
          <RNText>x</RNText>
        </Box>
        <Box as='h2' role='none' testID='n'>
          <RNText>x</RNText>
        </Box>
      </>
    );
    expect(screen.getByTestId('h').props.role).toBe('heading');
    expect(screen.getByTestId('n').props.role).toBe('none');
  });

  it('is pressable with onClick, by touch and by assistive technology', () => {
    const onClick = jest.fn();
    render(
      <Box testID='box' onClick={onClick}>
        <RNText>x</RNText>
      </Box>
    );
    fireEvent.press(screen.getByTestId('box'));
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(onClick.mock.calls[0][0].type).toBe('click');
    fireEvent(screen.getByTestId('box'), 'accessibilityTap');
    expect(onClick).toHaveBeenCalledTimes(2);
  });

  it('reports its size, with the caller onLayout kept', () => {
    const onResize = jest.fn();
    const onLayout = jest.fn();
    render(
      <Box testID='box' onResize={onResize} onLayout={onLayout}>
        <RNText>x</RNText>
      </Box>
    );
    fireEvent(screen.getByTestId('box'), 'layout', {
      nativeEvent: { layout: { x: 0, y: 0, width: 120, height: 40 } },
    });
    expect(onResize).toHaveBeenCalledWith({ width: 120, height: 40 });
    expect(onLayout).toHaveBeenCalledTimes(1);
  });

  it('takes direction, a fixed fill and dynamic style', () => {
    render(
      <Box
        testID='box'
        dir='rtl'
        fixed
        dynamicStyle={{ width: '40%', backgroundColor: 'red', color: 'blue' }}
        style={{ margin: 2 }}
      >
        <RNText>x</RNText>
      </Box>
    );
    const box = screen.getByTestId('box');
    expect(flat(box.props.style)).toEqual({
      direction: 'rtl',
      width: '40%',
      backgroundColor: 'red',
      margin: 2,
    });
    expect(box.props.className).toContain('absolute inset-0');
  });

  it('hands key presses on as web events, and never calls onSubmit', () => {
    const onKeyDown = jest.fn();
    const onSubmit = jest.fn();
    render(
      <Box testID='box' as='form' onKeyDown={onKeyDown} onSubmit={onSubmit}>
        <RNText>x</RNText>
      </Box>
    );
    const box = screen.getByTestId('box');
    box.props.onKeyDown({ nativeEvent: { key: 'Escape', metaKey: true } });
    expect(onKeyDown.mock.calls[0][0].key).toBe('Escape');
    expect(onKeyDown.mock.calls[0][0].metaKey).toBe(true);
    expect(box.props.onSubmit).toBeUndefined();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('a plain box passes no extra props', () => {
    render(
      <Box testID='box'>
        <RNText>x</RNText>
      </Box>
    );
    const box = screen.getByTestId('box');
    expect(box.props.onLayout).toBeUndefined();
    expect(box.props.onKeyDown).toBeUndefined();
    expect(box.props.style).toBeUndefined();
    expect(box.props.role).toBeUndefined();
  });
});

describe('Text', () => {
  it('takes ids, direction, dynamic style and heading elements', () => {
    render(
      <>
        <Text
          as='h3'
          testID='t'
          id='title'
          dir='rtl'
          title='ignored'
          dynamicStyle={{ color: 'red', fontSize: 20 }}
        >
          Title
        </Text>
        <Text as='del' aria-hidden testID='d'>
          old
        </Text>
        <Text testID='plain'>plain</Text>
      </>
    );
    const text = screen.getByTestId('t');
    expect(text.props.nativeID).toBe('title');
    expect(text.props.role).toBe('heading');
    expect(flat(text.props.style)).toEqual({
      writingDirection: 'rtl',
      color: 'red',
      fontSize: 20,
    });
    const del = screen
      .UNSAFE_getAllByType(RNText)
      .find(t => t.props.testID === 'd') as ReactTestInstance;
    expect(del.props.className).toContain('line-through');
    expect(del.props['aria-hidden']).toBe(true);
    const plain = screen.getByTestId('plain');
    expect(plain.props.style).toBeUndefined();
    expect(plain.props.onPress).toBeUndefined();
    expect(plain.props.accessibilityRole).toBeUndefined();
  });

  it('is an inline link: onClick, then the href unless prevented', () => {
    const open = jest.spyOn(Linking, 'openURL').mockResolvedValue(true);
    const onClick = jest.fn();
    const { rerender } = render(
      <Text>
        See{' '}
        <Text testID='link' href='https://x/docs' onClick={onClick}>
          the docs
        </Text>
      </Text>
    );
    const link = screen.getByTestId('link');
    expect(link.props.accessibilityRole).toBe('link');
    fireEvent.press(link);
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(open).toHaveBeenCalledWith('https://x/docs');
    rerender(
      <Text>
        <Text
          testID='link'
          href='https://x/docs'
          onClick={e => e.preventDefault()}
        >
          the docs
        </Text>
      </Text>
    );
    fireEvent.press(screen.getByTestId('link'));
    expect(open).toHaveBeenCalledTimes(1);
  });
});

describe('Input, TextArea, Checkbox', () => {
  it('Input ignores min and max, and readOnly stops editing without disabling', () => {
    render(
      <Input
        testID='i'
        type='number'
        min={1}
        max={9}
        readOnly
        required
        data={{ a: 1 }}
        value='3'
      />
    );
    const input = screen.getByTestId('i');
    expect(input.props.editable).toBe(false);
    expect(input.props.accessibilityState).toEqual({ disabled: false });
    expect(input.props.min).toBeUndefined();
    expect(input.props.max).toBeUndefined();
    expect(input.props.data).toBeUndefined();
    expect(input.props['aria-required']).toBe(true);
  });

  it('Input is editable and enabled by default, disabled when disabled', () => {
    const { rerender } = render(<Input testID='i' value='' />);
    expect(screen.getByTestId('i').props.editable).toBe(true);
    rerender(<Input testID='i' value='' disabled />);
    expect(screen.UNSAFE_getByType(TextInput).props.accessibilityState).toEqual(
      { disabled: true }
    );
  });

  it('TextArea takes rows and key presses as web events', () => {
    const onKeyDown = jest.fn();
    const onKeyPress = jest.fn();
    render(
      <TextArea
        testID='a'
        value='abc'
        onChange={() => {}}
        rows={3}
        name='body'
        required
        onKeyDown={onKeyDown}
        onKeyPress={onKeyPress}
      />
    );
    const area = screen.getByTestId('a');
    expect(area.props.numberOfLines).toBe(3);
    expect(area.props.name).toBeUndefined();
    fireEvent(area, 'keyPress', { nativeEvent: { key: 'Enter' } });
    expect(onKeyDown.mock.calls[0][0].key).toBe('Enter');
    expect(onKeyDown.mock.calls[0][0].target.value).toBe('abc');
    expect(onKeyPress).toHaveBeenCalledTimes(1);
  });

  it('TextArea keeps its default lines', () => {
    render(<TextArea testID='a' value='' onChange={() => {}} />);
    expect(screen.getByTestId('a').props.numberOfLines).toBe(4);
    expect(screen.getByTestId('a').props.onKeyPress).toBeUndefined();
  });

  it('Checkbox takes an id and ignores the web form props', () => {
    render(
      <Checkbox
        testID='c'
        id='done'
        name='done'
        value='yes'
        title='ignored'
        data={{ a: 1 }}
        aria-label='Done'
      />
    );
    const box = screen.getByTestId('c');
    expect(box.props.nativeID).toBe('done');
    expect(box.props.name).toBeUndefined();
    expect(box.props.value).toBeUndefined();
    expect(box.props.title).toBeUndefined();
    expect(box.props.data).toBeUndefined();
  });
});

describe('Select', () => {
  const tree = (
    <>
      <SelectTrigger aria-label='Country' id='country' testID='trigger'>
        <SelectValue placeholder='Any country' />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value='fr' testID='opt-fr' title='ignored'>
          France
        </SelectItem>
      </SelectContent>
    </>
  );

  it('reads the name, id, test id and placeholder off its trigger', () => {
    expect(triggerFromChildren(tree)).toEqual({
      label: 'Country',
      id: 'country',
      testID: 'trigger',
      disabled: undefined,
      placeholder: 'Any country',
    });
    render(<Select onValueChange={() => {}}>{tree}</Select>);
    const trigger = screen.getByTestId('trigger');
    expect(trigger.props.accessibilityLabel).toBe('Country');
    expect(trigger.props.nativeID).toBe('country');
    expect(screen.getByText('Any country')).toBeTruthy();
  });

  it('titles the option sheet with the name, and options carry test ids', () => {
    const onValueChange = jest.fn();
    render(<Select onValueChange={onValueChange}>{tree}</Select>);
    fireEvent.press(screen.getByTestId('trigger'));
    expect(screen.getAllByText('Country').length).toBeGreaterThan(0);
    fireEvent.press(screen.getByTestId('opt-fr'));
    expect(onValueChange).toHaveBeenCalledWith('fr');
  });

  it('falls back to the trigger title, and its own props win', () => {
    expect(
      triggerFromChildren(
        <SelectTrigger title='Sex'>
          <SelectValue />
        </SelectTrigger>
      ).label
    ).toBe('Sex');
    render(
      <Select aria-label='Mine' testID='own' placeholder='Pick'>
        {tree}
      </Select>
    );
    const trigger = screen.getByTestId('own');
    expect(trigger.props.accessibilityLabel).toBe('Mine');
    expect(screen.getByText('Pick')).toBeTruthy();
  });

  it('is unchanged without a trigger', () => {
    render(<Select options={[{ label: 'A', value: 'a' }]} />);
    expect(screen.getByText('Select...')).toBeTruthy();
    expect(screen.getByRole('combobox').props.accessibilityLabel).toBe(
      undefined
    );
  });
});

describe('ScrollArea, LevelSlider', () => {
  it('ScrollArea passes the tap handling and the name to its scroller', () => {
    render(
      <ScrollArea aria-label='Step' keyboardShouldPersistTaps='handled'>
        <RNText>x</RNText>
      </ScrollArea>
    );
    const scroller = screen.getByLabelText('Step');
    expect(scroller.props.keyboardShouldPersistTaps).toBe('handled');
  });

  it('LevelSlider takes an id and the value in words', () => {
    render(
      <LevelSlider
        label='Likeness'
        id='likeness'
        aria-valuetext='Close'
        value={0.5}
        onChange={() => {}}
      />
    );
    const slider = screen.getByLabelText('Likeness');
    expect(slider.props.nativeID).toBe('likeness');
    expect(slider.props.accessibilityValue).toEqual({ text: 'Close' });
  });

  it('LevelSlider sets no value text by default', () => {
    render(<LevelSlider label='Likeness' value={0.5} onChange={() => {}} />);
    expect(
      screen.getByLabelText('Likeness').props.accessibilityValue
    ).toBeUndefined();
  });
});

describe('Image', () => {
  it('places a covering image against an edge', () => {
    // A 100x200 portrait in a 100x100 box: scaled 1x, 100 spare rows.
    expect(
      coverPlacement(
        { width: 100, height: 100 },
        { width: 100, height: 200 },
        'top'
      )
    ).toEqual({ width: 100, height: 200, left: 0, top: 0 });
    expect(
      coverPlacement(
        { width: 100, height: 100 },
        { width: 100, height: 200 },
        'bottom'
      )
    ).toEqual({ width: 100, height: 200, left: 0, top: -100 });
    // A 400x100 landscape in a 100x100 box: scaled to 400x100.
    expect(
      coverPlacement(
        { width: 100, height: 100 },
        { width: 400, height: 100 },
        'left'
      )
    ).toEqual({ width: 400, height: 100, left: 0, top: 0 });
    expect(
      coverPlacement(
        { width: 100, height: 100 },
        { width: 400, height: 100 },
        'right'
      )
    ).toEqual({ width: 400, height: 100, left: -300, top: 0 });
    expect(
      coverPlacement({ width: 0, height: 100 }, { width: 1, height: 1 }, 'top')
    ).toBeUndefined();
  });

  it('pins the image to the top once laid out and loaded', () => {
    render(
      <Image src='https://x/a.png' alt='a' objectPosition='top' testID='box' />
    );
    const image = () => screen.getByLabelText('a');
    expect(flat(image().props.style)).toEqual({
      width: '100%',
      height: '100%',
    });
    fireEvent(screen.getByTestId('box'), 'layout', {
      nativeEvent: { layout: { x: 0, y: 0, width: 64, height: 80 } },
    });
    fireEvent(image(), 'load', {
      nativeEvent: { source: { width: 640, height: 1600 } },
    });
    expect(flat(image().props.style)).toEqual({
      position: 'absolute',
      width: 64,
      height: 160,
      left: 0,
      top: 0,
    });
  });

  it('is centred as before without a position', () => {
    render(<Image src='https://x/a.png' alt='a' testID='box' title='t' />);
    expect(screen.getByTestId('box').props.onLayout).toBeUndefined();
    fireEvent(screen.getByLabelText('a'), 'load', {
      nativeEvent: { source: { width: 640, height: 1600 } },
    });
    expect(flat(screen.getByLabelText('a').props.style)).toEqual({
      width: '100%',
      height: '100%',
    });
  });
});

describe('LazyFlatList', () => {
  const common = {
    items: ['a', 'b', 'c'],
    keyExtractor: (item: string) => item,
    renderItem: (item: string) => <RNText>{item}</RNText>,
  };

  it('spaces the rows and columns of a grid', () => {
    render(<LazyFlatList {...common} numColumns={3} gap={6} />);
    const list = screen.UNSAFE_getByType(FlatList);
    expect(list.props.numColumns).toBe(3);
    expect(list.props.columnWrapperStyle).toEqual({ gap: 6, marginBottom: 6 });
  });

  it('has no column wrapper for a single column, and takes paddings', () => {
    render(
      <LazyFlatList
        {...common}
        gap={6}
        contentContainerStyle={{ paddingBottom: 34, flexGrow: 1 }}
      />
    );
    const list = screen.UNSAFE_getByType(FlatList);
    expect(list.props.columnWrapperStyle).toBeUndefined();
    expect(list.props.contentContainerStyle).toEqual({
      paddingBottom: 34,
      flexGrow: 1,
    });
  });
});

describe('RadioGroup', () => {
  const Group = ({
    value,
    onChange,
    disabled,
  }: {
    value: string;
    onChange: (value: string) => void;
    disabled?: boolean;
  }) => (
    <RadioGroup
      label='Select a hairstyle'
      hideLabel
      value={value}
      onChange={onChange}
      disabled={disabled}
      className='flex-row'
    >
      <Radio value='bob' label='Bob' testID='bob'>
        <RNText>Bob picture</RNText>
      </Radio>
      <Radio value='afro' label='Afro' testID='afro'>
        <RNText>Afro picture</RNText>
      </Radio>
      <Radio value='bun' label='Bun' testID='bun' disabled>
        <RNText>Bun picture</RNText>
      </Radio>
    </RadioGroup>
  );

  it('is a named radiogroup of radios with the checked state', () => {
    render(<Group value='afro' onChange={() => {}} />);
    const group = screen.UNSAFE_getByProps({
      accessibilityRole: 'radiogroup',
    });
    expect(group.props.accessibilityLabel).toBe('Select a hairstyle');
    expect(group.props.className).toBe('flex-row');
    expect(screen.queryByText('Select a hairstyle')).toBeNull();
    const radios = screen.getAllByRole('radio');
    expect(radios.map(r => r.props.accessibilityState.checked)).toEqual([
      false,
      true,
      false,
    ]);
    expect(screen.getByRole('radio', { name: 'Bob' })).toBeTruthy();
    expect(screen.getByTestId('bun').props.accessibilityState.disabled).toBe(
      true
    );
  });

  it('chooses on a press, by touch and by assistive technology', () => {
    const onChange = jest.fn();
    render(<Group value='afro' onChange={onChange} />);
    fireEvent.press(screen.getByTestId('bob'));
    expect(onChange).toHaveBeenCalledWith('bob');
    fireEvent(screen.getByTestId('bob'), 'accessibilityTap');
    expect(onChange).toHaveBeenCalledTimes(2);
    fireEvent.press(screen.getByTestId('bun'));
    expect(onChange).toHaveBeenCalledTimes(2);
  });

  it('does nothing while the group is disabled', () => {
    const onChange = jest.fn();
    render(<Group value='afro' onChange={onChange} disabled />);
    fireEvent.press(screen.getByTestId('bob'));
    expect(onChange).not.toHaveBeenCalled();
  });

  it('draws option rows from options, with the label shown', () => {
    const onChange = jest.fn();
    render(
      <RadioGroup
        label='Plan'
        required
        value='free'
        onChange={onChange}
        errorMessage='Pick one'
        options={[
          { value: 'free', label: 'Free', description: 'Basic' },
          { value: 'pro', label: 'Pro' },
        ]}
      />
    );
    expect(screen.getByText(/Plan/)).toBeTruthy();
    expect(screen.getByText('Basic')).toBeTruthy();
    expect(screen.getByText('Pick one')).toBeTruthy();
    fireEvent.press(screen.getByRole('radio', { name: 'Pro' }));
    expect(onChange).toHaveBeenCalledWith('pro');
  });

  it('refuses a Radio outside a group', () => {
    jest.spyOn(console, 'error').mockImplementation(() => {});
    expect(() =>
      render(
        <Radio value='a'>
          <View />
        </Radio>
      )
    ).toThrow(/RadioGroup/);
  });
});

describe('ActionMenu', () => {
  const items = (edit = jest.fn(), remove = jest.fn()) => [
    { label: 'Edit', onClick: edit },
    { label: 'Delete', onClick: remove, destructive: true },
    { label: 'Archive', onClick: jest.fn(), disabled: true },
  ];

  it('shows nothing while closed, and the system alert when opened', () => {
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    const onClose = jest.fn();
    const { rerender } = render(
      <ActionMenu open={false} onClose={onClose} title='W3' items={items()} />
    );
    expect(alert).not.toHaveBeenCalled();
    rerender(
      <ActionMenu
        open
        onClose={onClose}
        title='W3'
        items={items()}
        cancelLabel='Never mind'
      />
    );
    expect(alert).toHaveBeenCalledTimes(1);
    const [title, message, buttons, options] = alert.mock.calls[0];
    expect(title).toBe('W3');
    expect(message).toBeUndefined();
    expect(buttons?.map(b => [b.text, b.style])).toEqual([
      ['Edit', undefined],
      ['Delete', 'destructive'],
      ['Never mind', 'cancel'],
    ]);
    expect(options?.cancelable).toBe(true);
    // Not shown again by a re-render while it stays open.
    rerender(<ActionMenu open onClose={onClose} title='W3' items={items()} />);
    expect(alert).toHaveBeenCalledTimes(1);
  });

  it('closes, then runs the chosen action; Cancel only closes', () => {
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    const order: string[] = [];
    const onClose = jest.fn(() => order.push('close'));
    const remove = jest.fn(() => order.push('remove'));
    render(
      <ActionMenu open onClose={onClose} items={items(jest.fn(), remove)} />
    );
    const buttons = alert.mock.calls[0][2] ?? [];
    expect(alert.mock.calls[0][0]).toBe('');
    buttons[1].onPress?.();
    expect(order).toEqual(['close', 'remove']);
    buttons[2].onPress?.();
    expect(order).toEqual(['close', 'remove', 'close']);
    alert.mock.calls[0][3]?.onDismiss?.();
    expect(onClose).toHaveBeenCalledTimes(3);
  });
});
