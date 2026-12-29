import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react-native';
import { UsageHistoryChart } from '../UsageHistoryChart';
import type { HistoryEntryData } from '../types';

// The shared mock (jest.mocks.cjs) names only Svg and Path; the chart draws
// lines and circles too.
jest.mock('react-native-svg', () => {
  const { View } = require('react-native');
  return {
    __esModule: true,
    default: View,
    Svg: View,
    Path: View,
    Line: View,
    Circle: View,
    Polyline: View,
  };
});

jest.mock('../../index', () => ({
  pressProps: (onPress?: (e?: unknown) => unknown, disabled?: boolean) => ({
    onPress,
    onAccessibilityTap:
      !onPress || disabled ? undefined : () => onPress(undefined),
  }),
  cn: (...args: unknown[]) => args.filter(Boolean).join(' '),
}));

const entries: HistoryEntryData[] = [
  {
    periodStart: '2026-01-01T00:00:00Z',
    periodEnd: '2026-01-02T00:00:00Z',
    requestCount: 40,
    limit: 100,
  },
  {
    periodStart: '2026-01-02T00:00:00Z',
    periodEnd: '2026-01-03T00:00:00Z',
    requestCount: 75,
    limit: 100,
  },
];

const formatDate = (d: string) => d.slice(5, 10);

function layout() {
  // The plot is drawn once it knows its width.
  fireEvent(screen.getByTestId('usage-history-plot'), 'layout', {
    nativeEvent: { layout: { width: 320, height: 300 } },
  });
}

describe('UsageHistoryChart (web props)', () => {
  it('shows the no-data label without entries', () => {
    render(<UsageHistoryChart entries={[]} periodType='day' />);
    expect(screen.getByText('No usage data available')).toBeTruthy();
  });

  it('renders the title, legend and period labels', () => {
    render(
      <UsageHistoryChart
        entries={entries}
        periodType='day'
        formatDate={formatDate}
      />
    );
    layout();
    expect(screen.getByText('Usage History')).toBeTruthy();
    expect(screen.getByText('Requests')).toBeTruthy();
    expect(screen.getByText('Limit')).toBeTruthy();
    expect(screen.getByText('01-01')).toBeTruthy();
    expect(screen.getByText('01-02')).toBeTruthy();
  });

  it('drops the limit from the legend when showLimitLine is false', () => {
    render(
      <UsageHistoryChart
        entries={entries}
        periodType='day'
        showLimitLine={false}
      />
    );
    expect(screen.queryByText('Limit')).toBeNull();
  });

  it('passes periodType to formatDate', () => {
    const fmt = jest.fn(() => 'x');
    render(
      <UsageHistoryChart entries={entries} periodType='hour' formatDate={fmt} />
    );
    expect(fmt).toHaveBeenCalledWith('2026-01-01T00:00:00Z', 'hour');
  });

  it('shows a point’s requests and limit when pressed', () => {
    render(
      <UsageHistoryChart
        entries={entries}
        periodType='day'
        formatDate={formatDate}
        labels={{ requestsLabel: 'Anfragen', limitLabel: 'Grenze' }}
      />
    );
    layout();
    fireEvent.press(screen.getByLabelText('01-02: Anfragen 75'));
    expect(screen.getByText('Anfragen: 75')).toBeTruthy();
    expect(screen.getByText('Grenze: 100')).toBeTruthy();
  });
});
