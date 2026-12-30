import * as React from 'react';
import { Animated } from 'react-native';
import * as GestureHandler from 'react-native-gesture-handler';

/**
 * SwipeActions: a row that swipes left to show actions at its right edge,
 * with the props of the web `SwipeActions` in `@sudobility/components`
 * (which renders the row alone: the web has no such gesture).
 *
 * The gesture is `react-native-gesture-handler`'s classic `Swipeable`: the
 * actions slide in with the swipe, and `renderActions` gets `close`, which
 * shuts the row again. The app must be inside that library's
 * `GestureHandlerRootView`, as for any of its gestures.
 *
 * `Swipeable` is what version 2 of the library exports. Version 3 removed
 * it (in favour of `ReanimatedSwipeable`): there this component renders the
 * row alone, as the web does, rather than fail. It is typed here because
 * version 3's declarations, which this package is compiled against, no
 * longer have it.
 */
export interface SwipeActionsProps {
  /** The row. */
  children: React.ReactNode;
  /** The actions revealed by the swipe; `close` shuts the row again. */
  renderActions: (close: () => void) => React.ReactNode;
  /** The width of the actions, in points. */
  actionsWidth: number;
  /** Classes of the box around the actions. */
  actionsClassName?: string;
}

interface SwipeableHandle {
  close(): void;
}

type SwipeableComponent = React.ComponentType<
  {
    children: React.ReactNode;
    renderRightActions: (
      progress: Animated.AnimatedInterpolation<number>
    ) => React.ReactNode;
    overshootRight?: boolean;
    friction?: number;
    rightThreshold?: number;
  } & React.RefAttributes<SwipeableHandle>
>;

/** Read when rendered, not at load: a test (or an app) may provide it late. */
const swipeable = (): SwipeableComponent | undefined =>
  (GestureHandler as unknown as { Swipeable?: SwipeableComponent }).Swipeable;

export const SwipeActions: React.FC<SwipeActionsProps> = ({
  children,
  renderActions,
  actionsWidth,
  actionsClassName,
}) => {
  const row = React.useRef<SwipeableHandle>(null);
  const Swipeable = swipeable();
  if (!Swipeable) return <>{children}</>;
  return (
    <Swipeable
      ref={row}
      renderRightActions={progress => (
        <Animated.View
          className={actionsClassName}
          style={{
            width: actionsWidth,
            transform: [
              {
                translateX: progress.interpolate({
                  inputRange: [0, 1],
                  outputRange: [actionsWidth, 0],
                  extrapolate: 'clamp',
                }),
              },
            ],
          }}
        >
          {renderActions(() => row.current?.close())}
        </Animated.View>
      )}
      overshootRight={false}
      friction={2}
      rightThreshold={40}
    >
      {children}
    </Swipeable>
  );
};
SwipeActions.displayName = 'SwipeActions';
