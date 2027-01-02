/**
 * `CodeBlock`'s check-mark timer, the props accepted for the web's sake
 * (`ActionMenu escapeScope`), `Dropdown triggerLabel`, and
 * `ContentContainerStyle` taking a `ViewStyle`.
 */
import React from 'react';
import { ScrollView, Text, View, type ViewStyle } from 'react-native';
import { act, fireEvent, render, screen } from '@testing-library/react-native';

jest.mock('../lib/platform-services', () => ({
  ...jest.requireActual('../lib/platform-services'),
  copyText: jest.fn(),
}));

import { copyText } from '../lib/platform-services';
import { ActionMenu } from '../ui/ActionMenu';
import { CodeBlock } from '../ui/CodeBlock';
import { ContentLayout, type ContentContainerStyle } from '../ui/ContentLayout';
import { Dropdown } from '../ui/Dropdown';

const copy = copyText as jest.MockedFunction<typeof copyText>;
const settle = () => act(async () => {});

describe('CodeBlock check-mark timer', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    copy.mockReset();
    copy.mockResolvedValue(undefined);
  });
  afterEach(() => jest.useRealTimers());

  const press = async () => {
    fireEvent.press(screen.getByTestId('code-copy'));
    await settle();
  };

  // The check mark's timers: the `setTimeout(…, 2000)` calls and their ids.
  const markTimers = () => {
    const set = jest.spyOn(globalThis, 'setTimeout');
    const clear = jest.spyOn(globalThis, 'clearTimeout');
    const ids = () =>
      set.mock.calls
        .map((call, index) => ({ call, id: set.mock.results[index].value }))
        .filter(({ call }) => call[1] === 2000)
        .map(({ id }) => id);
    const cleared = (id: unknown) => clear.mock.calls.some(c => c[0] === id);
    return { ids, cleared };
  };
  afterEach(() => jest.restoreAllMocks());

  it('restarts the two seconds on a second copy', async () => {
    const timers = markTimers();
    const onCopy = jest.fn();
    render(<CodeBlock testID='code' code='x' onCopy={onCopy} />);
    await press();
    act(() => {
      jest.advanceTimersByTime(1500);
    });
    await press();
    expect(onCopy).toHaveBeenCalledTimes(2);
    expect(timers.ids()).toHaveLength(2);
    expect(timers.cleared(timers.ids()[0])).toBe(true);
    // 2 s after the first copy: the first timer must not clear the mark.
    act(() => {
      jest.advanceTimersByTime(600);
    });
    expect(screen.getByText('✓')).toBeTruthy();
    // 2 s after the second copy.
    act(() => {
      jest.advanceTimersByTime(1400);
    });
    expect(screen.getByText('⧉')).toBeTruthy();
  });

  it('clears the timer on unmount', async () => {
    const timers = markTimers();
    const { unmount } = render(<CodeBlock testID='code' code='x' />);
    await press();
    expect(timers.ids()).toHaveLength(1);
    expect(timers.cleared(timers.ids()[0])).toBe(false);
    unmount();
    expect(timers.cleared(timers.ids()[0])).toBe(true);
  });

  it('starts no timer when the copy resolves after unmount', async () => {
    const timers = markTimers();
    const onCopy = jest.fn();
    const { unmount } = render(
      <CodeBlock testID='code' code='x' onCopy={onCopy} />
    );
    fireEvent.press(screen.getByTestId('code-copy'));
    unmount();
    await settle();
    expect(timers.ids()).toHaveLength(0);
    expect(onCopy).toHaveBeenCalledTimes(1);
  });
});

describe('ActionMenu escapeScope', () => {
  it('is accepted and changes nothing: the menu is modal here', async () => {
    const onClose = jest.fn();
    const handle = {
      current: {
        focus: () => undefined,
        blur: () => undefined,
        scrollIntoView: () => undefined,
        measure: () => Promise.resolve({ x: 0, y: 0, width: 10, height: 10 }),
      },
    };
    render(
      <ActionMenu
        open
        onClose={onClose}
        anchor={handle}
        escapeScope='menu'
        items={[{ label: 'Edit', onClick: () => {} }]}
      />
    );
    await settle();
    expect(screen.getByText('Edit')).toBeTruthy();
    expect(onClose).not.toHaveBeenCalled();
  });
});

describe('Dropdown triggerLabel', () => {
  it("names the trigger, 'Open menu' by default", () => {
    const { rerender } = render(
      <Dropdown trigger={<Text>More</Text>} items={[]} />
    );
    expect(screen.getByRole('button', { name: 'Open menu' })).toBeTruthy();
    rerender(
      <Dropdown
        trigger={<Text>More</Text>}
        items={[]}
        triggerLabel='Row actions'
      />
    );
    expect(screen.getByRole('button', { name: 'Row actions' })).toBeTruthy();
    expect(screen.queryByLabelText('Open menu')).toBeNull();
  });
});

describe('ContentContainerStyle', () => {
  it('takes a ViewStyle and hands the same object to the scroller', () => {
    const insets: ViewStyle = {
      paddingBottom: 34,
      shadowOffset: { width: 0, height: 1 },
    };
    const style: ContentContainerStyle = insets;
    render(
      <ContentLayout header={<View />} contentContainerStyle={style}>
        <Text>Body</Text>
      </ContentLayout>
    );
    expect(
      screen.UNSAFE_getByType(ScrollView).props.contentContainerStyle
    ).toBe(insets);
  });
});
