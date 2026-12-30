/**
 * The third round of props and components shared with the web package: what
 * each does on React Native, and that a web-only prop is accepted and not
 * handed to a native view.
 */
import React from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import {
  Alert,
  Image as RNImage,
  PixelRatio,
  Text as RNText,
  TextInput,
  View,
} from 'react-native';

jest.mock('../lib/platform-services', () => ({
  ...jest.requireActual('../lib/platform-services'),
  copyText: jest.fn(),
}));

import { copyText } from '../lib/platform-services';
import {
  dynamicTextStyle,
  dynamicViewStyle,
  type ElementHandle,
  type InputHandle,
} from '../lib/element-props';
import { getPixelRatio, useWindowSize } from '../lib/window-size';
import {
  canCropImage,
  cropImageTiles,
  setImageServices,
} from '../lib/image-services';
import { setFileServices, type PickedFile } from '../lib/file-services';
import { Box } from '../ui/Box';
import { Text } from '../ui/Text';
import { Pressable } from '../ui/Pressable';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { TextArea } from '../ui/TextArea';
import { Checkbox } from '../ui/Checkbox';
import { ScrollArea } from '../ui/ScrollArea';
import { ActionMenu } from '../ui/ActionMenu';
import { Image } from '../ui/Image';
import { CodeBlock } from '../ui/CodeBlock';
import { PersistentFileInput } from '../ui/PersistentFileInput';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../ui/Select';

const copy = copyText as jest.MockedFunction<typeof copyText>;

afterEach(() => {
  jest.restoreAllMocks();
  jest.clearAllMocks();
  setFileServices({ saveFile: undefined, pickFile: undefined });
  setImageServices({ cropImageTiles: undefined });
});

/** Every native view answers a measure with this window box. */
const measureAs = (x: number, y: number, width: number, height: number) =>
  jest
    .spyOn(View.prototype, 'measureInWindow')
    .mockImplementation(callback => callback(x, y, width, height));

/** Lets the promises a handler started settle. */
const settle = () => act(async () => {});

describe('DynamicStyle', () => {
  it('a text takes the font keys, and a line height in points', () => {
    const font = {
      fontFamily: 'Courier Prime',
      fontWeight: 700,
      fontStyle: 'italic',
      textDecorationLine: 'underline line-through',
      textDecorationStyle: 'dotted',
    } as const;
    expect(dynamicTextStyle({ ...font, lineHeight: 20 })).toEqual({
      ...font,
      lineHeight: 20,
    });
    expect(dynamicTextStyle({ ...font, lineHeight: '18px' })).toEqual({
      ...font,
      lineHeight: 18,
    });
    expect(dynamicTextStyle({ lineHeight: ' 18.5 ' })).toEqual({
      lineHeight: 18.5,
    });
    // A CSS unit React Native has no word for: no line height at all.
    expect(dynamicTextStyle({ color: 'red', lineHeight: '0.2in' })).toEqual({
      color: 'red',
    });
    expect(dynamicTextStyle({ lineHeight: '1.5em' })).toEqual({});
    expect(dynamicTextStyle(undefined)).toBeUndefined();
  });

  it('a view drops the text keys and keeps edges and position', () => {
    expect(
      dynamicViewStyle({
        color: 'red',
        fontSize: 12,
        lineHeight: '18px',
        fontFamily: 'X',
        fontWeight: 'bold',
        fontStyle: 'italic',
        textDecorationLine: 'underline',
        textDecorationStyle: 'solid',
        borderTopColor: '#111111',
        borderRightColor: '#222222',
        borderBottomColor: '#333333',
        borderLeftColor: '#444444',
        position: 'absolute',
        left: 4,
      })
    ).toEqual({
      borderTopColor: '#111111',
      borderRightColor: '#222222',
      borderBottomColor: '#333333',
      borderLeftColor: '#444444',
      position: 'absolute',
      left: 4,
    });
    expect(dynamicViewStyle(undefined)).toBeUndefined();
  });
});

