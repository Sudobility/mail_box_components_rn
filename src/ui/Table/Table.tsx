import * as React from 'react';
import { View, Text, ScrollView, Pressable } from 'react-native';
import { cn } from '../../lib/utils';
import { ui, designTokens } from '@sudobility/design';
import { pressProps } from '../../lib/a11y';
import { toDimension } from '../../lib/web-content';

export interface TableColumn<T> {
  /** Column key */
  key: string;
  /** Column label */
  label: React.ReactNode;
  /** Render cell content */
  render?: (row: T, index: number) => React.ReactNode;
  /** Column width: points, or a web length (`'120px'`, `'25%'`, `'8rem'`). */
  width?: number | string;
  /** Sortable column */
  sortable?: boolean;
  /** Align content */
  align?: 'left' | 'center' | 'right';
}

export interface TableProps<T> {
  /** Table columns */
  columns: TableColumn<T>[];
  /** Table data */
  data: T[];
  /** Row key extractor */
  keyExtractor: (row: T, index: number) => string;
  /** Sort configuration */
  sort?: {
    column: string;
    direction: 'asc' | 'desc';
  };
  /** Sort handler */
  onSort?: (column: string) => void;
  /** Row click handler */
  onRowClick?: (row: T, index: number) => void;
  /** @deprecated Use `onRowClick`. Removed in the next release. */
  onRowPress?: (row: T, index: number) => void;
  /** Striped rows */
  striped?: boolean;
  /** Compact mode */
  compact?: boolean;
  /** Show border */
  bordered?: boolean;
  /** Empty state message */
  emptyMessage?: string;
  /** The table's accessible name, as the web `<table aria-label>`. */
  'aria-label'?: string;
  /** Additional className */
  className?: string;
}

/**
 * Table Component
 *
 * Data table with sorting and customization for React Native.
 * Generic component supporting any data type.
 *
 * @example
 * ```tsx
 * <Table
 *   columns={[
 *     { key: 'name', label: 'Name', sortable: true },
 *     { key: 'email', label: 'Email' },
 *     { key: 'role', label: 'Role', align: 'center' }
 *   ]}
 *   data={users}
 *   keyExtractor={(user) => user.id}
 *   sort={sort}
 *   onSort={handleSort}
 *   onRowClick={handleRowPress}
 * />
 * ```
 */
// Web's constraint, so one row type fits both: an interface row (no index
// signature) satisfies Record<string, any> but not Record<string, unknown>.
export function Table<T extends Record<string, any>>({
  columns,
  data,
  keyExtractor,
  sort,
  onSort,
  onRowClick,
  onRowPress,
  striped = false,
  compact = false,
  bordered = false,
  emptyMessage = 'No data available',
  'aria-label': ariaLabel,
  className,
}: TableProps<T>) {
  const handleSort = (column: TableColumn<T>) => {
    if (column.sortable && onSort) {
      onSort(column.key);
    }
  };

  const alignClasses = {
    left: 'items-start',
    center: 'items-center',
    right: 'items-end',
  };

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={true}
      accessibilityLabel={ariaLabel}
      className={cn('w-full', className)}
    >
      <View className='flex-1'>
        {/* Header -- using DS table.thead */}
        <View
          className={cn('flex-row', ui.table.thead, 'border-b border-border')}
        >
          {columns.map(column => (
            <Pressable
              key={column.key}
              {...pressProps(
                () => column.sortable && handleSort(column),
                !column.sortable
              )}
              disabled={!column.sortable}
              className={cn(
                compact ? 'px-3 py-2' : 'px-4 py-3',
                bordered && 'border-r border-border last:border-r-0'
              )}
              style={{ width: toDimension(column.width) }}
              accessibilityRole='button'
              accessibilityLabel={`Sort by ${column.label}`}
            >
              <View
                className={cn(
                  'flex-row items-center gap-2',
                  alignClasses[column.align || 'left']
                )}
              >
                <Text
                  className={cn(
                    designTokens.typography.size.xs,
                    designTokens.typography.weight.medium,
                    'text-muted-foreground',
                    designTokens.typography.transform.uppercase,
                    designTokens.typography.tracking.wider
                  )}
                >
                  {column.label}
                </Text>
                {column.sortable && sort?.column === column.key && (
                  <Text className='text-xs text-muted-foreground'>
                    {sort.direction === 'asc' ? '↑' : '↓'}
                  </Text>
                )}
              </View>
            </Pressable>
          ))}
        </View>

        {/* Body -- using DS table.tr */}
        <View className={ui.table.tr}>
          {data.length === 0 ? (
            <View className='px-4 py-8'>
              <Text className='text-center text-sm text-muted-foreground'>
                {emptyMessage}
              </Text>
            </View>
          ) : (
            data.map((row, rowIndex) => (
              <Pressable
                key={keyExtractor(row, rowIndex)}
                {...pressProps(
                  () => {
                    onRowClick?.(row, rowIndex);
                    onRowPress?.(row, rowIndex);
                  },
                  !(onRowClick || onRowPress)
                )}
                disabled={!(onRowClick || onRowPress)}
                className={cn(
                  'flex-row',
                  'border-b border-border',
                  striped && rowIndex % 2 === 1 && ui.table.trAlt
                )}
                accessibilityRole={onRowClick || onRowPress ? 'button' : 'none'}
              >
                {columns.map(column => (
                  <View
                    key={column.key}
                    className={cn(
                      compact ? 'px-3 py-2' : 'px-4 py-3',
                      alignClasses[column.align || 'left'],
                      bordered && 'border-r border-border last:border-r-0'
                    )}
                    style={{ width: toDimension(column.width) }}
                  >
                    {column.render ? (
                      column.render(row, rowIndex)
                    ) : (
                      <Text
                        className={cn(
                          designTokens.typography.size.sm,
                          'text-foreground'
                        )}
                      >
                        {String(row[column.key] ?? '')}
                      </Text>
                    )}
                  </View>
                ))}
              </Pressable>
            ))
          )}
        </View>
      </View>
    </ScrollView>
  );
}
