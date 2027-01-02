import * as React from 'react';
import {
  RefreshControl,
  ScrollView,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { cn } from '../../lib/utils';

/**
 * Style of the scroll content: a React Native style (a `ViewStyle`, such as
 * the host's safe-area scroll insets, or any `StyleProp`), or the style
 * object shared code holds. The web's `ContentLayout` and `@sudobility/ui`'s
 * contract type theirs as `object` (they cannot name React Native's types),
 * so any object is taken here too and handed to the `ScrollView` as is.
 */
export type ContentContainerStyle = StyleProp<ViewStyle> | object;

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
   * Style of the scroll content, e.g. the host's safe-area scroll insets.
   * On the web it is the content region's inline style.
   */
  contentContainerStyle?: ContentContainerStyle;
  /**
   * Pull to refresh. Shown when `onRefresh` is given; `refreshing` drives
   * the indicator. The web accepts both and ignores them.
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
        contentContainerStyle={
          contentContainerStyle as StyleProp<ViewStyle> | undefined
        }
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
