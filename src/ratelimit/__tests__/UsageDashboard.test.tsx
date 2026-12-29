import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react-native';
import { UsageDashboard, formatResetTime } from '../UsageDashboard';
import type { UsageBarConfig } from '../types';

jest.mock('../../index', () => ({
  // Both activation routes, as the real module returns them — a stub would
  // make this suite pass while macOS could not operate the component.
  pressProps: (onPress?: (e?: unknown) => unknown, disabled?: boolean) => ({
    onPress,
    onAccessibilityTap:
      !onPress || disabled ? undefined : () => onPress(undefined),
  }),
  cn: (...args: unknown[]) => args.filter(Boolean).join(' '),
}));

const bars: UsageBarConfig[] = [
  { label: 'Hourly', used: 50, limit: 100 },
  { label: 'Daily', used: 950, limit: 1000 },
  { label: 'Monthly', used: 1234, limit: null },
];

describe('UsageDashboard (web props)', () => {
  it('renders the default title and each bar label', () => {
    render(<UsageDashboard usageBars={bars} />);
    expect(screen.getByText('Usage')).toBeTruthy();
    expect(screen.getByText('Hourly')).toBeTruthy();
    expect(screen.getByText('Daily')).toBeTruthy();
    expect(screen.getByText('Monthly')).toBeTruthy();
  });

  it('shows used / limit, percentage and remaining like the web', () => {
    render(<UsageDashboard usageBars={[bars[0]]} />);
    expect(screen.getByText('50 used / 100 limit')).toBeTruthy();
    expect(screen.getByText('50%')).toBeTruthy();
    expect(screen.getByText('50 remaining')).toBeTruthy();
  });

  it('shows an unlimited bar without percentage or remaining', () => {
    render(<UsageDashboard usageBars={[bars[2]]} />);
    expect(screen.getByText('1,234 used (Unlimited)')).toBeTruthy();
    expect(screen.queryByText(/%$/)).toBeNull();
    expect(screen.queryByText(/remaining/)).toBeNull();
  });

  it('takes localized labels and the current tier name', () => {
    render(
      <UsageDashboard
        usageBars={[bars[0]]}
        currentTierName='Pro'
        labels={{
          title: 'Verbrauch',
          usedLabel: 'genutzt',
          limitLabel: 'Limit',
          remainingLabel: 'übrig',
        }}
      />
    );
    expect(screen.getByText('Verbrauch')).toBeTruthy();
    expect(screen.getByText('Pro')).toBeTruthy();
    expect(screen.getByText('50 genutzt / 100 Limit')).toBeTruthy();
    expect(screen.getByText('50 übrig')).toBeTruthy();
  });

  it('hides percentage and remaining when asked', () => {
    render(
      <UsageDashboard
        usageBars={[bars[0]]}
        showPercentage={false}
        showRemaining={false}
      />
    );
    expect(screen.queryByText('50%')).toBeNull();
    expect(screen.queryByText('50 remaining')).toBeNull();
  });

  it('shows the time to reset', () => {
    const resetsAt = new Date(Date.now() + 90 * 60 * 1000 + 5000).toISOString();
    render(<UsageDashboard usageBars={[{ ...bars[0], resetsAt }]} />);
    expect(screen.getByText('Resets in 1h 30m')).toBeTruthy();
  });

  it('offers no upgrade button without onUpgradeClick', () => {
    render(<UsageDashboard usageBars={bars} />);
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('calls onUpgradeClick and onTrack from the upgrade button', () => {
    const onUpgradeClick = jest.fn();
    const onTrack = jest.fn();
    render(
      <UsageDashboard
        usageBars={bars}
        onUpgradeClick={onUpgradeClick}
        upgradeButtonLabel='Go Pro'
        onTrack={onTrack}
        trackingLabel='usage'
      />
    );
    fireEvent.press(screen.getByRole('button', { name: 'Go Pro' }));
    expect(onUpgradeClick).toHaveBeenCalledTimes(1);
    expect(onTrack).toHaveBeenCalledWith({
      action: 'upgrade_click',
      trackingLabel: 'usage',
      componentName: 'UsageDashboard',
    });
  });
});

describe('formatResetTime', () => {
  const now = new Date('2026-01-01T00:00:00Z');
  const at = (ms: number) => new Date(now.getTime() + ms).toISOString();
  it('formats as the web does', () => {
    expect(formatResetTime(at(-1), now)).toBe('now');
    expect(formatResetTime(at(45 * 60e3), now)).toBe('45m');
    expect(formatResetTime(at(3 * 3600e3), now)).toBe('3h');
    expect(formatResetTime(at(3 * 3600e3 + 20 * 60e3), now)).toBe('3h 20m');
    expect(formatResetTime(at(2 * 86400e3 + 4 * 3600e3), now)).toBe('2d 4h');
    expect(formatResetTime(at(2 * 86400e3), now)).toBe('2d');
  });
});