describe('Box', () => {
  it('hands out a handle: focus, blur, measure, and a scroll that does nothing', async () => {
    const focus = jest.spyOn(View.prototype, 'focus');
    const blur = jest.spyOn(View.prototype, 'blur');
    measureAs(10, 20, 300, 40);
    const handle = React.createRef<ElementHandle>();
    render(
      <Box handle={handle} testID='box'>
        <RNText>x</RNText>
      </Box>
    );
    handle.current?.focus();
    expect(focus).toHaveBeenCalledTimes(1);
    handle.current?.blur();
    expect(blur).toHaveBeenCalledTimes(1);
    expect(handle.current?.scrollIntoView()).toBeUndefined();
    await expect(handle.current?.measure()).resolves.toEqual({
      x: 10,
      y: 20,
      width: 300,
      height: 40,
    });
    // `handle` is the box's own: not a prop of the view.
    expect(screen.getByTestId('box').props.handle).toBeUndefined();
  });

  it('takes a callback ref as its handle, cleared on unmount', () => {
    const seen: (ElementHandle | null)[] = [];
    const { unmount } = render(
      <Box handle={value => void seen.push(value)}>
        <RNText>x</RNText>
      </Box>
    );
    expect(typeof seen[0]?.focus).toBe('function');
    unmount();
    expect(seen[seen.length - 1]).toBeNull();
  });

  it('is focusable from tabIndex 0 up, and not below', () => {
    const { rerender } = render(
      <Box testID='box' tabIndex={0}>
        <RNText>x</RNText>
      </Box>
    );
    expect(screen.getByTestId('box').props.focusable).toBe(true);
    expect(screen.getByTestId('box').props.tabIndex).toBeUndefined();
    rerender(
      <Box testID='box' tabIndex={-1}>
        <RNText>x</RNText>
      </Box>
    );
    expect(screen.getByTestId('box').props.focusable).toBe(false);
    rerender(
      <Box testID='box'>
        <RNText>x</RNText>
      </Box>
    );
    expect(screen.getByTestId('box').props).not.toHaveProperty('focusable');
  });

  it('announces a listbox as a list and a search as the search role', () => {
    render(
      <>
        <Box testID='list' role='listbox'>
          <Box testID='option' role='option'>
            <RNText>a</RNText>
          </Box>
        </Box>
        <Box testID='search' role='search'>
          <RNText>b</RNText>
        </Box>
      </>
    );
    expect(screen.getByTestId('list').props.role).toBe('list');
    expect(screen.getByTestId('option').props.role).toBe('option');
    const search = screen.getByTestId('search');
    expect(search.props.role).toBeUndefined();
    expect(search.props.accessibilityRole).toBe('search');
  });

  it('accepts the inline elements and stays a plain view', () => {
    for (const as of ['strong', 'em', 'code', 'pre', 'small'] as const) {
      const { unmount } = render(
        <Box as={as} testID='box'>
          <RNText>x</RNText>
        </Box>
      );
      const box = screen.getByTestId('box');
      expect(box.props.as).toBeUndefined();
      expect(box.props.role).toBeUndefined();
      expect(box.props.onPress).toBeUndefined();
      unmount();
    }
  });

  it('reports a press as a point in its own measured box', async () => {
    measureAs(100, 200, 300, 40);
    const onPressAt = jest.fn();
    const onClick = jest.fn();
    render(
      <Box testID='box' onClick={onClick} onPressAt={onPressAt}>
        <RNText>x</RNText>
      </Box>
    );
    const box = screen.getByTestId('box');
    fireEvent.press(box, {
      nativeEvent: { pageX: 130, pageY: 215, locationX: 3, locationY: 4 },
      target: 7,
      currentTarget: 7,
    });
    await settle();
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(onPressAt).toHaveBeenCalledWith({
      x: 30,
      y: 15,
      width: 300,
      height: 40,
      clientX: 130,
      clientY: 215,
      self: true,
    });
    // On something inside the box: not on the box itself.
    fireEvent.press(box, {
      nativeEvent: { pageX: 130, pageY: 215 },
      target: 9,
      currentTarget: 7,
    });
    await settle();
    expect(onPressAt.mock.calls[1][0].self).toBe(false);
  });

  it('falls back to the touch offset when the box cannot be measured', async () => {
    // The mocked view's measure never answers with a box.
    jest.spyOn(View.prototype, 'measureInWindow').mockImplementation(function (
      this: unknown
    ) {
      throw new Error('not mounted');
    });
    const onPressAt = jest.fn();
    render(
      <Box testID='box' onPressAt={onPressAt}>
        <RNText>x</RNText>
      </Box>
    );
    // Pressable without `onClick`: `onPressAt` alone makes the box one.
    fireEvent.press(screen.getByTestId('box'), {
      nativeEvent: { pageX: 50, pageY: 60, locationX: 5, locationY: 6 },
    });
    await settle();
    expect(onPressAt).toHaveBeenCalledWith({
      x: 5,
      y: 6,
      width: 0,
      height: 0,
      clientX: 50,
      clientY: 60,
      self: true,
    });
  });

  it('reports hover where the platform has a pointer', () => {
    const onHoverChange = jest.fn();
    render(
      <Box testID='box' onHoverChange={onHoverChange}>
        <RNText>x</RNText>
      </Box>
    );
    const box = screen.getByTestId('box');
    box.props.onMouseEnter();
    expect(onHoverChange).toHaveBeenLastCalledWith(true);
    box.props.onMouseLeave();
    expect(onHoverChange).toHaveBeenLastCalledWith(false);
    expect(box.props.onHoverChange).toBeUndefined();
  });
});

