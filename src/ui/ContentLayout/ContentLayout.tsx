import * as React from 'react';
import {
  RefreshControl,
  ScrollView,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { cn } from '../../lib/utils';

export interface ContentLayoutProps {
  /**
   * Fixed header region, pinned above the scrolling content. The consumer
   * owns its content, background, padding, and styling.
   */
  header: React.ReactNode;
  /**
   * Scrollable content region that fills the space between the header and
   * footer. The consumer owns its content and padding.
   */
  children: React.ReactNode;
  /**
   * Optional fixed footer region, pinned below the scrolling content. The
   * consumer owns its content, background, padding, and styling.
   */
  footer?: React.ReactNode;
  /** Optional class for the root container. */
  className?: string;
  /** Optional class for the content region (the scroll content). */
  contentClassName?: string;
  /**
   * React Native only: style of the scroll content, e.g. the host's
   * safe-area scroll insets.
   */
  contentContainerStyle?: StyleProp<ViewStyle>;
  /**
   * React Native only: pull to refresh. Shown when `onRefresh` is given;
   * `refreshing` drives the indicator.
   */
  onRefresh?: () => void;
  refreshing?: boolean;
  testID?: string;
}

/**
 * ContentLayout Component
 *
 * The React Native counterpart of the web's `ContentLayout`: a header pinned
 * to the top, a scrollable content region in the middle, and an optional
 * footer pinned to the bottom. It draws nothing and adds no padding of its
 * own: every visual concern belongs to the header / content / footer the
 * consumer provides.
 *
 * On the web the component relies on a scrolling ancestor (`position:
 * sticky`); a React Native view does not scroll by itself, so here the
 * content region is the `ScrollView`, and the header and footer sit outside
 * it. Fill a height-bounded parent (a screen) with it.
 *
 * @example
 * ```tsx
 * <ContentLayout header={<PageTitle />} footer={<Actions />}>
 *   <Content />
 * </ContentLayout>
 * ```
 */
export const ContentLayout: React.FC<ContentLayoutProps> = ({
  header,
  children,
  footer,
  className,
  contentClassName,
  contentContainerStyle,
  onRefresh,
  refreshing = false,
  testID,
}) => {
  return (
    <View className={cn('flex-1', className)} testID={testID}>
      <View className='shrink-0'>{header}</View>
      <ScrollView
        className='flex-1'
        contentContainerClassName={contentClassName}
        contentContainerStyle={contentContainerStyle}
        keyboardShouldPersistTaps='handled'
        refreshControl={
          onRefresh ? (
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
          ) : undefined
        }
      >
        {children}
      </ScrollView>
      {footer != null && <View className='shrink-0'>{footer}</View>}
    </View>
  );
};

ContentLayout.displayName = 'ContentLayout';
