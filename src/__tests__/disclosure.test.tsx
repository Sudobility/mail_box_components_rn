import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';
import { Disclosure } from '../ui/Disclosure';

describe('Disclosure', () => {
  it('is a collapsed button that hides its content by default', () => {
    render(
      <Disclosure summary='More' testID='d'>
        <Text>Body</Text>
      </Disclosure>
    );
    const heading = screen.getByRole('button', { name: 'More' });
    expect(heading.props.accessibilityState).toMatchObject({ expanded: false });
    expect(screen.queryByText('Body')).toBeNull();
    expect(screen.getByTestId('d')).toBeTruthy();
  });

  it('opens and closes on a press when uncontrolled', () => {
    const onOpenChange = jest.fn();
    render(
      <Disclosure summary='More' onOpenChange={onOpenChange}>
        <Text>Body</Text>
      </Disclosure>
    );
    fireEvent.press(screen.getByRole('button'));
    expect(screen.getByText('Body')).toBeTruthy();
    expect(onOpenChange).toHaveBeenLastCalledWith(true);
    expect(screen.getByRole('button').props.accessibilityState).toMatchObject({
      expanded: true,
    });
    fireEvent.press(screen.getByRole('button'));
    expect(screen.queryByText('Body')).toBeNull();
    expect(onOpenChange).toHaveBeenLastCalledWith(false);
  });

  it('honours defaultOpen and wraps plain text content', () => {
    render(
      <Disclosure summary='More' defaultOpen>
        Body
      </Disclosure>
    );
    expect(screen.getByText('Body')).toBeTruthy();
  });

  it('follows `open` when controlled', () => {
    const onOpenChange = jest.fn();
    const { rerender } = render(
      <Disclosure summary='More' open={false} onOpenChange={onOpenChange}>
        <Text>Body</Text>
      </Disclosure>
    );
    fireEvent.press(screen.getByRole('button'));
    expect(onOpenChange).toHaveBeenCalledWith(true);
    expect(screen.queryByText('Body')).toBeNull();
    rerender(
      <Disclosure summary='More' open onOpenChange={onOpenChange}>
        <Text>Body</Text>
      </Disclosure>
    );
    expect(screen.getByText('Body')).toBeTruthy();
  });

  it('answers an assistive activation as it does a press', () => {
    const onOpenChange = jest.fn();
    render(
      <Disclosure summary='More' onOpenChange={onOpenChange}>
        <Text>Body</Text>
      </Disclosure>
    );
    fireEvent(screen.getByRole('button'), 'accessibilityTap');
    expect(onOpenChange).toHaveBeenCalledWith(true);
  });

  it('ignores presses and assistive activation when disabled', () => {
    const onOpenChange = jest.fn();
    render(
      <Disclosure summary='More' disabled onOpenChange={onOpenChange}>
        <Text>Body</Text>
      </Disclosure>
    );
    const heading = screen.getByRole('button');
    fireEvent.press(heading);
    expect(heading.props.onAccessibilityTap).toBeUndefined();
    expect(onOpenChange).not.toHaveBeenCalled();
    expect(heading.props.accessibilityState).toMatchObject({ disabled: true });
  });

  it('passes the class names on', () => {
    render(
      <Disclosure
        summary='More'
        testID='d'
        defaultOpen
        className='outer'
        summaryClassName='head'
        contentClassName='body'
      >
        <Text>Body</Text>
      </Disclosure>
    );
    expect(screen.getByTestId('d').props.className).toBe('outer');
    expect(screen.getByRole('button').props.className).toContain('head');
    expect(screen.getByText('Body').parent?.parent?.props.className).toBe(
      'body'
    );
  });

  it('draws a marker that turns when open, on a summary that is a row', () => {
    render(
      <Disclosure summary='More' summaryTestID='more'>
        <Text>Body</Text>
      </Disclosure>
    );
    const summary = screen.getByTestId('more');
    expect(summary.props.className).toMatch(/flex-row/);
    expect(
      screen.getByTestId('more-marker', { includeHiddenElements: true }).props
        .children
    ).toBe('▸');
    // The marker is decoration: the name is still the summary's.
    expect(screen.getByRole('button', { name: 'More' })).toBeTruthy();
    fireEvent.press(summary);
    expect(screen.getByText('Body')).toBeTruthy();
    expect(
      screen.getByTestId('more-marker', { includeHiddenElements: true }).props
        .children
    ).toBe('▾');
  });

  it('draws no marker with marker={false}', () => {
    render(
      <Disclosure summary='More' summaryTestID='more' marker={false}>
        <Text>Body</Text>
      </Disclosure>
    );
    expect(
      screen.queryByTestId('more-marker', { includeHiddenElements: true })
    ).toBeNull();
    expect(screen.queryByText('▸')).toBeNull();
    expect(screen.getByTestId('more').props.className ?? '').not.toMatch(
      /flex-row/
    );
    fireEvent.press(screen.getByTestId('more'));
    expect(screen.getByText('Body')).toBeTruthy();
  });
});