describe('Text', () => {
  it('a bare text has no size, weight or colour of its own', () => {
    render(
      <Text bare testID='t' className='italic'>
        x
      </Text>
    );
    expect(screen.getByTestId('t').props.className).toBe('italic');
    expect(screen.getByTestId('t').props.bare).toBeUndefined();
  });

  it('a bare text keeps what it states', () => {
    render(
      <>
        <Text testID='plain'>x</Text>
        <Text bare testID='bare' size='lg' weight='bold' color='muted'>
          x
        </Text>
        <Text testID='styled' size='lg' weight='bold' color='muted'>
          x
        </Text>
      </>
    );
    expect(screen.getByTestId('plain').props.className).toMatch(
      /text-foreground/
    );
    expect(screen.getByTestId('bare').props.className).toBe(
      screen.getByTestId('styled').props.className
    );
    expect(screen.getByTestId('bare').props.className).toMatch(
      /text-muted-foreground/
    );
  });
});

describe('Pressable', () => {
  it('extends its touch area by hitSlop', () => {
    render(<Pressable testID='p' hitSlop={12} onClick={() => {}} />);
    expect(screen.getByTestId('p').props.hitSlop).toBe(12);
  });

  it('reports hover', () => {
    const onHoverChange = jest.fn();
    render(<Pressable testID='p' onHoverChange={onHoverChange} />);
    // The package's Pressable hands the callbacks to React Native's.
    const pressable = screen
      .UNSAFE_getAllByProps({ testID: 'p' })
      .find(instance => typeof instance.props.onHoverIn === 'function') as {
      props: { onHoverIn(): void; onHoverOut(): void };
    };
    pressable.props.onHoverIn();
    expect(onHoverChange).toHaveBeenLastCalledWith(true);
    pressable.props.onHoverOut();
    expect(onHoverChange).toHaveBeenLastCalledWith(false);
  });

  it('dims when disabled unless told not to', () => {
    const { rerender } = render(<Pressable testID='p' disabled />);
    expect(screen.getByTestId('p').props.className).toMatch(/opacity-50/);
    rerender(<Pressable testID='p' disabled dimDisabled={false} />);
    expect(screen.getByTestId('p').props.className).not.toMatch(/opacity-50/);
    expect(screen.getByTestId('p').props.accessibilityState.disabled).toBe(
      true
    );
  });

  it('calls onDoubleClick on the second click of a desktop press', () => {
    const onDoubleClick = jest.fn();
    const onClick = jest.fn();
    render(
      <Pressable testID='p' onClick={onClick} onDoubleClick={onDoubleClick} />
    );
    const pressable = screen.getByTestId('p');
    fireEvent.press(pressable, { nativeEvent: { clickCount: 1 } });
    expect(onDoubleClick).not.toHaveBeenCalled();
    fireEvent.press(pressable, { nativeEvent: { clickCount: 2 } });
    expect(onDoubleClick).toHaveBeenCalledTimes(1);
    // A touch has no click count.
    fireEvent.press(pressable, { nativeEvent: {} });
    expect(onDoubleClick).toHaveBeenCalledTimes(1);
    expect(onClick).toHaveBeenCalledTimes(3);
  });
});

describe('Button', () => {
  it('accepts a download file name without passing it on', () => {
    render(
      <Button testID='b' href='https://example.com/a.pdf' download='a.pdf'>
        Save
      </Button>
    );
    expect(screen.getByTestId('b').props.download).toBeUndefined();
  });
});

