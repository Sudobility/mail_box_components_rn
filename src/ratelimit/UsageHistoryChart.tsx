/**
 * UsageHistoryChart: requests per period as a line, with the period's limit
 * as a dashed line.
 *
 * RN counterpart of the web's `UsageHistoryChart`
 * (`@sudobility/components/ratelimit`, a recharts `LineChart`): the same
 * props, drawn with react-native-svg. The line and limit take the theme's
 * `primary` / `destructive` through their class unless `barColor` /
 * `limitLineColor` give a colour. In place of the web's hover tooltip, a
 * point is a control: pressing it shows that period's requests and limit
 * under the chart. It does not scroll; put it in the screen's `ScrollView`.
 */
import React, { useMemo, useState } from 'react';
import { View, Text, Pressable } from 'react-native';
import type { LayoutChangeEvent } from 'react-native';
import Svg, { Circle, Line, Polyline } from 'react-native-svg';
import { cn, pressProps } from '../index';
import '../lib/svg-interop';
import type { UsageHistoryChartProps, PeriodType } from './types';

const defaultLabels = {
  title: 'Usage History',
  requestsLabel: 'Requests',
  limitLabel: 'Limit',
  periodLabel: 'Period',
  noDataLabel: 'No usage data available',
};

function defaultFormatDate(dateString: string, periodType: PeriodType): string {
  const date = new Date(dateString);
  switch (periodType) {
    case 'hour':
      return date.toLocaleTimeString(undefined, {
        hour: '2-digit',
        minute: '2-digit',
      });
    case 'day':
      return date.toLocaleDateString(undefined, {
        month: 'short',
        day: 'numeric',
      });
    case 'month':
      return date.toLocaleDateString(undefined, {
        month: 'short',
        year: 'numeric',
      });
    default:
      return dateString;
  }
}

/** Space for the y-axis labels, left of the plot. */
const AXIS_WIDTH = 44;
/** Room above and below the plot so points are not clipped. */
const PAD = 8;
/** Width of a point's touch target (WCAG 2.5.8: at least 24, here 44). */
const HIT = 44;

