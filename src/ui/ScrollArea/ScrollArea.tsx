import * as React from 'react';
import { ScrollView, View } from 'react-native';
import { cn } from '../../lib/utils';
import type {
  ElementSize,
  ScrollAreaHandle,
  ScrollOffset,
} from '../../lib/element-props';

export interface ScrollAreaProps {
  /** Scrollable content */
  children: React.ReactNode;
  /** Maximum height */
  maxHeight?: number;
  /** Hide scrollbar */
  hideScrollbar?: boolean;
  /** Scroll direction */
  direction?: 'vertical' | 'horizontal' | 'both';
  /** Show scroll indicators */
  showsIndicator?: boolean;
  /** Additional className */
  className?: string;
  /** Content container className */
  contentClassName?: string;
  /** The accessible name of the scrolling region. */
  'aria-label'?: string;
  /**
   * Whether a tap on a control inside the area, while the keyboard is up,
   * reaches the control (`'handled'`, `'always'`) or only dismisses the
   * keyboard (`'never'`, React Native's default). The web ignores it.
   */
  keyboardShouldPersistTaps?: 'always' | 'never' | 'handled';
  /** On the outer box (as the web's `data-testid`). */
  testID?: string;
  /** A handle on the scroller: `scrollTo({ x, y, animated })`. Any React ref. */
  handle?: React.Ref<ScrollAreaHandle>;
  /** The reader (or `scrollTo`) scrolled it, to this offset (every 16ms). */
  onScroll?: (offset: ScrollOffset) => void;
  /**
   * Called with the scroller's own size (not its content's) when it is laid
   * out and whenever it changes.
   */
  onResize?: (size: ElementSize) => void;
  /**
   * Whether the reader can scroll it by dragging; `false` leaves
   * `scrollTo`. Default true.
   */
  scrollEnabled?: boolean;
  /** Whether it scrolls past its ends and springs back (iOS). */
  bounces?: boolean;
  /**
   * Centres a content smaller than the scroller on the scroll axis (a
   * short strip in a wide box); a larger one starts at its start and
   * scrolls. Default false.
   */
  centerContent?: boolean;
}

/**
 * ScrollArea Component
 *
 * Container with scrollable content and optional scroll indicators.
 * Provides consistent scrollable areas across the application.
 *
 * @example
 * ```tsx
 * <ScrollArea maxHeight={400}>
 *   <View>Long content...</View>
 * </ScrollArea>
 * ```
 *
 * @example
 * ```tsx
 * <ScrollArea direction="horizontal" hideScrollbar>
 *   <View className="w-[2000px]">Wide content</View>
 * </ScrollArea>
 * ```
 */
export const ScrollArea: React.FC<ScrollAreaProps> = ({
  children,
  maxHeight,
  hideScrollbar = false,
  direction = 'vertical',
  showsIndicator = true,
  className,
  contentClassName,
  'aria-label': ariaLabel,
  keyboardShouldPersistTaps,
  testID,
  handle,
  onScroll,
  onResize,
  scrollEnabled = true,
  bounces,
  centerContent = false,
}) => {
  const scroller = React.useRef<ScrollView>(null);
  const offset = React.useRef<ScrollOffset>({ x: 0, y: 0 });
  React.useImperativeHandle(
    handle,
    () => ({
      scrollTo: ({ x, y, animated = false }) => {
        scroller.current?.scrollTo({
          x: x ?? offset.current.x,
          y: y ?? offset.current.y,
          animated,
        });
      },
    }),
    []
  );
  const isVertical = direction === 'vertical' || direction === 'both';
  const isHorizontal = direction === 'horizontal' || direction === 'both';

  return (
    <View
      testID={testID}
      className={cn('relative', className)}
      style={maxHeight ? { maxHeight } : undefined}
    >
      <ScrollView
        horizontal={direction === 'horizontal'}
        showsVerticalScrollIndicator={
          isVertical && showsIndicator && !hideScrollbar
        }
        showsHorizontalScrollIndicator={
          isHorizontal && showsIndicator && !hideScrollbar
        }
        ref={scroller}
        scrollEnabled={scrollEnabled}
        {...(bounces !== undefined ? { bounces } : {})}
        onScroll={event => {
          const { x, y } = event.nativeEvent.contentOffset;
          offset.current = { x, y };
          onScroll?.({ x, y });
        }}
        scrollEventThrottle={16}
        onLayout={
          onResize
            ? event => {
                const { width, height } = event.nativeEvent.layout;
                onResize({ width, height });
              }
            : undefined
        }
        nestedScrollEnabled
        accessibilityLabel={ariaLabel}
        keyboardShouldPersistTaps={keyboardShouldPersistTaps}
        contentContainerStyle={
          centerContent
            ? {
                // At least the scroller's size, so there is room to centre
                // in; a larger content grows past it and scrolls.
                flexGrow: 1,
                justifyContent: 'center',
                ...(direction === 'horizontal' ? { flexDirection: 'row' } : {}),
              }
            : direction === 'horizontal'
              ? { flexDirection: 'row' }
              : undefined
        }
      >
        <View className={contentClassName}>{children}</View>
      </ScrollView>
    </View>
  );
};
