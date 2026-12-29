import * as React from 'react';
import { useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';
import { cn } from '../../lib/utils';
import { pressProps } from '../../lib/a11y';
import { toDimension } from '../../lib/web-content';

/** The list form: React Native's own, a `FlatList` over `data`. */
export interface InfiniteScrollListProps<T> {
  /** Data items to render */
  data: T[];
  /** Render function for each item */
  renderItem: (item: T, index: number) => React.ReactNode;
  /** Key extractor for list items */
  keyExtractor: (item: T, index: number) => string;
  /** Load more callback */
  onLoadMore: () => void | Promise<void>;
  /** Loading state */
  loading?: boolean;
  /** Has more data */
  hasMore?: boolean;
  /** Pull to refresh handler */
  onRefresh?: () => void | Promise<void>;
  /** Refreshing state */
  refreshing?: boolean;
  /** Loading component */
  loader?: React.ReactNode;
  /** End message component */
  endMessage?: React.ReactNode;
  /** Empty state component */
  emptyComponent?: React.ReactNode;
  /** List header component */
  headerComponent?: React.ReactNode;
  /** How near the end loads more, as a fraction of the visible length (0-1). */
  threshold?: number;
  /** Horizontal scroll */
  horizontal?: boolean;
  /** Show scroll to top button */
  showScrollTop?: boolean;
  /** Additional className */
  className?: string;
}

/**
 * InfiniteScroll Component
 *
 * FlatList wrapper with infinite scrolling support.
 * Automatically loads more data when approaching the end.
 *
 * @example
 * ```tsx
 * <InfiniteScroll
 *   data={items}
 *   renderItem={(item) => <ItemCard {...item} />}
 *   keyExtractor={(item) => item.id}
 *   onLoadMore={loadMoreItems}
 *   loading={isLoading}
 *   hasMore={hasNextPage}
 * />
 * ```
 */
/**
 * The children form: the web `InfiniteScroll`'s props. The content scrolls
 * in a `ScrollView`, and `onLoadMore` runs when the end is within
 * `threshold` points (default 100), as on web.
 */
export interface InfiniteScrollChildrenProps {
  children: React.ReactNode;
  onLoadMore: () => void | Promise<void>;
  loading?: boolean;
  hasMore?: boolean;
  /** Points from the end that trigger `onLoadMore` (default 100). */
  threshold?: number;
  loader?: React.ReactNode;
  endMessage?: React.ReactNode;
  /** Height of the scrolling area: points or a web length (`'500px'`). */
  height?: string | number;
  scrollDirection?: 'vertical' | 'horizontal';
  className?: string;
}

export type InfiniteScrollProps<T = unknown> =
  InfiniteScrollListProps<T> | InfiniteScrollChildrenProps;

/** Either form: the list form when `data` is given, else the children form. */
export function InfiniteScroll<T>(props: InfiniteScrollProps<T>) {
  return 'data' in props && props.data !== undefined ? (
    <InfiniteScrollList {...(props as InfiniteScrollListProps<T>)} />
  ) : (
    <InfiniteScrollChildren {...(props as InfiniteScrollChildrenProps)} />
  );
}

function InfiniteScrollChildren({
  children,
  onLoadMore,
  loading = false,
  hasMore = true,
  threshold = 100,
  loader,
  endMessage,
  height,
  scrollDirection = 'vertical',
  className,
}: InfiniteScrollChildrenProps) {
  const horizontal = scrollDirection === 'horizontal';
  // One request per approach to the end: re-armed once loading finishes.
  const requested = React.useRef(false);
  React.useEffect(() => {
    if (!loading) requested.current = false;
  }, [loading]);

  const handleScroll = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      const { contentOffset, contentSize, layoutMeasurement } =
        event.nativeEvent;
      const remaining = horizontal
        ? contentSize.width - layoutMeasurement.width - contentOffset.x
        : contentSize.height - layoutMeasurement.height - contentOffset.y;
      if (remaining <= threshold && !loading && hasMore && !requested.current) {
        requested.current = true;
        void onLoadMore();
      }
    },
    [horizontal, threshold, loading, hasMore, onLoadMore]
  );

  return (
    <ScrollView
      className={className}
      style={height === undefined ? undefined : { height: toDimension(height) }}
      horizontal={horizontal}
      onScroll={handleScroll}
      scrollEventThrottle={16}
    >
      {children}
      {loading &&
        (loader ?? (
          <View className='flex-row justify-center items-center py-4'>
            <ActivityIndicator size='small' className='text-primary' />
            <Text className='ml-2 text-sm text-muted-foreground'>
              Loading...
            </Text>
          </View>
        ))}
      {!loading &&
        !hasMore &&
        (endMessage ?? (
          <View className='flex-row justify-center items-center py-4'>
            <Text className='text-sm text-muted-foreground'>
              No more items to load
            </Text>
          </View>
        ))}
    </ScrollView>
  );
}

