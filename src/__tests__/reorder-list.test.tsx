import React from 'react';
import type { ReactTestRendererJSON } from 'react-test-renderer';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';
import { ReorderItem, ReorderList } from '../ui/ReorderList';

const List = ({
  ids,
  onReorder,
  disabled,
}: {
  ids: string[];
  onReorder: React.ComponentProps<typeof ReorderList>['onReorder'];
  disabled?: boolean;
}) => (
  <ReorderList
    onReorder={onReorder}
    aria-label='Scenes'
    testID='list'
    disabled={disabled}
  >
    {ids.map(id => (
      <ReorderItem key={id} id={id} testID={id}>
        <Text>{id.toUpperCase()}</Text>
      </ReorderItem>
    ))}
  </ReorderList>
);

const disabledOf = (testID: string) =>
  screen.getByTestId(testID).props.accessibilityState.disabled;

describe('ReorderList', () => {
  it('is a labelled list that renders each item with two move buttons', () => {
    render(<List ids={['a', 'b', 'c']} onReorder={jest.fn()} />);
    expect(screen.getByTestId('list').props.accessibilityLabel).toBe('Scenes');
    expect(screen.getByText('B')).toBeTruthy();
    expect(screen.getAllByRole('button', { name: 'Move up' })).toHaveLength(3);
    expect(screen.getAllByRole('button', { name: 'Move down' })).toHaveLength(
      3
    );
  });

  it('moves an item onto its neighbour', () => {
    const onReorder = jest.fn();
    render(<List ids={['a', 'b', 'c']} onReorder={onReorder} />);
    fireEvent.press(screen.getByTestId('b-move-up'));
    expect(onReorder).toHaveBeenLastCalledWith('b', 'a', {
      side: 'before',
      fromList: undefined,
      toList: undefined,
    });
    fireEvent.press(screen.getByTestId('b-move-down'));
    expect(onReorder).toHaveBeenLastCalledWith('b', 'c', {
      side: 'after',
      fromList: undefined,
      toList: undefined,
    });
  });

  it('answers an assistive activation as it does a press', () => {
    const onReorder = jest.fn();
    render(<List ids={['a', 'b']} onReorder={onReorder} />);
    fireEvent(screen.getByTestId('a-move-down'), 'accessibilityTap');
    expect(onReorder).toHaveBeenCalledWith('a', 'b', {
      side: 'after',
      fromList: undefined,
      toList: undefined,
    });
  });

  it('disables up on the first item and down on the last', () => {
    const onReorder = jest.fn();
    render(<List ids={['a', 'b', 'c']} onReorder={onReorder} />);
    expect(disabledOf('a-move-up')).toBe(true);
    expect(disabledOf('a-move-down')).toBe(false);
    expect(disabledOf('b-move-up')).toBe(false);
    expect(disabledOf('c-move-down')).toBe(true);
    fireEvent.press(screen.getByTestId('a-move-up'));
    expect(screen.getByTestId('a-move-up').props.onAccessibilityTap).toBe(
      undefined
    );
    expect(onReorder).not.toHaveBeenCalled();
  });

  it('follows the order of a later render', () => {
    const onReorder = jest.fn();
    const { rerender } = render(
      <List ids={['a', 'b', 'c']} onReorder={onReorder} />
    );
    rerender(<List ids={['b', 'c', 'a']} onReorder={onReorder} />);
    expect(disabledOf('b-move-up')).toBe(true);
    expect(disabledOf('a-move-down')).toBe(true);
    fireEvent.press(screen.getByTestId('a-move-up'));
    expect(onReorder).toHaveBeenLastCalledWith('a', 'c', {
      side: 'before',
      fromList: undefined,
      toList: undefined,
    });
    fireEvent.press(screen.getByTestId('b-move-down'));
    expect(onReorder).toHaveBeenLastCalledWith('b', 'c', {
      side: 'after',
      fromList: undefined,
      toList: undefined,
    });
  });

  it('follows items added and removed', () => {
    const onReorder = jest.fn();
    const { rerender } = render(
      <List ids={['a', 'b']} onReorder={onReorder} />
    );
    rerender(<List ids={['a', 'x', 'b']} onReorder={onReorder} />);
    fireEvent.press(screen.getByTestId('a-move-down'));
    expect(onReorder).toHaveBeenLastCalledWith('a', 'x', {
      side: 'after',
      fromList: undefined,
      toList: undefined,
    });
    rerender(<List ids={['a']} onReorder={onReorder} />);
    expect(disabledOf('a-move-up')).toBe(true);
    expect(disabledOf('a-move-down')).toBe(true);
  });

  it('finds items nested in other components', () => {
    const onReorder = jest.fn();
    const Group = ({ ids }: { ids: string[] }) => (
      <>
        {ids.map(id => (
          <ReorderItem key={id} id={id} testID={id}>
            {id}
          </ReorderItem>
        ))}
      </>
    );
    render(
      <ReorderList onReorder={onReorder}>
        <Group ids={['a', 'b']} />
        <Group ids={['c']} />
      </ReorderList>
    );
    fireEvent.press(screen.getByTestId('c-move-up'));
    expect(onReorder).toHaveBeenCalledWith('c', 'b', {
      side: 'before',
      fromList: undefined,
      toList: undefined,
    });
  });

  it('disables every move button with the list, or one item with the item', () => {
    const onReorder = jest.fn();
    const { unmount } = render(
      <List ids={['a', 'b', 'c']} onReorder={onReorder} disabled />
    );
    expect(disabledOf('b-move-up')).toBe(true);
    expect(disabledOf('b-move-down')).toBe(true);
    unmount();
    render(
      <ReorderList onReorder={onReorder}>
        <ReorderItem id='a' testID='a'>
          A
        </ReorderItem>
        <ReorderItem id='b' testID='b' disabled>
          B
        </ReorderItem>
      </ReorderList>
    );
    expect(disabledOf('b-move-up')).toBe(true);
    expect(disabledOf('a-move-down')).toBe(false);
  });

  it('uses the given labels, maps onContextMenu to a long press and ignores onDoubleClick', () => {
    const onContextMenu = jest.fn();
    const onDoubleClick = jest.fn();
    render(
      <ReorderList onReorder={jest.fn()}>
        <ReorderItem
          id='a'
          moveUpLabel='Earlier'
          moveDownLabel='Later'
          onContextMenu={onContextMenu}
          onDoubleClick={onDoubleClick}
        >
          <Text>A</Text>
        </ReorderItem>
      </ReorderList>
    );
    expect(screen.getByRole('button', { name: 'Earlier' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Later' })).toBeTruthy();
    fireEvent(screen.getByText('A'), 'longPress', {
      nativeEvent: { pageX: 12, pageY: 34 },
    });
    expect(onContextMenu).toHaveBeenLastCalledWith({ x: 12, y: 34 });
    fireEvent(screen.getByText('A'), 'accessibilityAction', {
      nativeEvent: { actionName: 'longpress' },
    });
    expect(onContextMenu).toHaveBeenCalledTimes(2);
    // An assistive activation has no touch: the point is the origin.
    expect(onContextMenu).toHaveBeenLastCalledWith({ x: 0, y: 0 });
    expect(onDoubleClick).not.toHaveBeenCalled();
  });

  it('names its list and the side in the drop', () => {
    const onReorder = jest.fn();
    render(
      <ReorderList onReorder={onReorder} listId='scenes'>
        <ReorderItem id='a' testID='a'>
          A
        </ReorderItem>
        <ReorderItem id='b' testID='b'>
          B
        </ReorderItem>
      </ReorderList>
    );
    fireEvent.press(screen.getByTestId('b-move-up'));
    expect(onReorder).toHaveBeenLastCalledWith('b', 'a', {
      side: 'before',
      fromList: 'scenes',
      toList: 'scenes',
    });
    fireEvent.press(screen.getByTestId('a-move-down'));
    expect(onReorder).toHaveBeenLastCalledWith('a', 'b', {
      side: 'after',
      fromList: 'scenes',
      toList: 'scenes',
    });
  });

  it('draws no move buttons with hideMoveButtons: the item is its content', () => {
    const onClick = jest.fn();
    render(
      <ReorderList onReorder={jest.fn()} hideMoveButtons>
        <ReorderItem
          id='a'
          testID='a'
          className='p-2'
          onClick={onClick}
          dynamicStyle={{ borderLeftColor: '#123456', color: 'red' }}
        >
          <Text>A</Text>
        </ReorderItem>
      </ReorderList>
    );
    expect(screen.queryByTestId('a-move-up')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Move up' })).toBeNull();
    const item = screen.getByTestId('a');
    expect(item.props.className).toBe('p-2');
    // A view's style: the edge colour is kept, the text colour is not.
    expect(item.props.style).toEqual({ borderLeftColor: '#123456' });
    fireEvent.press(item);
    expect(onClick).toHaveBeenCalledTimes(1);
    item.props.onAccessibilityTap();
    expect(onClick).toHaveBeenCalledTimes(2);
  });

  it('hides the buttons of an item that is not draggable', () => {
    render(
      <ReorderList onReorder={jest.fn()}>
        <ReorderItem id='a' testID='a' draggable={false}>
          <Text>A</Text>
        </ReorderItem>
        <ReorderItem id='b' testID='b'>
          <Text>B</Text>
        </ReorderItem>
      </ReorderList>
    );
    expect(screen.queryByTestId('a-move-up')).toBeNull();
    expect(screen.getByTestId('b-move-up')).toBeTruthy();
    // A plain item with neither a press nor a long press is a view.
    expect(screen.getByTestId('a').props.onPress).toBeUndefined();
  });

  it('presses the content of an item with buttons, and keeps its style on the row', () => {
    const onClick = jest.fn();
    render(
      <ReorderList onReorder={jest.fn()}>
        <ReorderItem
          id='a'
          testID='a'
          onClick={onClick}
          dynamicStyle={{ borderTopColor: 'blue' }}
        >
          <Text>A</Text>
        </ReorderItem>
      </ReorderList>
    );
    expect(screen.getByTestId('a').props.style).toEqual({
      borderTopColor: 'blue',
    });
    fireEvent.press(screen.getByText('A'));
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId('a-move-up')).toBeTruthy();
  });

  it('gives each item of a columns list its share of the width', () => {
    render(
      <ReorderList
        onReorder={jest.fn()}
        testID='list'
        columns={4}
        columnClassName='p-1.5'
        className='flex-row flex-wrap'
        dynamicStyle={{ minHeight: 40 }}
        hideMoveButtons
      >
        <ReorderItem id='a' testID='a'>
          <Text>A</Text>
        </ReorderItem>
      </ReorderList>
    );
    const list = screen.getByTestId('list');
    // No column direction of its own: the caller's row wraps.
    expect(list.props.className).toBe('flex-row flex-wrap');
    expect(list.props.style).toEqual({ minHeight: 40 });
    const tree = screen.toJSON() as ReactTestRendererJSON;
    const wrapper = (tree.children ?? [])[0] as ReactTestRendererJSON;
    expect(wrapper.props.className).toBe('p-1.5');
    expect(wrapper.props.style).toEqual({ width: '25%' });
    expect((wrapper.children?.[0] as ReactTestRendererJSON).props.testID).toBe(
      'a'
    );
  });

  it('accepts the web-only props and calls none of the drag handlers', () => {
    const handlers = {
      onDragStart: jest.fn(),
      onDragOver: jest.fn(),
      onDragEnd: jest.fn(),
    };
    render(
      <ReorderList
        onReorder={jest.fn()}
        as='ul'
        axis='x'
        group='g'
        data={{ kind: 'nav' }}
      >
        <ReorderItem
          id='a'
          testID='a'
          as='li'
          accepts={false}
          reveal
          data={{ active: true }}
          activeClassName='x'
          draggingClassName='x'
          beforeClassName='x'
          afterClassName='x'
          {...handlers}
        >
          <Text>A</Text>
        </ReorderItem>
      </ReorderList>
    );
    const item = screen.getByTestId('a');
    expect(item.props.data).toBeUndefined();
    expect(item.props.as).toBeUndefined();
    fireEvent.press(screen.getByTestId('a-move-down'));
    Object.values(handlers).forEach(handler =>
      expect(handler).not.toHaveBeenCalled()
    );
  });

  it('refuses an item outside a list', () => {
    const error = jest.spyOn(console, 'error').mockImplementation(() => {});
    expect(() => render(<ReorderItem id='a'>A</ReorderItem>)).toThrow(
      /ReorderList/
    );
    error.mockRestore();
  });
});