describe('Input', () => {
  it('hands out a handle that focuses, blurs and selects all the text', () => {
    const focus = jest.spyOn(TextInput.prototype, 'focus');
    const blur = jest.spyOn(TextInput.prototype, 'blur');
    const setNativeProps = jest.spyOn(TextInput.prototype, 'setNativeProps');
    const handle = React.createRef<InputHandle>();
    const ref = React.createRef<TextInput>();
    render(<Input ref={ref} handle={handle} testID='i' value='hello' />);
    // `ref` is still the native field.
    expect(ref.current).toBeInstanceOf(TextInput);
    handle.current?.focus();
    expect(focus).toHaveBeenCalledTimes(1);
    handle.current?.blur();
    expect(blur).toHaveBeenCalledTimes(1);
    handle.current?.select();
    expect(focus).toHaveBeenCalledTimes(2);
    expect(setNativeProps).toHaveBeenCalledWith({
      selection: { start: 0, end: 5 },
    });
    expect(screen.getByTestId('i').props.handle).toBeUndefined();
  });

  it('selects through setSelection where the field has it', () => {
    const setSelection = jest.fn();
    (TextInput.prototype as unknown as Record<string, unknown>).setSelection =
      setSelection;
    try {
      const handle = React.createRef<InputHandle>();
      const { rerender } = render(<Input handle={handle} value='ab' />);
      // The text as of the latest render.
      rerender(<Input handle={handle} value='abcd' />);
      handle.current?.select();
      expect(setSelection).toHaveBeenCalledWith(0, 4);
    } finally {
      delete (TextInput.prototype as unknown as Record<string, unknown>)
        .setSelection;
    }
  });

  it('selects its text on focus with selectOnFocus', () => {
    const { rerender } = render(<Input testID='i' value='' selectOnFocus />);
    expect(screen.getByTestId('i').props.selectTextOnFocus).toBe(true);
    rerender(<Input testID='i' value='' />);
    expect(screen.getByTestId('i').props).not.toHaveProperty(
      'selectTextOnFocus'
    );
  });

  it('has no look of its own when unstyled', () => {
    const { rerender } = render(
      <Input testID='i' value='' className='flex-1' unstyled error disabled />
    );
    expect(screen.getByTestId('i').props.className).toBe('flex-1');
    fireEvent(screen.getByTestId('i'), 'focus', { nativeEvent: {} });
    expect(screen.getByTestId('i').props.className).toBe('flex-1');
    // The same field with its look: the state colours are back.
    rerender(<Input testID='i' value='' className='flex-1' error disabled />);
    expect(screen.getByTestId('i').props.className).toMatch(/flex-1/);
    expect(screen.getByTestId('i').props.className).toMatch(/opacity-50/);
  });

  it('marks an invalid value, in words and in colour', () => {
    const { rerender } = render(<Input testID='i' value='' aria-invalid />);
    expect(screen.getByTestId('i').props['aria-invalid']).toBe(true);
    expect(screen.getByTestId('i').props.className).toMatch(
      /bg-destructive\/10/
    );
    rerender(<Input testID='i' value='' aria-invalid={false} />);
    expect(screen.getByTestId('i').props['aria-invalid']).toBe(false);
    expect(screen.getByTestId('i').props.className).not.toMatch(
      /bg-destructive\/10/
    );
  });

  it('accepts the web-only props without passing them to the field', () => {
    const onDoubleClick = jest.fn();
    render(
      <Input
        testID='i'
        value=''
        step='any'
        title='tip'
        stopPressPropagation
        onDoubleClick={onDoubleClick}
      />
    );
    const input = screen.getByTestId('i');
    for (const name of [
      'step',
      'title',
      'stopPressPropagation',
      'onDoubleClick',
      'unstyled',
      'selectOnFocus',
    ]) {
      expect(input.props).not.toHaveProperty(name);
    }
    expect(onDoubleClick).not.toHaveBeenCalled();
  });
});

