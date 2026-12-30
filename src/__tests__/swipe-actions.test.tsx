/**
 * SwipeActions over react-native-gesture-handler's classic `Swipeable`
 * (version 2), and the row alone where the library has none (version 3).
 */
import React from 'react';
import { Animated, Text, View } from 'react-native';
import { render, screen } from '@testing-library/react-native';

const mockClose = jest.fn();
const mockGestureHandler: { Swipeable?: unknown } = {};
jest.mock('react-native-gesture-handler', () => ({
  __esModule: true,
  get Swipeable() {
    return mockGestureHandler.Swipeable;
  },
}));

import { SwipeActions } from '../ui/SwipeActions';

interface FakeProps {
  children: React.ReactNode;
  renderRightActions: (
    progress: Animated.AnimatedInterpolation<number>
  ) => React.ReactNode;
  overshootRight?: boolean;
}

const FakeSwipeable = React.forwardRef<{ close(): void }, FakeProps>(
  ({ children, renderRightActions }, ref) => {
    React.useImperativeHandle(ref, () => ({ close: mockClose }));
    return (
      <View testID='swipeable'>
        {children}
        {renderRightActions(
          new Animated.Value(1).interpolate({
            inputRange: [0, 1],
            outputRange: [0, 1],
          })
        )}
      </View>
    );
  }
);
FakeSwipeable.displayName = 'FakeSwipeable';

afterEach(() => {
  delete mockGestureHandler.Swipeable;
  mockClose.mockClear();
});

describe('SwipeActions', () => {
  it('wraps the row in a swipeable whose actions can close it', () => {
    mockGestureHandler.Swipeable = FakeSwipeable;
    let close: (() => void) | undefined;
    render(
      <SwipeActions
        actionsWidth={80}
        actionsClassName='bg-destructive'
        renderActions={c => {
          close = c;
          return <Text>Delete</Text>;
        }}
      >
        <Text>Row</Text>
      </SwipeActions>
    );
    expect(screen.getByTestId('swipeable')).toBeTruthy();
    expect(screen.getByText('Row')).toBeTruthy();
    const actions = screen.UNSAFE_getByType(Animated.View);
    expect(actions.props.className).toBe('bg-destructive');
    expect(actions.props.style.width).toBe(80);
    close?.();
    expect(mockClose).toHaveBeenCalledTimes(1);
  });

  it('renders the row alone when the library has no Swipeable', () => {
    const renderActions = jest.fn(() => <Text>Delete</Text>);
    render(
      <SwipeActions actionsWidth={80} renderActions={renderActions}>
        <Text>Row</Text>
      </SwipeActions>
    );
    expect(screen.getByText('Row')).toBeTruthy();
    expect(screen.queryByText('Delete')).toBeNull();
    expect(renderActions).not.toHaveBeenCalled();
  });
});
