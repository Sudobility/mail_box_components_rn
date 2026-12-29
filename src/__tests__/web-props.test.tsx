/**
 * The web prop shapes the React Native components now accept (plan ui.md,
 * phase 1d): icon components, node labels, web lengths, the web names
 * `open` / `onDismiss` / `masterContent`, and InfiniteScroll's children form.
 */
import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { Text, View } from 'react-native';
import { renderIcon, renderText, toDimension } from '../lib/web-content';
import { IconText } from '../ui/IconText';
import { GradientIconContainer } from '../ui/GradientIconContainer';
import { TreeView } from '../ui/TreeView';
import { Toast } from '../ui/Toast';
import { InfiniteScroll } from '../ui/InfiniteScroll';

const Icon = ({
  className,
  color,
  size,
}: {
  className?: string;
  color?: string;
  size?: number;
}) => (
  <View testID='icon' accessibilityLabel={`${className}|${color}|${size}`} />
);

describe('web-content helpers', () => {
  it('renderIcon draws a component with className, color and size', () => {
    render(
      <>{renderIcon(Icon, { className: 'h-5', color: 'red', size: 20 })}</>
    );
    expect(screen.getByTestId('icon').props.accessibilityLabel).toBe(
      'h-5|red|20'
    );
  });

  it('renderIcon passes an element through', () => {
    render(<>{renderIcon(<Text>i</Text>)}</>);
    expect(screen.getByText('i')).toBeTruthy();
  });

  it('renderText wraps strings and passes elements through', () => {
    render(
      <View>
        {renderText('plain')}
        {renderText(<Text testID='node'>node</Text>)}
      </View>
    );
    expect(screen.getByText('plain')).toBeTruthy();
    expect(screen.getByTestId('node')).toBeTruthy();
  });

  it.each([
    [undefined, undefined],
    [12, 12],
    ['120px', 120],
    ['40', 40],
    ['25%', '25%'],
    ['auto', 'auto'],
    ['2rem', 32],
    ['calc(100% - 4px)', undefined],
  ])('toDimension(%p) = %p', (input, expected) => {
    expect(toDimension(input as string | number | undefined)).toBe(expected);
  });
});

describe('icon props as on web', () => {
  it('IconText takes an icon component', () => {
    render(
      <IconText icon={Icon} iconSize='lg'>
        Label
      </IconText>
    );
    expect(screen.getByText('Label')).toBeTruthy();
    expect(screen.getByTestId('icon').props.accessibilityLabel).toMatch(
      /\|24$/
    );
  });

  it('GradientIconContainer takes icon and the web variant names', () => {
    render(
      <GradientIconContainer icon={Icon} variant='green-blue' size='lg' />
    );
    expect(screen.getByTestId('icon').props.accessibilityLabel).toMatch(
      /\|32$/
    );
  });

  it('TreeView takes node labels and icon components', () => {
    render(
      <TreeView data={[{ id: 'a', label: <Text>Node A</Text>, icon: Icon }]} />
    );
    expect(screen.getByText('Node A')).toBeTruthy();
    expect(screen.getByTestId('icon')).toBeTruthy();
  });
});

describe('web handler names', () => {
  it('Toast calls onDismiss (and the deprecated onRemove)', () => {
    const onDismiss = jest.fn();
    const onRemove = jest.fn();
    render(
      <Toast
        toast={{ id: 't1', title: 'Saved' }}
        onDismiss={onDismiss}
        onRemove={onRemove}
      />
    );
    fireEvent.press(screen.getByLabelText('Close notification'));
    expect(onDismiss).toHaveBeenCalledWith('t1');
    expect(onRemove).toHaveBeenCalledWith('t1');
  });
});

describe('InfiniteScroll children form', () => {
  const scrollTo = (remaining: number) => ({
    nativeEvent: {
      contentOffset: { x: 0, y: 1000 - 400 - remaining },
      contentSize: { width: 300, height: 1000 },
      layoutMeasurement: { width: 300, height: 400 },
    },
  });

  it('loads more once within threshold points of the end', () => {
    const onLoadMore = jest.fn();
    const { UNSAFE_getByType, rerender } = render(
      <InfiniteScroll onLoadMore={onLoadMore} threshold={100}>
        <Text>row</Text>
      </InfiniteScroll>
    );
    const { ScrollView } = require('react-native');
    const scroll = UNSAFE_getByType(ScrollView);
    fireEvent.scroll(scroll, scrollTo(300));
    expect(onLoadMore).not.toHaveBeenCalled();
    fireEvent.scroll(scroll, scrollTo(50));
    fireEvent.scroll(scroll, scrollTo(40));
    expect(onLoadMore).toHaveBeenCalledTimes(1);

    rerender(
      <InfiniteScroll onLoadMore={onLoadMore} threshold={100} hasMore={false}>
        <Text>row</Text>
      </InfiniteScroll>
    );
    expect(screen.getByText('No more items to load')).toBeTruthy();
  });

  it('keeps the list form when data is given', () => {
    render(
      <InfiniteScroll
        data={['x', 'y']}
        renderItem={item => <Text>{item}</Text>}
        keyExtractor={item => item}
        onLoadMore={jest.fn()}
      />
    );
    expect(screen.getByText('y')).toBeTruthy();
  });
});
