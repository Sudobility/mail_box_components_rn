import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react-native';
import { TierComparisonTable } from '../TierComparisonTable';
import type { TierDisplayData } from '../types';

jest.mock('../../index', () => ({
  pressProps: (onPress?: (e?: unknown) => unknown, disabled?: boolean) => ({
    onPress,
    onAccessibilityTap:
      !onPress || disabled ? undefined : () => onPress(undefined),
  }),
  cn: (...args: unknown[]) => args.filter(Boolean).join(' '),
}));

const tiers: TierDisplayData[] = [
  {
    id: 'free',
    name: 'Free',
    hourlyLimit: 100,
    dailyLimit: 1000,
    monthlyLimit: 10000,
    isCurrent: true,
  },
  {
    id: 'pro',
    name: 'Pro',
    hourlyLimit: 1000,
    dailyLimit: 10000,
    monthlyLimit: null,
    isHighlighted: true,
  },
];

describe('TierComparisonTable (web props)', () => {
  it('renders default title, headers and tier names', () => {
    render(<TierComparisonTable tiers={tiers} />);
    expect(screen.getByText('Plan Comparison')).toBeTruthy();
    // The header row is hidden from screen readers: each row reads its own
    // headers (see 'reads a row as one sentence').
    const hidden = { includeHiddenElements: true };
    for (const header of ['Plan', 'Hourly', 'Daily', 'Monthly']) {
      expect(screen.getByText(header, hidden)).toBeTruthy();
    }
    expect(screen.getByText('Free')).toBeTruthy();
    expect(screen.getByText('Pro')).toBeTruthy();
  });

  it('formats limits and shows null as unlimited', () => {
    render(<TierComparisonTable tiers={tiers} />);
    expect(screen.getAllByText('1,000')).toHaveLength(2);
    expect(screen.getAllByText('10,000')).toHaveLength(2);
    expect(screen.getByText('Unlimited')).toBeTruthy();
  });

  it('uses a custom formatter and labels', () => {
    render(
      <TierComparisonTable
        tiers={tiers}
        formatNumber={n => `${n / 1000}k`}
        labels={{
          title: 'Pläne',
          unlimitedLabel: '∞',
          currentTierBadge: 'Aktuell',
        }}
      />
    );
    expect(screen.getByText('Pläne')).toBeTruthy();
    expect(screen.getByText('0.1k')).toBeTruthy();
    expect(screen.getByText('∞')).toBeTruthy();
    expect(screen.getByText('Aktuell')).toBeTruthy();
  });

  it('badges the current tier', () => {
    render(<TierComparisonTable tiers={tiers} />);
    expect(screen.getByText('Current')).toBeTruthy();
  });

  it('has no controls when nothing listens', () => {
    render(<TierComparisonTable tiers={tiers} />);
    expect(screen.queryAllByRole('button')).toHaveLength(0);
  });

  it('passes the tier id to onTierSelect, and tracks', () => {
    const onTierSelect = jest.fn();
    const onTrack = jest.fn();
    render(
      <TierComparisonTable
        tiers={tiers}
        onTierSelect={onTierSelect}
        onTrack={onTrack}
      />
    );
    const rows = screen.getAllByRole('button');
    expect(rows).toHaveLength(2);
    fireEvent.press(rows[1]);
    expect(onTierSelect).toHaveBeenCalledWith('pro');
    expect(onTrack).toHaveBeenCalledWith({
      action: 'tier_select',
      trackingLabel: undefined,
      componentName: 'TierComparisonTable',
    });
  });

  it('reads a row as one sentence', () => {
    render(<TierComparisonTable tiers={tiers} onTierSelect={jest.fn()} />);
    expect(
      screen.getByLabelText(
        'Pro, Hourly 1,000, Daily 10,000, Monthly Unlimited'
      )
    ).toBeTruthy();
  });
});
