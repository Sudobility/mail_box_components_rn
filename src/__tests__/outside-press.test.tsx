import React, { useRef } from 'react';
import { render, screen, fireEvent } from '@testing-library/react-native';
import { StyleSheet, View } from 'react-native';
import {
  OutsidePressBox,
  OutsidePressLayer,
  useOutsidePress,
} from '../lib/outside-press';
import { Box } from '../ui/Box';
import type { ElementHandle } from '../lib/element-props';

function Popover({ onOutside }: { onOutside: () => void }) {
  const ref = useRef<View>(null);
  useOutsidePress(ref, onOutside, { enabled: true });
  return (
    <View>
      <OutsidePressLayer onPress={onOutside} />
      <View ref={ref} testID='inside' />
    </View>
  );
}

describe('OutsidePressLayer', () => {
  it('fills its parent and calls onPress, for a press and an a11y tap', () => {
    const onOutside = jest.fn();
    render(<Popover onOutside={onOutside} />);
    const layer = screen.getByTestId('outside-press-layer');
    expect(StyleSheet.flatten(layer.props.style)).toMatchObject({
      position: 'absolute',
      left: 0,
      right: 0,
      top: 0,
      bottom: 0,
    });
    fireEvent.press(layer);
    expect(onOutside).toHaveBeenCalledTimes(1);
    expect(onOutside).toHaveBeenCalledWith();
    layer.props.onAccessibilityTap();
    expect(onOutside).toHaveBeenCalledTimes(2);
  });

  it('renders nothing when not enabled', () => {
    render(<OutsidePressLayer onPress={() => {}} enabled={false} />);
    expect(screen.queryByTestId('outside-press-layer')).toBeNull();
  });
});

describe('useOutsidePress', () => {
  it('is a no-op on React Native: the layer does the work', () => {
    const onOutside = jest.fn();
    render(<Popover onOutside={onOutside} />);
    fireEvent.press(screen.getByTestId('inside'));
    expect(onOutside).not.toHaveBeenCalled();
  });
});

describe('OutsidePressBox', () => {
  it('puts the layer behind a box of the children', () => {
    const onOutside = jest.fn();
    render(
      <OutsidePressBox
        onOutsidePress={onOutside}
        className='absolute'
        testID='menu'
        pressEvent='mousedown'
      >
        <View testID='inside' />
      </OutsidePressBox>
    );
    const tree = screen.toJSON() as { props: { testID?: string } }[];
    // The layer first, so the box is drawn over it.
    expect(tree.map(node => node.props.testID)).toEqual([
      'outside-press-layer',
      'menu',
    ]);
    const box = screen.getByTestId('menu');
    expect(box.props.className).toBe('absolute');
    expect(box.props.pressEvent).toBeUndefined();
    expect(screen.getByTestId('inside')).toBeTruthy();
    fireEvent.press(screen.getByTestId('outside-press-layer'));
    expect(onOutside).toHaveBeenCalledTimes(1);
    screen.getByTestId('outside-press-layer').props.onAccessibilityTap();
    expect(onOutside).toHaveBeenCalledTimes(2);
  });

  it('is the box alone when not enabled, or without the native layer', () => {
    const { rerender } = render(
      <OutsidePressBox onOutsidePress={() => {}} enabled={false} testID='menu'>
        <View testID='inside' />
      </OutsidePressBox>
    );
    expect(screen.queryByTestId('outside-press-layer')).toBeNull();
    expect(screen.getByTestId('inside')).toBeTruthy();
    rerender(
      <OutsidePressBox onOutsidePress={() => {}} nativeLayer={false}>
        <View testID='inside' />
      </OutsidePressBox>
    );
    expect(screen.queryByTestId('outside-press-layer')).toBeNull();
    expect(screen.getByTestId('inside')).toBeTruthy();
  });
});

describe('useOutsidePress', () => {
  it('takes the handle of a Box as its ref, and does nothing here', () => {
    const onOutside = jest.fn();
    const Menu = () => {
      const handle = useRef<ElementHandle>(null);
      useOutsidePress(handle, onOutside, { enabled: true });
      return (
        <Box handle={handle} testID='box'>
          <View />
        </Box>
      );
    };
    render(<Menu />);
    fireEvent(screen.getByTestId('box'), 'layout', {
      nativeEvent: { layout: { width: 1, height: 1 } },
    });
    expect(onOutside).not.toHaveBeenCalled();
  });
});
