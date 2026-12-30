import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { Text, View } from 'react-native';
import { DragSurface } from '../ui/DragSurface';
import { Box } from '../ui/Box';
import type { ElementHandle } from '../lib/element-props';

/**
 * A responder event as `PanResponder` reads it: the touch's window position,
 * and the touch history its gesture state is computed from.
 */
const touch = (pageX: number, pageY: number, location?: [number, number]) => ({
  nativeEvent: {
    pageX,
    pageY,
    locationX: location?.[0],
    locationY: location?.[1],
    touches: [],
    changedTouches: [],
  },
  touchHistory: {
    numberActiveTouches: 1,
    indexOfSingleActiveTouch: 0,
    mostRecentTimeStamp: 1,
    touchBank: [
      {
        touchActive: true,
        startPageX: pageX,
        startPageY: pageY,
        startTimeStamp: 1,
        currentPageX: pageX,
        currentPageY: pageY,
        currentTimeStamp: 1,
        previousPageX: pageX,
        previousPageY: pageY,
        previousTimeStamp: 1,
      },
    ],
  },
});

const setup = (
  props: Partial<React.ComponentProps<typeof DragSurface>> = {}
) => {
  const handlers = {
    onDragStart: jest.fn(),
    onDragMove: jest.fn(),
    onDragEnd: jest.fn(),
  };
  render(
    <DragSurface testID='surface' {...handlers} {...props}>
      <Text>content</Text>
    </DragSurface>
  );
  return { surface: screen.getByTestId('surface'), ...handlers };
};

describe('DragSurface', () => {
  it('renders its children and takes the gesture', () => {
    const { surface } = setup({ className: 'h-40' });
    expect(screen.getByText('content')).toBeTruthy();
    expect(surface.props.className).toBe('h-40');
    expect(surface.props.onStartShouldSetResponder(touch(0, 0))).toBe(true);
    expect(surface.props.onMoveShouldSetResponder(touch(0, 0))).toBe(true);
    // Not given up to a scroll view mid-drag.
    expect(surface.props.onResponderTerminationRequest(touch(0, 0))).toBe(
      false
    );
  });

  it('reports start, move and end relative to the surface and the start', () => {
    const { surface, onDragStart, onDragMove, onDragEnd } = setup();
    // The touch lands 20,30 inside the surface, which is at 10,20.
    fireEvent(surface, 'responderGrant', touch(30, 50, [20, 30]));
    expect(onDragStart).toHaveBeenCalledWith({
      x: 20,
      y: 30,
      dx: 0,
      dy: 0,
      clientX: 30,
      clientY: 50,
    });
    fireEvent(surface, 'responderMove', touch(45, 40));
    expect(onDragMove).toHaveBeenCalledWith({
      x: 35,
      y: 20,
      dx: 15,
      dy: -10,
      clientX: 45,
      clientY: 40,
    });
    fireEvent(surface, 'responderRelease', touch(60, 70));
    expect(onDragEnd).toHaveBeenCalledWith({
      x: 50,
      y: 50,
      dx: 30,
      dy: 20,
      clientX: 60,
      clientY: 70,
    });
    // The drag is over: further moves report nothing.
    fireEvent(surface, 'responderMove', touch(70, 70));
    expect(onDragMove).toHaveBeenCalledTimes(1);
  });

  it('ends the drag when the system takes the gesture', () => {
    const { surface, onDragEnd } = setup();
    fireEvent(surface, 'responderGrant', touch(30, 50, [20, 30]));
    fireEvent(surface, 'responderTerminate', touch(32, 50));
    expect(onDragEnd).toHaveBeenCalledWith({
      x: 22,
      y: 30,
      dx: 2,
      dy: 0,
      clientX: 32,
      clientY: 50,
    });
    expect(onDragEnd).toHaveBeenCalledTimes(1);
  });

  it('calls the handlers of the latest render', () => {
    const first = jest.fn();
    const second = jest.fn();
    const { rerender } = render(
      <DragSurface testID='surface' onDragMove={first} />
    );
    rerender(<DragSurface testID='surface' onDragMove={second} />);
    const surface = screen.getByTestId('surface');
    fireEvent(surface, 'responderGrant', touch(30, 50, [20, 30]));
    fireEvent(surface, 'responderMove', touch(31, 50));
    expect(first).not.toHaveBeenCalled();
    expect(second).toHaveBeenCalledTimes(1);
  });

  it('calls onDragCancel, not onDragEnd, when the system takes the gesture', () => {
    const onDragCancel = jest.fn();
    const { surface, onDragEnd } = setup({ onDragCancel });
    fireEvent(surface, 'responderGrant', touch(30, 50, [20, 30]));
    fireEvent(surface, 'responderTerminate', touch(32, 50));
    expect(onDragCancel).toHaveBeenCalledWith({
      x: 22,
      y: 30,
      dx: 2,
      dy: 0,
      clientX: 32,
      clientY: 50,
    });
    expect(onDragEnd).not.toHaveBeenCalled();
    // A released drag still ends.
    fireEvent(surface, 'responderGrant', touch(30, 50, [20, 30]));
    fireEvent(surface, 'responderRelease', touch(30, 50));
    expect(onDragEnd).toHaveBeenCalledTimes(1);
    expect(onDragCancel).toHaveBeenCalledTimes(1);
  });

  it('measures from the element of relativeTo', () => {
    const onDragStart = jest.fn();
    const onDragMove = jest.fn();
    const board = React.createRef<ElementHandle>();
    // The board is at 100,200 in the window (scrolled or not).
    const measured = jest
      .spyOn(View.prototype, 'measureInWindow')
      .mockImplementation(callback => callback(100, 200, 500, 400));
    render(
      <Box handle={board} testID='board'>
        <DragSurface
          testID='surface'
          relativeTo={board}
          onDragStart={onDragStart}
          onDragMove={onDragMove}
        />
      </Box>
    );
    const surface = screen.getByTestId('surface');
    fireEvent(surface, 'layout', { nativeEvent: { layout: {} } });
    fireEvent(surface, 'responderGrant', touch(130, 250, [5, 5]));
    expect(onDragStart).toHaveBeenCalledWith({
      x: 30,
      y: 50,
      dx: 0,
      dy: 0,
      clientX: 130,
      clientY: 250,
    });
    fireEvent(surface, 'responderMove', touch(140, 250));
    expect(onDragMove).toHaveBeenCalledWith({
      x: 40,
      y: 50,
      dx: 10,
      dy: 0,
      clientX: 140,
      clientY: 250,
    });
    measured.mockRestore();
  });

  it('takes a name and a dynamic style, and ignores the web-only props', () => {
    const { surface } = setup({
      'aria-label': 'Port',
      dynamicStyle: { left: 10, top: 20, width: 80, color: 'red' },
      as: 'span',
      title: 'tip',
      stopPropagation: true,
      data: { node: 'a' },
    });
    expect(surface.props.accessibilityLabel).toBe('Port');
    expect(surface.props.style).toEqual({ left: 10, top: 20, width: 80 });
    expect(surface.props.title).toBeUndefined();
    expect(surface.props.data).toBeUndefined();
    expect(surface.props.as).toBeUndefined();
  });

  it('does not take the gesture when disabled', () => {
    const { surface } = setup({ disabled: true });
    expect(surface.props.onStartShouldSetResponder(touch(0, 0))).toBe(false);
    expect(surface.props.onMoveShouldSetResponder(touch(0, 0))).toBe(false);
  });
});