describe('TextArea', () => {
  it('is the bare field when unstyled: no wrapper, no count, its classes on the field', () => {
    render(
      <TextArea
        testID='a'
        value='abc'
        onChange={() => {}}
        unstyled
        showCount
        maxLength={10}
        className='min-h-10'
        title='tip'
        stopPressPropagation
      />
    );
    const tree = screen.toJSON() as { type: string; props: object };
    expect(tree.type).toBe('TextInput');
    const area = screen.getByTestId('a');
    expect(area.props.className).toBe('min-h-10');
    expect(area.props.multiline).toBe(true);
    expect(screen.queryByText(/3/)).toBeNull();
    for (const name of ['title', 'stopPressPropagation', 'unstyled']) {
      expect(area.props).not.toHaveProperty(name);
    }
  });

  it('keeps its wrapper and look otherwise', () => {
    render(
      <TextArea testID='a' value='abc' onChange={() => {}} className='mt-2' />
    );
    const tree = screen.toJSON() as {
      type: string;
      props: { className: string };
    };
    expect(tree.type).toBe('View');
    expect(tree.props.className).toMatch(/mt-2/);
    expect(screen.getByTestId('a').props.className).toMatch(/border-input/);
  });

  it('hands out a handle, selects on focus and names the action key', () => {
    const focus = jest.spyOn(TextInput.prototype, 'focus');
    const blur = jest.spyOn(TextInput.prototype, 'blur');
    const setNativeProps = jest.spyOn(TextInput.prototype, 'setNativeProps');
    const handle = React.createRef<InputHandle>();
    const onBlur = jest.fn();
    render(
      <TextArea
        testID='a'
        value='hello!'
        onChange={() => {}}
        handle={handle}
        selectOnFocus
        enterKeyHint='done'
        onBlur={onBlur}
      />
    );
    const area = screen.getByTestId('a');
    expect(area.props.selectTextOnFocus).toBe(true);
    expect(area.props.enterKeyHint).toBe('done');
    handle.current?.select();
    expect(focus).toHaveBeenCalledTimes(1);
    expect(setNativeProps).toHaveBeenCalledWith({
      selection: { start: 0, end: 6 },
    });
    handle.current?.blur();
    expect(blur).toHaveBeenCalledTimes(1);
    handle.current?.focus();
    expect(focus).toHaveBeenCalledTimes(2);
    fireEvent(area, 'blur', { nativeEvent: {} });
    expect(onBlur).toHaveBeenCalledTimes(1);
  });
});

describe('Checkbox, Select, ScrollArea, ActionMenu', () => {
  it('Checkbox draws the same box with `native`', () => {
    const onChange = jest.fn();
    render(
      <>
        <Checkbox testID='plain' label='Done' />
        <Checkbox testID='native' label='Done' native onChange={onChange} />
      </>
    );
    const plain = screen.getByTestId('plain');
    const native = screen.getByTestId('native');
    expect(native.props.native).toBeUndefined();
    expect(native.props.className).toBe(plain.props.className);
    fireEvent.press(native);
    expect(onChange).toHaveBeenCalledWith(true);
  });

  it('Select parts accept the web-only props and never call them', () => {
    const onKeyDown = jest.fn();
    const onCloseAutoFocus = jest.fn();
    const onValueChange = jest.fn();
    render(
      <Select onValueChange={onValueChange}>
        <SelectTrigger testID='trigger' aria-invalid onKeyDown={onKeyDown}>
          <SelectValue placeholder='Any' />
        </SelectTrigger>
        <SelectContent onCloseAutoFocus={onCloseAutoFocus}>
          <SelectItem value='fr' testID='opt-fr'>
            France
          </SelectItem>
        </SelectContent>
      </Select>
    );
    fireEvent.press(screen.getByTestId('trigger'));
    fireEvent.press(screen.getByTestId('opt-fr'));
    expect(onValueChange).toHaveBeenCalledWith('fr');
    expect(onKeyDown).not.toHaveBeenCalled();
    expect(onCloseAutoFocus).not.toHaveBeenCalled();
  });

  it('ScrollArea carries its test id on the outer box', () => {
    render(
      <ScrollArea testID='area' className='h-10'>
        <RNText>x</RNText>
      </ScrollArea>
    );
    expect(screen.getByTestId('area').props.className).toMatch(/h-10/);
    expect(screen.getByText('x')).toBeTruthy();
  });

  it('ActionMenu ignores the anchor and the test ids: the system sheet as before', () => {
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    const edit = jest.fn();
    const onClose = jest.fn();
    render(
      <ActionMenu
        open
        onClose={onClose}
        title='Scene 4'
        anchor={{ x: 10, y: 20 }}
        testID='menu'
        items={[{ label: 'Edit', onClick: edit, testID: 'menu-edit' }]}
      />
    );
    expect(alert).toHaveBeenCalledTimes(1);
    const [title, , buttons] = alert.mock.calls[0];
    expect(title).toBe('Scene 4');
    expect(buttons?.map(button => button.text)).toEqual(['Edit', 'Cancel']);
    expect(buttons?.[0]).not.toHaveProperty('testID');
    buttons?.[0].onPress?.();
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(edit).toHaveBeenCalledTimes(1);
    expect(screen.toJSON()).toBeNull();
  });
});

