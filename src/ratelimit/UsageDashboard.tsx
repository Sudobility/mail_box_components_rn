/**
 * UsageDashboard: one bar per rate-limit period (used / limit, remaining,
 * time to reset) with an optional upgrade button.
 *
 * RN counterpart of the web's `UsageDashboard`
 * (`@sudobility/components/ratelimit`): the same props, drawn with semantic
 * colour classes. It does not scroll; put it in the screen's `ScrollView`.
 */
import React from 'react';
import { View, Text, Pressable } from 'react-native';
import { cn, pressProps } from '../index';
import type {
  UsageDashboardProps,
  UsageBarConfig,
  UsageBarColor,
} from './types';

const barColorClass: Record<UsageBarColor, string> = {
  blue: 'bg-primary',
  green: 'bg-success',
  yellow: 'bg-warning',
  red: 'bg-destructive',
  purple: 'bg-accent',
};

function getPercentage(used: number, limit: number | null): number {
  if (limit === null || limit === 0) return 0;
  return Math.min(100, (used / limit) * 100);
}

function getAutoColor(used: number, limit: number | null): UsageBarColor {
  if (limit === null) return 'green';
  const percentage = getPercentage(used, limit);
  if (percentage >= 90) return 'red';
  if (percentage >= 70) return 'yellow';
  return 'blue';
}

/** Time until `resetsAt`, as the web shows it: `45m`, `3h 20m`, `2d 4h`. */
export function formatResetTime(resetsAt: string, now = new Date()): string {
  const diffMs = new Date(resetsAt).getTime() - now.getTime();
  if (diffMs <= 0) return 'now';

  const diffMinutes = Math.floor(diffMs / (1000 * 60));
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  if (diffMinutes < 60) return `${diffMinutes}m`;
  if (diffHours < 24) {
    const mins = diffMinutes % 60;
    return mins > 0 ? `${diffHours}h ${mins}m` : `${diffHours}h`;
  }
  const hours = diffHours % 24;
  return hours > 0 ? `${diffDays}d ${hours}h` : `${diffDays}d`;
}

interface BarLabels {
  usedLabel: string;
  limitLabel: string;
  unlimitedLabel: string;
  remainingLabel: string;
  resetsLabel: string;
}

function UsageBar({
  config,
  showPercentage,
  showRemaining,
  labels,
}: {
  config: UsageBarConfig;
  showPercentage: boolean;
  showRemaining: boolean;
  labels: BarLabels;
}) {
  const { label, used, limit, color, resetsAt } = config;
  const percentage = getPercentage(used, limit);
  const barColor = color ?? getAutoColor(used, limit);
  const remaining = limit !== null ? Math.max(0, limit - used) : null;

  const summary =
    limit === null
      ? `${used.toLocaleString()} ${labels.usedLabel} (${labels.unlimitedLabel})`
      : `${used.toLocaleString()} ${labels.usedLabel} / ${limit.toLocaleString()} ${labels.limitLabel}`;

  return (
    <View
      className='gap-2'
      accessible
      accessibilityRole={limit === null ? undefined : 'progressbar'}
      accessibilityLabel={`${label}: ${summary}`}
      accessibilityValue={
        limit === null
          ? undefined
          : { min: 0, max: 100, now: Math.round(percentage) }
      }
    >
      <View className='flex-row items-center justify-between gap-2'>
        <Text className='text-sm font-medium text-foreground'>{label}</Text>
        <Text className='flex-shrink text-right text-sm text-muted-foreground'>
          {summary}
        </Text>
      </View>

      {limit === null ? (
        <View className='h-3 w-full rounded-full bg-success/10'>
          <View className='h-full w-full rounded-full bg-success/20' />
        </View>
      ) : (
        <View>
          <View className='h-3 w-full overflow-hidden rounded-full bg-muted'>
            <View
              className={cn('h-full rounded-full', barColorClass[barColor])}
              style={{ width: `${percentage}%` }}
            />
          </View>
          {showPercentage && (
            <Text className='mt-1 self-end text-xs text-muted-foreground'>
              {percentage.toFixed(0)}%
            </Text>
          )}
        </View>
      )}

      <View className='flex-row items-center justify-between'>
        {showRemaining && remaining !== null ? (
          <Text className='text-xs text-muted-foreground'>
            {remaining.toLocaleString()} {labels.remainingLabel}
          </Text>
        ) : (
          <View />
        )}
        {resetsAt ? (
          <Text className='text-xs text-muted-foreground'>
            {labels.resetsLabel} {formatResetTime(resetsAt)}
          </Text>
        ) : null}
      </View>
    </View>
  );
}

const defaultLabels = {
  title: 'Usage',
  usedLabel: 'used',
  limitLabel: 'limit',
  unlimitedLabel: 'Unlimited',
  remainingLabel: 'remaining',
  resetsLabel: 'Resets in',
};

export const UsageDashboard: React.FC<UsageDashboardProps> = ({
  usageBars,
  currentTierName,
  labels: customLabels,
  onUpgradeClick,
  upgradeButtonLabel = 'Upgrade',
  className,
  showPercentage = true,
  showRemaining = true,
  onTrack,
  trackingLabel,
  componentName = 'UsageDashboard',
}) => {
  const labels = { ...defaultLabels, ...customLabels };

  const handleUpgradeClick = () => {
    onTrack?.({ action: 'upgrade_click', trackingLabel, componentName });
    onUpgradeClick?.();
  };

  return (
    <View
      className={cn('rounded-lg border border-border bg-card p-6', className)}
    >
      <View className='mb-6 flex-row items-center justify-between gap-4'>
        <View className='flex-shrink'>
          <Text
            className='text-lg font-semibold text-foreground'
            accessibilityRole='header'
          >
            {labels.title}
          </Text>
          {currentTierName ? (
            <Text className='text-sm text-muted-foreground'>
              {currentTierName}
            </Text>
          ) : null}
        </View>
        {onUpgradeClick && (
          <Pressable
            {...pressProps(handleUpgradeClick)}
            accessibilityRole='button'
            accessibilityLabel={upgradeButtonLabel}
            className='min-h-[44px] justify-center rounded-md bg-primary px-4 py-2 active:opacity-80'
          >
            <Text className='text-sm font-medium text-primary-foreground'>
              {upgradeButtonLabel}
            </Text>
          </Pressable>
        )}
      </View>

      <View className='gap-6'>
        {usageBars.map((bar, index) => (
          <UsageBar
            key={`${bar.label}-${index}`}
            config={bar}
            showPercentage={showPercentage}
            showRemaining={showRemaining}
            labels={{
              usedLabel: labels.usedLabel ?? defaultLabels.usedLabel,
              limitLabel: labels.limitLabel ?? defaultLabels.limitLabel,
              unlimitedLabel:
                labels.unlimitedLabel ?? defaultLabels.unlimitedLabel,
              remainingLabel:
                labels.remainingLabel ?? defaultLabels.remainingLabel,
              resetsLabel: labels.resetsLabel ?? defaultLabels.resetsLabel,
            }}
          />
        ))}
      </View>
    </View>
  );
};

export default UsageDashboard;