export const UsageHistoryChart: React.FC<UsageHistoryChartProps> = ({
  entries,
  periodType,
  labels: customLabels,
  height = 300,
  className,
  formatDate = defaultFormatDate,
  barColor,
  limitLineColor,
  showLimitLine = true,
}) => {
  const labels = { ...defaultLabels, ...customLabels };
  const [width, setWidth] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);

  const chartData = useMemo(
    () =>
      entries.map(entry => ({
        name: formatDate(entry.periodStart, periodType),
        requests: entry.requestCount,
      })),
    [entries, formatDate, periodType]
  );

  // The limit is the same across a period type's entries, as on web.
  const limitValue = useMemo(() => {
    const firstWithLimit = entries.find(e => e.limit !== null);
    return firstWithLimit?.limit ?? null;
  }, [entries]);

  const maxValue = useMemo(() => {
    const maxRequests = Math.max(...entries.map(e => e.requestCount), 0);
    return Math.max(maxRequests, limitValue ?? 0) * 1.1 || 1;
  }, [entries, limitValue]);

  if (entries.length === 0) {
    return (
      <View
        className={cn(
          'items-center justify-center rounded-lg border border-border bg-card p-6',
          className
        )}
        style={{ height }}
      >
        <Text className='text-muted-foreground'>{labels.noDataLabel}</Text>
      </View>
    );
  }

  const plotWidth = Math.max(0, width - AXIS_WIDTH);
  const plotHeight = Math.max(0, height - PAD * 2);
  const xOf = (i: number) =>
    chartData.length === 1
      ? plotWidth / 2
      : PAD + (i * (plotWidth - PAD * 2)) / (chartData.length - 1);
  const yOf = (v: number) => PAD + plotHeight - (v / maxValue) * plotHeight;
  const points = chartData.map((d, i) => `${xOf(i)},${yOf(d.requests)}`);
  const showLimit = showLimitLine && limitValue !== null;

  // The line and limit colour: a caller's colour, else the theme's class.
  const lineSvg = barColor
    ? { color: barColor }
    : { className: 'text-primary' };
  const limitSvg = limitLineColor
    ? { color: limitLineColor }
    : { className: 'text-destructive' };
  const ticks = [maxValue, maxValue / 2, 0];
  const labelIdx = Array.from(
    new Set([0, Math.floor((chartData.length - 1) / 2), chartData.length - 1])
  );
  const sel = selected !== null ? chartData[selected] : undefined;

  return (
    <View
      className={cn('rounded-lg border border-border bg-card p-6', className)}
    >
      {labels.title ? (
        <Text
          className='mb-4 text-lg font-semibold text-foreground'
          accessibilityRole='header'
        >
          {labels.title}
        </Text>
      ) : null}

      <View
        style={{ height }}
        testID='usage-history-plot'
        onLayout={(e: LayoutChangeEvent) =>
          setWidth(e.nativeEvent.layout.width)
        }
      >
        {/* y axis */}
        {ticks.map(t => (
          <Text
            key={t}
            className='absolute left-0 text-xs text-muted-foreground'
            style={{ top: yOf(t) - 8, width: AXIS_WIDTH - 6 }}
            numberOfLines={1}
          >
            {Math.round(t).toLocaleString()}
          </Text>
        ))}

        {width > 0 && (
          <View
            className='absolute top-0 bottom-0'
            style={{ left: AXIS_WIDTH, width: plotWidth }}
            importantForAccessibility='no-hide-descendants'
            accessibilityElementsHidden
          >
            <Svg
              width={plotWidth}
              height={height}
              className='absolute text-border'
            >
              {ticks.map(t => (
                <Line
                  key={t}
                  x1={0}
                  x2={plotWidth}
                  y1={yOf(t)}
                  y2={yOf(t)}
                  stroke='currentColor'
                  strokeDasharray='3 3'
                />
              ))}
            </Svg>
            {showLimit && (
              <Svg
                width={plotWidth}
                height={height}
                {...limitSvg}
                style={{ position: 'absolute' }}
              >
                <Line
                  x1={0}
                  x2={plotWidth}
                  y1={yOf(limitValue ?? 0)}
                  y2={yOf(limitValue ?? 0)}
                  stroke='currentColor'
                  strokeDasharray='5 5'
                  strokeWidth={2}
                />
              </Svg>
            )}
            <Svg
              width={plotWidth}
              height={height}
              {...lineSvg}
              style={{ position: 'absolute' }}
            >
              <Polyline
                points={points.join(' ')}
                fill='none'
                stroke='currentColor'
                strokeWidth={2}
              />
              {chartData.map((d, i) => (
                <Circle
                  key={i}
                  cx={xOf(i)}
                  cy={yOf(d.requests)}
                  r={selected === i ? 6 : 4}
                  fill='currentColor'
                />
              ))}
            </Svg>
          </View>
        )}

        {/* One touch target per point, over the plot. */}
        {width > 0 &&
          chartData.map((d, i) => (
            <Pressable
              key={i}
              {...pressProps(() => setSelected(selected === i ? null : i))}
              accessibilityRole='button'
              accessibilityLabel={`${d.name}: ${labels.requestsLabel} ${d.requests.toLocaleString()}`}
              accessibilityState={{ selected: selected === i }}
              className='absolute top-0 bottom-0'
              style={{ left: AXIS_WIDTH + xOf(i) - HIT / 2, width: HIT }}
            />
          ))}
      </View>

      {/* x axis: first, middle and last period */}
      <View className='mt-1 flex-row' style={{ paddingLeft: AXIS_WIDTH }}>
        {labelIdx.map((i, n) => (
          <Text
            key={i}
            className={cn(
              'flex-1 text-xs text-muted-foreground',
              n === 0
                ? 'text-left'
                : n === labelIdx.length - 1
                  ? 'text-right'
                  : 'text-center'
            )}
            numberOfLines={1}
          >
            {chartData[i].name}
          </Text>
        ))}
      </View>

      {sel && (
        <View className='mt-3 rounded-lg border border-border bg-card p-3'>
          <Text className='mb-1 text-sm font-medium text-foreground'>
            {sel.name}
          </Text>
          <Text className='text-sm text-muted-foreground'>
            {labels.requestsLabel}: {sel.requests.toLocaleString()}
          </Text>
          {limitValue !== null && (
            <Text className='text-sm text-muted-foreground'>
              {labels.limitLabel}: {limitValue.toLocaleString()}
            </Text>
          )}
        </View>
      )}

      {/* Legend */}
      <View className='mt-4 flex-row items-center justify-center gap-6'>
        <View className='flex-row items-center gap-2'>
          <View
            className={cn('h-0.5 w-4 rounded', !barColor && 'bg-primary')}
            style={barColor ? { backgroundColor: barColor } : undefined}
          />
          <Text className='text-sm text-muted-foreground'>
            {labels.requestsLabel}
          </Text>
        </View>
        {showLimit && (
          <View className='flex-row items-center gap-2'>
            <View
              className={cn('h-0.5 w-4', !limitLineColor && 'bg-destructive')}
              style={
                limitLineColor ? { backgroundColor: limitLineColor } : undefined
              }
            />
            <Text className='text-sm text-muted-foreground'>
              {labels.limitLabel}
            </Text>
          </View>
        )}
      </View>
    </View>
  );
};

export default UsageHistoryChart;
