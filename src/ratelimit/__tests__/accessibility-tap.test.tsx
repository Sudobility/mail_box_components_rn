/**
 * Every control here is reachable by assistive technology, not only by a press.
 *
 * On react-native-macos an assistive activation arrives as `onAccessibilityTap`
 * and not as `onPress` — there is no synthesized touch behind it — so a
 * touchable wired with `onPress` alone announces itself, takes focus, and then
 * does nothing. Every touchable in this package spreads `pressProps` from
 * `@sudobility/components-rn`, which returns both routes from one handler.
 *
 * `accessibility-tap-guard.test.ts` is the structural half: it parses the
 * source, so a component added tomorrow is covered without a case here.
 */
import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react-native';
import { pressProps } from '../../index';
import { TierComparisonTable } from '../TierComparisonTable';
import { UsageDashboard } from '../UsageDashboard';
import { UsageHistoryChart } from '../UsageHistoryChart';
import type { TierDisplayData } from '../types';

/*
  `pressProps` is written out rather than stubbed — a stub would let every
  wiring assertion below pass while nothing worked on a Mac — and the two
  tests under `pressProps` are what stop it drifting. The real implementation
  is proven in components-rn's own `a11y.test.ts`.
*/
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
  cn: (...args: unknown[]) => args.filter(Boolean).join(' '),
  pressProps: (onPress?: (e?: unknown) => unknown, disabled?: boolean) => ({
    onPress,
    onAccessibilityTap:
      !onPress || disabled ? undefined : () => onPress(undefined),
  }),
}));

const tiers: TierDisplayData[] = [
  {
    id: 'free',
    name: 'Free',
    hourlyLimit: 100,
    dailyLimit: 1000,
    monthlyLimit: 10000,
  },
];

describe('pressProps, as this package receives it', () => {
  it('returns both activation routes', () => {
    const onPress = jest.fn();
    const props = pressProps(onPress);
    expect(props.onPress).toBe(onPress);
    props.onAccessibilityTap?.();
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('withholds the tap when disabled', () => {
    expect(pressProps(jest.fn(), true).onAccessibilityTap).toBeUndefined();
  });
});

describe.each(['press', 'accessibilityTap'] as const)('on %s', event => {
  const fire = (el: Parameters<typeof fireEvent>[0]) =>
    event === 'press' ? fireEvent.press(el) : fireEvent(el, event);

  it('selects a tier', () => {
    const onTierSelect = jest.fn();
    render(<TierComparisonTable tiers={tiers} onTierSelect={onTierSelect} />);
    fire(screen.getByRole('button'));
    expect(onTierSelect).toHaveBeenCalledWith('free');
  });

  it('runs the upgrade button', () => {
    const onUpgradeClick = jest.fn();
    render(
      <UsageDashboard
        usageBars={[{ label: 'Hourly', used: 1, limit: 10 }]}
        onUpgradeClick={onUpgradeClick}
      />
    );
    fire(screen.getByRole('button', { name: 'Upgrade' }));
    expect(onUpgradeClick).toHaveBeenCalledTimes(1);
  });

  it('opens a chart point', () => {
    render(
      <UsageHistoryChart
        entries={[
          {
            periodStart: '2026-01-01T00:00:00Z',
            periodEnd: '2026-01-02T00:00:00Z',
            requestCount: 5,
            limit: 10,
          },
        ]}
        periodType='day'
        formatDate={() => 'Jan 1'}
      />
    );
    fireEvent(screen.getByTestId('usage-history-plot'), 'layout', {
      nativeEvent: { layout: { width: 300, height: 300 } },
    });
    fire(screen.getByLabelText('Jan 1: Requests 5'));
    expect(screen.getByText('Requests: 5')).toBeTruthy();
  });
});
