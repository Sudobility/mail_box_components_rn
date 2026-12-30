import * as React from 'react';
import { Animated } from 'react-native';
import { cn } from '../../lib/utils';

/**
 * Reveal: a block that appears when it is wanted and goes when it is not,
 * animated both ways, and unreachable while it is gone.
 *
 * The twin of the web `@sudobility/components` `Reveal`, with the same
 * props. The web animates a height nobody stated (`grid-template-rows`)
 * and keeps the block mounted but `inert`. React Native cannot animate an
 * unmeasured height, so here the block fades and slides in (opacity and a
 * small offset; the layout reflows at once) and is mounted only while
 * showing or still animating out: a closed block is gone, not merely
 * transparent.
 *
 * Not on the native driver: on macOS that left the block at the opacity it
 * was mounted with (laid out, invisible and untouchable).
 */
export interface RevealProps {
  /** Whether the block is showing. */
  open: boolean;
  children: React.ReactNode;
  /** Announces the block as a named group while it shows. */
  role?: 'group' | 'region';
  'aria-label'?: string;
  className?: string;
  /** Classes of the box around the children (its layout: a column, a gap). */
  contentClassName?: string;
  /** The web: classes while closed. The block is unmounted here: ignored. */
  closedClassName?: string;
  /** The animation's length in milliseconds. Default 200. */
  durationMs?: number;
  testID?: string;
}

export const Reveal: React.FC<RevealProps> = ({
  open,
  children,
  role,
  'aria-label': ariaLabel,
  className,
  contentClassName,
  durationMs = 200,
  testID,
}) => {
  const [mounted, setMounted] = React.useState(open);
  const progress = React.useRef(new Animated.Value(open ? 1 : 0)).current;

  React.useEffect(() => {
    if (open) setMounted(true);
    const animation = Animated.timing(progress, {
      toValue: open ? 1 : 0,
      duration: durationMs,
      useNativeDriver: false,
    });
    animation.start(({ finished }) => {
      // Unmounted only once the fade has finished: cut short by a second
      // toggle, `finished` is false and the block stays for the animation
      // now running the other way.
      if (finished && !open) setMounted(false);
    });
    return () => animation.stop();
  }, [open, progress, durationMs]);

  if (!mounted) return null;
  return (
    <Animated.View
      testID={testID}
      role={role}
      accessibilityLabel={ariaLabel}
      className={cn(className, contentClassName)}
      style={{
        opacity: progress,
        transform: [
          {
            translateY: progress.interpolate({
              inputRange: [0, 1],
              outputRange: [-8, 0],
            }),
          },
        ],
      }}
    >
      {children}
    </Animated.View>
  );
};

Reveal.displayName = 'Reveal';
