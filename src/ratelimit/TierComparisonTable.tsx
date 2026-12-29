/**
 * TierComparisonTable: the hourly, daily and monthly limits of each tier,
 * with the current tier badged.
 *
 * RN counterpart of the web's `TierComparisonTable`
 * (`@sudobility/components/ratelimit`): the same props, drawn with semantic
 * colour classes. A row is a control only when `onTierSelect` or `onTrack`
 * is given (on web every row takes the click; with neither there is nothing
 * for it to do). It does not scroll vertically; put it in the screen's
 * `ScrollView`.
 */
import React from 'react';
import { View, Text, Pressable } from 'react-native';
import { cn, pressProps } from '../index';
import type { TierComparisonTableProps, TierDisplayData } from './types';

const defaultLabels = {
  title: 'Plan Comparison',
  tierHeader: 'Plan',
  hourlyHeader: 'Hourly',
  dailyHeader: 'Daily',
  monthlyHeader: 'Monthly',
  unlimitedLabel: 'Unlimited',
  currentTierBadge: 'Current',
};

function defaultFormatNumber(n: number): string {
  return n.toLocaleString();
}

const headerText =
  'text-xs font-medium uppercase tracking-wider text-muted-foreground';

export const TierComparisonTable: React.FC<TierComparisonTableProps> = ({
  tiers,
  labels: customLabels,
  onTierSelect,
  className,
  formatNumber = defaultFormatNumber,
  onTrack,
  trackingLabel,
  componentName = 'TierComparisonTable',
}) => {
  const labels = { ...defaultLabels, ...customLabels };
  const selectable = Boolean(onTierSelect || onTrack);

  const handleTierSelect = (tierId: string) => {
    onTrack?.({ action: 'tier_select', trackingLabel, componentName });
    onTierSelect?.(tierId);
  };

  const formatLimit = (limit: number | null): string =>
    limit === null
      ? (labels.unlimitedLabel ?? defaultLabels.unlimitedLabel)
      : formatNumber(limit);

  const limitCell = (limit: number | null) => (
    <View className='flex-1 items-end'>
      <Text
        className={cn(
          'text-sm',
          limit === null ? 'font-medium text-success' : 'text-muted-foreground'
        )}
      >
        {formatLimit(limit)}
      </Text>
    </View>
  );

  const renderRow = (tier: TierDisplayData, index: number) => {
    const rowClass = cn(
      'flex-row items-center gap-2 px-4 py-4',
      index > 0 && 'border-t border-border',
      tier.isHighlighted && 'bg-primary/10',
      tier.isCurrent && 'bg-success/10'
    );
    const content = (
      <>
        <View className='flex-[1.4] flex-row flex-wrap items-center gap-2'>
          <Text
            className={cn(
              'text-sm font-medium',
              tier.isCurrent
                ? 'text-success'
                : tier.isHighlighted
                  ? 'text-primary'
                  : 'text-foreground'
            )}
          >
            {tier.name}
          </Text>
          {tier.isCurrent && (
            <View className='rounded-full bg-success/10 px-2 py-0.5'>
              <Text className='text-xs font-medium text-success'>
                {labels.currentTierBadge}
              </Text>
            </View>
          )}
        </View>
        {limitCell(tier.hourlyLimit)}
        {limitCell(tier.dailyLimit)}
        {limitCell(tier.monthlyLimit)}
      </>
    );
    const summary = [
      tier.name,
      tier.isCurrent ? labels.currentTierBadge : null,
      `${labels.hourlyHeader} ${formatLimit(tier.hourlyLimit)}`,
      `${labels.dailyHeader} ${formatLimit(tier.dailyLimit)}`,
      `${labels.monthlyHeader} ${formatLimit(tier.monthlyLimit)}`,
    ]
      .filter(Boolean)
      .join(', ');

    if (!selectable) {
      return (
        <View
          key={tier.id}
          className={rowClass}
          accessible
          accessibilityLabel={summary}
        >
          {content}
        </View>
      );
    }
    return (
      <Pressable
        key={tier.id}
        {...pressProps(() => handleTierSelect(tier.id))}
        accessibilityRole='button'
        accessibilityLabel={summary}
        accessibilityState={{ selected: Boolean(tier.isCurrent) }}
        className={cn(rowClass, 'active:bg-muted')}
      >
        {content}
      </Pressable>
    );
  };

  return (
    <View
      className={cn(
        'overflow-hidden rounded-lg border border-border bg-card',
        className
      )}
    >
      {labels.title ? (
        <View className='border-b border-border px-6 py-4'>
          <Text
            className='text-lg font-semibold text-foreground'
            accessibilityRole='header'
          >
            {labels.title}
          </Text>
        </View>
      ) : null}

      <View
        className='flex-row items-center gap-2 border-b border-border bg-muted px-4 py-3'
        importantForAccessibility='no-hide-descendants'
        accessibilityElementsHidden
      >
        <Text className={cn('flex-[1.4]', headerText)}>
          {labels.tierHeader}
        </Text>
        <Text className={cn('flex-1 text-right', headerText)}>
          {labels.hourlyHeader}
        </Text>
        <Text className={cn('flex-1 text-right', headerText)}>
          {labels.dailyHeader}
        </Text>
        <Text className={cn('flex-1 text-right', headerText)}>
          {labels.monthlyHeader}
        </Text>
      </View>

      {tiers.map(renderRow)}
    </View>
  );
};

export default TierComparisonTable;
