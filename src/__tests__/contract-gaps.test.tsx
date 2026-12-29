import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { Linking, Text as RNText } from 'react-native';
import { Pressable } from '../ui/Pressable';
import { Text } from '../ui/Text';
import { Spinner } from '../ui/Spinner';
import { Grid, GridItem } from '../ui/Grid';
import { resolveGridCols } from '../ui/Grid/Grid';
import { Skeleton } from '../ui/Skeleton';
import { Table } from '../ui/Table';
import { Column, Row } from '../ui/RowColumn';

afterEach(() => {
  jest.restoreAllMocks();
  jest.clearAllMocks();
});

describe('Pressable link mode', () => {
  it('is a link that opens href after onClick', () => {
    const open = jest.spyOn(Linking, 'openURL').mockResolvedValue(true);
    const onClick = jest.fn();
    render(
      <Pressable href='https://x/docs' target='_blank' onClick={onClick}>
        <RNText>Docs</RNText>
      </Pressable>
    );
    fireEvent.press(screen.getByRole('link'));
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(open).toHaveBeenCalledWith('https://x/docs');
  });

  it('opens href with no onClick, and not when prevented', () => {
    const open = jest.spyOn(Linking, 'openURL').mockResolvedValue(true);
    const { rerender } = render(
      <Pressable href='https://x/a'>
        <RNText>A</RNText>
      </Pressable>
    );
    fireEvent.press(screen.getByRole('link'));
    expect(open).toHaveBeenCalledTimes(1);
    rerender(
      <Pressable href='https://x/a' onClick={e => e.preventDefault()}>
        <RNText>A</RNText>
      </Pressable>
    );
    fireEvent.press(screen.getByRole('link'));
    expect(open).toHaveBeenCalledTimes(1);
  });

  it('takes role and aria-label', () => {
    render(
      <Pressable role='tab' aria-label='First'>
        <RNText>1</RNText>
      </Pressable>
    );
    expect(screen.getByRole('tab', { name: 'First' })).toBeTruthy();
  });
});

describe('Text', () => {
  it('maps lineClamp/truncate to numberOfLines, numberOfLines first', () => {
    render(
      <>
        <Text numberOfLines={2} lineClamp={4}>
          a
        </Text>
        <Text lineClamp={3}>b</Text>
        <Text truncate>c</Text>
      </>
    );
    expect(screen.getByText('a').props.numberOfLines).toBe(2);
    expect(screen.getByText('b').props.numberOfLines).toBe(3);
    expect(screen.getByText('c').props.numberOfLines).toBe(1);
  });

  it('passes selectable, role and aria-live, and ignores as', () => {
    render(
      <Text as='span' selectable role='alert' aria-live='assertive'>
        Failed
      </Text>
    );
    const el = screen.getByText('Failed');
    expect(el.props.selectable).toBe(true);
    expect(el.props.role).toBe('alert');
    expect(el.props['aria-live']).toBe('assertive');
    expect(el.props.as).toBeUndefined();
  });
});

describe('Spinner', () => {
  it('is labelled by ariaLabel, the deprecated accessibilityLabel, or Loading', () => {
    const { rerender } = render(<Spinner ariaLabel='Fetching' />);
    expect(screen.getByLabelText('Fetching')).toBeTruthy();
    rerender(<Spinner accessibilityLabel='Old' />);
    expect(screen.getByLabelText('Old')).toBeTruthy();
    rerender(<Spinner />);
    expect(screen.getByLabelText('Loading')).toBeTruthy();
  });
});

describe('Grid cols', () => {
  it('resolves a number or a per-breakpoint object by window width', () => {
    expect(resolveGridCols(3, 400)).toBe(3);
    expect(resolveGridCols({ sm: 1, md: 2, lg: 3 }, 400)).toBe(1);
    expect(resolveGridCols({ sm: 1, md: 2, lg: 3 }, 800)).toBe(2);
    expect(resolveGridCols({ sm: 1, md: 2, lg: 3 }, 1100)).toBe(3);
    expect(resolveGridCols({ sm: 1, md: 2, lg: 3, xl: 4 }, 1400)).toBe(4);
    expect(resolveGridCols({ md: 2 }, 400)).toBe(1);
    expect(resolveGridCols(0, 400)).toBe(1);
  });

  it('renders with a responsive cols object', () => {
    render(
      <Grid cols={{ sm: 2, xl: 4 }}>
        <GridItem>
          <RNText>cell</RNText>
        </GridItem>
      </Grid>
    );
    expect(screen.getByText('cell')).toBeTruthy();
  });
});

describe('Skeleton', () => {
  it('maps web lengths: numbers, percentages, px and rem', () => {
    const { toJSON } = render(
      <>
        <Skeleton testID='a' width='50%' height='2rem' animate={false} />
        <Skeleton testID='b' width='120px' height={8} animate={false} />
      </>
    );
    expect(toJSON()).toBeTruthy();
    const flat = (id: string) => {
      const s = screen.getByTestId(id).props.style;
      return Object.assign({}, ...(Array.isArray(s) ? s.flat() : [s]));
    };
    expect(flat('a')).toMatchObject({ width: '50%', height: 32 });
    expect(flat('b')).toMatchObject({ width: 120, height: 8 });
  });
});

describe('Table', () => {
  it('names the table with aria-label', () => {
    render(
      <Table
        aria-label='Users'
        columns={[{ key: 'name', label: 'Name' }]}
        data={[{ name: 'Ann' }]}
        keyExtractor={r => r.name as string}
      />
    );
    expect(screen.getByLabelText('Users')).toBeTruthy();
  });
});

describe('Row and Column children', () => {
  it('accept no children and conditional ones', () => {
    const show = false as boolean;
    render(
      <Column testID='col'>
        <Row />
        <Column>{null}</Column>
        <Row>{show && <RNText>x</RNText>}</Row>
        <Row>{undefined}</Row>
      </Column>
    );
    expect(screen.getByTestId('col')).toBeTruthy();
  });
});

describe('Text aria-label', () => {
  it('names the text by its label instead of the visible text', () => {
    render(
      <Text role='status' aria-label='Loading balance'>
        ...
      </Text>
    );
    expect(screen.getByLabelText('Loading balance')).toBeTruthy();
  });
});
