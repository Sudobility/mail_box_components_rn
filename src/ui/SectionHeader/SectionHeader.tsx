import * as React from 'react';
import { View, Text, Pressable, ActivityIndicator } from 'react-native';
import { cn } from '../../lib/utils';
import { pressProps } from '../../lib/a11y';

export interface SectionHeaderProps {
  /** The header text/title */
  title: string;
  /** Optional callback for the "+" button */
  onAdd?: () => void;
  /** Optional tooltip/title for the add button */
  addButtonLabel?: string;
  /** Optional loading indicator */
  loading?: boolean;
  /** Right side actions/buttons */
  actions?: React.ReactNode;
  /** Additional className */
  className?: string;
}

/**
 * SectionHeader Component
 *
 * A reusable header component for sections with consistent styling.
 * Displays a title and an optional "+" action button.
 *
 * @example
 * ```tsx
 * <SectionHeader title="Emails" />
 * <SectionHeader
 *   title="Email Accounts"
 *   onAdd={handleAdd}
 *   addButtonLabel="Add account"
 * />
 * ```
 */
export const SectionHeader: React.FC<SectionHeaderProps> = ({
  title,
  onAdd,
  addButtonLabel = 'Add',
  loading,
  actions,
  className,
}) => {
  return (
    <View className={cn('p-4 border-b border-border', className)}>
      {/* Fixed row height so headers line up whether or not they show the add button or spinner (as on the web) */}
      <View className='h-7 flex-row items-center justify-between'>
        <Text
          numberOfLines={1}
          className='min-w-0 flex-1 text-lg font-semibold text-foreground'
        >
          {title}
        </Text>
        <View className='flex-shrink-0 flex-row items-center gap-2'>
          {loading && (
            <ActivityIndicator size='small' className='text-primary' />
          )}
          {actions}
          {onAdd && (
            <Pressable
              {...pressProps(onAdd)}
              className='items-center justify-center p-2 rounded active:bg-muted'
              accessibilityRole='button'
              accessibilityLabel={addButtonLabel}
            >
              <Text className='text-xl text-muted-foreground'>+</Text>
            </Pressable>
          )}
        </View>
      </View>
    </View>
  );
};