describe('Image', () => {
  const picture = () => screen.UNSAFE_getByType(RNImage);

  it('is announced as an image when it has a description', () => {
    render(<Image src='https://example.com/a.png' alt='A board' />);
    expect(picture().props).toMatchObject({
      accessible: true,
      accessibilityLabel: 'A board',
      role: 'img',
      accessibilityRole: 'image',
    });
    // The fade is the platform's unless stated.
    expect(picture().props).not.toHaveProperty('fadeDuration');
  });

  it('is not announced when decorative, and shows at once with no fade', () => {
    render(<Image src='https://example.com/a.png' alt='' fadeDuration={0} />);
    expect(picture().props.accessible).toBe(false);
    expect(picture().props.role).toBeUndefined();
    expect(picture().props.accessibilityRole).toBeUndefined();
    expect(picture().props.fadeDuration).toBe(0);
  });
});

describe('PersistentFileInput', () => {
  const file = (name: string): PickedFile => ({
    name,
    mime: 'text/plain',
    size: 1,
    bytes: async () => new Uint8Array([1]),
    text: async () => 'x',
  });
  const opened = () => {
    const seen: ((() => void) | undefined)[] = [];
    const children = (open: (() => void) | undefined) => {
      seen.push(open);
      return <RNText>Import</RNText>;
    };
    return { seen, children, last: () => seen[seen.length - 1] };
  };

  it('has no chooser without a registered picker, and renders the control alone', () => {
    const { children, last } = opened();
    render(
      <PersistentFileInput onFiles={jest.fn()} testID='import-file'>
        {children}
      </PersistentFileInput>
    );
    expect(last()).toBeUndefined();
    expect(screen.getByText('Import')).toBeTruthy();
    expect(screen.queryByTestId('import-file')).toBeNull();
    expect((screen.toJSON() as { type: string }).type).toBe('Text');
  });

  it('opens the registered picker and hands over what was chosen', async () => {
    const pickFile = jest.fn().mockResolvedValue([file('a.fdx')]);
    setFileServices({ pickFile });
    const onFiles = jest.fn();
    const { children, last } = opened();
    render(
      <PersistentFileInput accept='.fdx,.fountain' multiple onFiles={onFiles}>
        {children}
      </PersistentFileInput>
    );
    last()?.();
    await settle();
    expect(pickFile).toHaveBeenCalledWith({
      accept: '.fdx,.fountain',
      multiple: true,
    });
    expect(onFiles).toHaveBeenCalledTimes(1);
    expect(onFiles.mock.calls[0][0][0].name).toBe('a.fdx');
  });

  it('reports nothing when the user cancels or the picker fails', async () => {
    const pickFile = jest
      .fn()
      .mockResolvedValueOnce([])
      .mockRejectedValueOnce(new Error('denied'));
    setFileServices({ pickFile });
    const onFiles = jest.fn();
    const { children, last } = opened();
    render(
      <PersistentFileInput onFiles={onFiles}>{children}</PersistentFileInput>
    );
    last()?.();
    await settle();
    last()?.();
    await settle();
    expect(pickFile).toHaveBeenCalledTimes(2);
    expect(pickFile).toHaveBeenLastCalledWith({
      accept: undefined,
      multiple: false,
    });
    expect(onFiles).not.toHaveBeenCalled();
  });

  it('has no chooser while disabled', () => {
    setFileServices({ pickFile: jest.fn() });
    const { children, last } = opened();
    render(
      <PersistentFileInput onFiles={jest.fn()} disabled>
        {children}
      </PersistentFileInput>
    );
    expect(last()).toBeUndefined();
  });
});

describe('window size and pixel ratio', () => {
  it('useWindowSize is the window as React Native reports it', () => {
    const Probe = () => {
      const { width, height } = useWindowSize();
      return <RNText testID='size'>{`${width}x${height}`}</RNText>;
    };
    jest
      .spyOn(jest.requireActual('react-native'), 'useWindowDimensions')
      .mockReturnValue({ width: 390, height: 844, scale: 3, fontScale: 1 });
    render(<Probe />);
    expect(screen.getByTestId('size').props.children).toBe('390x844');
  });

  it('getPixelRatio is the screen density', () => {
    jest.spyOn(PixelRatio, 'get').mockReturnValue(3);
    expect(getPixelRatio()).toBe(3);
  });
});

