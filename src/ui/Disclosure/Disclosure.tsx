import * as React from 'react';
import { Pressable, Text, View } from 'react-native';
import { cn } from '../../lib/utils';
import { pressProps } from '../../lib/a11y';

/**
 * Disclosure: a heading that shows or hides the content under it.
 *
 * One interface on both platforms (the web twin in `@sudobility/components`
 * takes the same props):
 *
 * - **Web:** a native `<details>` with a `<summary>`.
 * - **React Native (this file):** a pressable heading announced as a button
 *   with its expanded state (`accessibilityState.expanded`), and the content
 *   rendered only while open (the web keeps closed content in the DOM; here
 *   it is unmounted).
 *
 * Controlled with `open` + `onOpenChange`, or uncontrolled with
 * `defaultOpen`. `disabled` keeps the current state and ignores presses.
 * A `summary` or `children` that is plain text is wrapped in a `Text`
 * (`text-foreground`), since a `View` cannot hold a bare string.
 *
 * @example
 * ```tsx
 * <Disclosure summary="Advanced" defaultOpen>
 *   <Text>…</Text>
 * </Disclosure>
 * ```
 */
export interface DisclosureProps {
  /** The heading that is always shown and toggles the content. */
  summary: React.ReactNode;
  children: React.ReactNode;
  /** Controlled open state. */
  open?: boolean;
  /** Open state at mount, when uncontrolled. */
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  disabled?: boolean;
  className?: string;
  summaryClassName?: string;
  contentClassName?: string;
  testID?: string;
  /** The test id of the summary (what a test presses to toggle). */
  summaryTestID?: string;
  /**
   * Whether the open / closed marker is drawn before the summary: a small
   * chevron (right when closed, down when open), as the triangle of the
   * web's `<summary>`. Default true; the summary is then a row.
   */
  marker?: boolean;
}

const textOrNode = (node: React.ReactNode) =>
  typeof node === 'string' || typeof node === 'number' ? (
    <Text className='text-foreground'>{node}</Text>
  ) : (
    node
  );

export const Disclosure: React.FC<DisclosureProps> = ({
  summary,
  children,
  open,
  defaultOpen = false,
  onOpenChange,
  disabled = false,
  className,
  summaryClassName,
  contentClassName,
  testID,
  summaryTestID,
  marker = true,
}) => {
  const [internalOpen, setInternalOpen] = React.useState(defaultOpen);
  const controlled = open !== undefined;
  const isOpen = controlled ? open : internalOpen;

  const toggle = () => {
    const next = !isOpen;
    if (!controlled) setInternalOpen(next);
    onOpenChange?.(next);
  };

  return (
    <View testID={testID} className={className}>
      <Pressable
        {...pressProps(disabled ? undefined : toggle, disabled)}
        disabled={disabled}
        accessibilityRole='button'
        accessibilityState={{ disabled, expanded: isOpen }}
        testID={summaryTestID}
        className={cn(
          marker && 'flex-row items-center',
          disabled && 'opacity-50',
          summaryClassName
        )}
      >
        {marker ? (
          <Text
            aria-hidden
            testID={summaryTestID ? `${summaryTestID}-marker` : undefined}
            className='mr-1 text-xs text-muted-foreground'
          >
            {isOpen ? '▾' : '▸'}
          </Text>
        ) : null}
        {textOrNode(summary)}
      </Pressable>
      {isOpen ? (
        <View className={contentClassName}>{textOrNode(children)}</View>
      ) : null}
    </View>
  );
};

Disclosure.displayName = 'Disclosure';