function InfiniteScrollList<T>({
  data,
  renderItem,
  keyExtractor,
  onLoadMore,
  loading = false,
  hasMore = true,
  onRefresh,
  refreshing = false,
  loader,
  endMessage,
  emptyComponent,
  headerComponent,
  threshold = 0.5,
  horizontal = false,
  showScrollTop = false,
  className,
}: InfiniteScrollListProps<T>) {
  const flatListRef = React.useRef<FlatList>(null);
  const [showScrollTopButton, setShowScrollTopButton] = React.useState(false);

  // Handle end reached
  const handleEndReached = useCallback(() => {
    if (!loading && hasMore) {
      onLoadMore();
    }
  }, [loading, hasMore, onLoadMore]);

  // Handle scroll for scroll-to-top button
  const handleScroll = useCallback(
    (event: { nativeEvent: { contentOffset: { y: number } } }) => {
      if (showScrollTop && !horizontal) {
        setShowScrollTopButton(event.nativeEvent.contentOffset.y > 300);
      }
    },
    [showScrollTop, horizontal]
  );

  // Scroll to top
  const scrollToTop = useCallback(() => {
    flatListRef.current?.scrollToOffset({ offset: 0, animated: true });
  }, []);

  // Default empty component
  const defaultEmptyComponent = (
    <View className='flex-1 justify-center items-center py-8'>
      <Text className='text-muted-foreground'>No items found</Text>
    </View>
  );

  // Footer component
  const ListFooterComponent = useCallback(() => {
    const footerLoader = (
      <View className='flex-row justify-center items-center py-4'>
        <ActivityIndicator size='small' className='text-primary' />
        <Text className='ml-2 text-sm text-muted-foreground'>Loading...</Text>
      </View>
    );

    const footerEndMessage = (
      <View className='flex-row justify-center items-center py-4'>
        <Text className='text-sm text-muted-foreground'>
          No more items to load
        </Text>
      </View>
    );

    if (loading) {
      return <>{loader || footerLoader}</>;
    }
    if (!hasMore && data.length > 0) {
      return <>{endMessage || footerEndMessage}</>;
    }
    return null;
  }, [loading, hasMore, data.length, loader, endMessage]);

  return (
    <View className={cn('flex-1', className)}>
      <FlatList
        ref={flatListRef}
        data={data}
        renderItem={({ item, index }: { item: T; index: number }) => (
          <>{renderItem(item, index)}</>
        )}
        keyExtractor={keyExtractor}
        onEndReached={handleEndReached}
        onEndReachedThreshold={threshold}
        horizontal={horizontal}
        showsVerticalScrollIndicator={!horizontal}
        showsHorizontalScrollIndicator={horizontal}
        ListHeaderComponent={headerComponent ? <>{headerComponent}</> : null}
        ListFooterComponent={ListFooterComponent}
        ListEmptyComponent={
          !loading ? <>{emptyComponent || defaultEmptyComponent}</> : null
        }
        onScroll={showScrollTop ? handleScroll : undefined}
        scrollEventThrottle={showScrollTop ? 16 : undefined}
        refreshControl={
          onRefresh ? (
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
          ) : undefined
        }
      />

      {/* Scroll to top button */}
      {showScrollTop && showScrollTopButton && (
        <Pressable
          {...pressProps(scrollToTop)}
          className={cn(
            'absolute bottom-4 right-4',
            'w-12 h-12 rounded-full',
            'bg-primary dark:bg-primary',
            'items-center justify-center',
            'shadow-lg',
            'active:bg-primary/90'
          )}
          accessibilityRole='button'
          accessibilityLabel='Scroll to top'
        >
          <Text className='text-primary-foreground text-lg'>↑</Text>
        </Pressable>
      )}
    </View>
  );
}