describe('image services', () => {
  it('cannot cut an image until the app registers how', async () => {
    expect(canCropImage()).toBe(false);
    await expect(
      cropImageTiles(new Uint8Array([1]), { columns: 4, rows: 4 })
    ).rejects.toThrow(/setImageServices/);
  });

  it('cuts through the registered implementation', async () => {
    const custom = jest.fn().mockResolvedValue(['data:a', 'data:b']);
    setImageServices({ cropImageTiles: custom });
    expect(canCropImage()).toBe(true);
    const bytes = new Uint8Array([1, 2]);
    await expect(
      cropImageTiles(bytes, { columns: 2, rows: 1, mime: 'image/jpeg' })
    ).resolves.toEqual(['data:a', 'data:b']);
    expect(custom).toHaveBeenCalledWith(bytes, {
      columns: 2,
      rows: 1,
      mime: 'image/jpeg',
    });
    setImageServices({ cropImageTiles: undefined });
    expect(canCropImage()).toBe(false);
  });
});

describe('CodeBlock', () => {
  it('shows the code under a header with the title and a copy button', () => {
    render(<CodeBlock testID='code' code={'a\n  b'} title='Install' />);
    expect(screen.getByText('Install')).toBeTruthy();
    expect(screen.getByText('a\n  b').props.selectable).toBe(true);
    expect(screen.getByTestId('code')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Copy code' }).props.testID).toBe(
      'code-copy'
    );
  });

  it('titles the header after the language by default', () => {
    const { rerender } = render(<CodeBlock code='x' language='bash' />);
    expect(screen.getByText('bash code')).toBeTruthy();
    rerender(<CodeBlock code='x' />);
    expect(screen.getByText('text code')).toBeTruthy();
  });

  it('copies the code, says so for two seconds, and tells the caller', async () => {
    jest.useFakeTimers();
    try {
      copy.mockResolvedValue(undefined);
      const onCopy = jest.fn();
      render(
        <CodeBlock
          testID='code'
          code='bun add x'
          copyLabel='Copy it'
          onCopy={onCopy}
        />
      );
      const button = screen.getByRole('button', { name: 'Copy it' });
      expect(screen.getByText('⧉')).toBeTruthy();
      fireEvent.press(button);
      await settle();
      expect(copy).toHaveBeenCalledWith('bun add x');
      expect(onCopy).toHaveBeenCalledTimes(1);
      expect(screen.getByText('✓')).toBeTruthy();
      act(() => {
        jest.advanceTimersByTime(2000);
      });
      expect(screen.getByText('⧉')).toBeTruthy();
      // By assistive technology too.
      screen.getByTestId('code-copy').props.onAccessibilityTap();
      await settle();
      expect(copy).toHaveBeenCalledTimes(2);
    } finally {
      jest.useRealTimers();
    }
  });

  it('stays as it is when there is no clipboard', async () => {
    copy.mockRejectedValue(new Error('no clipboard'));
    const onCopy = jest.fn();
    render(<CodeBlock testID='code' code='x' onCopy={onCopy} />);
    fireEvent.press(screen.getByTestId('code-copy'));
    await settle();
    expect(onCopy).not.toHaveBeenCalled();
    expect(screen.getByText('⧉')).toBeTruthy();
  });

  it('drops the copy button, or the whole header', () => {
    const { rerender } = render(
      <CodeBlock code='x' title='T' showCopy={false} />
    );
    expect(screen.getByText('T')).toBeTruthy();
    expect(screen.queryByRole('button')).toBeNull();
    rerender(<CodeBlock code='x' title='T' showHeader={false} />);
    expect(screen.queryByText('T')).toBeNull();
    expect(screen.queryByRole('button')).toBeNull();
    expect(screen.getByText('x')).toBeTruthy();
  });

  it('says so when there is no code', () => {
    render(<CodeBlock testID='code' code='' className='mt-2' />);
    expect(screen.getByText('No code to display')).toBeTruthy();
    expect(screen.getByTestId('code').props.className).toMatch(/mt-2/);
    expect(screen.queryByRole('button')).toBeNull();
  });
});
