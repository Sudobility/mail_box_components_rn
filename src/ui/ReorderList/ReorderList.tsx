import * as React from 'react';
import {
  Pressable,
  Text,
  View,
  type GestureResponderEvent,
} from 'react-native';
import { cn } from '../../lib/utils';
import { pressProps } from '../../lib/a11y';
import { touchSlop } from '../../lib/touch-target';
import {
  dynamicViewStyle,
  type DataAttributes,
  type DynamicStyle,
  type WindowPoint,
} from '../../lib/element-props';

/**
 * ReorderList / ReorderItem: a vertical list whose items can be put in
 * another order.
 *
 * The list does not reorder anything itself: it calls
 * `onReorder(fromId, toId)` ("the item `fromId` was moved onto `toId`") and
 * the owner updates its data. One interface on both platforms (the web twins
 * in `@sudobility/components` take the same props):
 *
 * - **Web:** HTML drag and drop; `onDoubleClick` and `onContextMenu` are the
 *   DOM's.
 * - **React Native (this file):** there is no HTML drag and drop. Each item
 *   renders its children and, after them, two small buttons, up and down
 *   (accessible names `moveUpLabel` / `moveDownLabel`, by default
 *   `'Move up'` / `'Move down'`), which call `onReorder(id, neighbourId)`
 *   with the item above or below. The first item's up button and the last
 *   item's down button are disabled. `onContextMenu` is a long press on the
 *   item's content (and an accessibility action, for assistive technology).
 *   `onDoubleClick` is ignored: a touch screen has no double click, and a
 *   screen offers that action another way. `activeClassName` is ignored
 *   (nothing is dragged over an item).
 *
 * The list learns the order from the `ReorderItem`s rendered inside it, at
 * any depth: each reports its id after every render, in render order, and
 * the list takes the new order when it renders itself. So the order follows
 * the owner's data whenever the list's parent re-renders, which a reorder
 * does. (Items re-ordered by a component *between* the list and the items,
 * with state of its own, are seen at the list's next render.)
 *
 * `disabled` on the list disables every move button; on an item, its own.
 *
 * `onReorder` gets a third argument, `{ side, fromList, toList }`: `side`
 * is `'before'` for the up button and `'after'` for the down button, and
 * both lists are this list's `listId`. `hideMoveButtons` on the list (or
 * `draggable={false}` on an item) draws no buttons: the item is then its
 * content alone, pressable when it has `onClick` or `onContextMenu` (which
 * gets the touch's window point). `columns` wraps each item in a box of
 * that share of the width. The web's drag props (`axis`, `group`,
 * `accepts`, the drag callbacks and class names, `reveal`, `as`, `data`)
 * are accepted and ignored.
 */

/** Which half of the target a moved item lands in. */
export type ReorderSide = 'before' | 'after';

/** Where a moved item was dropped. */
export interface ReorderDrop {
  side: ReorderSide;
  /** The `listId` of the list the item came from. */
  fromList?: string;
  /** The `listId` of the list it was dropped in. */
  toList?: string;
}

export interface ReorderListProps {
  children?: React.ReactNode;
  /**
   * The item `fromId` was moved onto the item `toId`. Here: a move button
   * was pressed (`drop.side`: `'before'` for up, `'after'` for down;
   * both lists are this one).
   */
  onReorder: (fromId: string, toId: string, drop: ReorderDrop) => void;
  disabled?: boolean;
  className?: string;
  'aria-label'?: string;
  testID?: string;
  /** The web's element; React Native has one container and ignores it. */
  as?: 'div' | 'ul' | 'ol';
  /** The web: which halves of an item a drop tells apart; ignored. */
  axis?: 'x' | 'y';
  /** The web: lists that take each other's dragged items; ignored. */
  group?: string;
  /** This list's name in `ReorderDrop`. */
  listId?: string;
  /**
   * Items per row: each item is wrapped in a box of that share of the
   * width (give the list `flex-row flex-wrap`), with `columnClassName`.
   */
  columns?: number;
  /** Classes of the box around each item of a `columns` list. */
  columnClassName?: string;
  /** The web's `data-*` attributes; ignored. */
  data?: DataAttributes;
  /** Inline style for data-driven values (see `DynamicStyle`). */
  dynamicStyle?: DynamicStyle;
  /**
   * Do not draw the move up / down buttons (the rows bring their own): an
   * item is then its content alone.
   */
  hideMoveButtons?: boolean;
}

export interface ReorderItemProps {
  /** Identifies the item in `onReorder`; unique in its list. */
  id: string;
  children?: React.ReactNode;
  className?: string;
  /** Web only (while another item is dragged over this one). */
  activeClassName?: string;
  /** Web only (while this item is being dragged). */
  draggingClassName?: string;
  /** Web only (while a drop would land before / after this item). */
  beforeClassName?: string;
  afterClassName?: string;
  disabled?: boolean;
  /** Can be moved: `false` hides this item's move buttons. Default true. */
  draggable?: boolean;
  /** Web only (takes a dragged item). */
  accepts?: boolean;
  /** Web only (the `data-active` mark of a drag over the item); ignored. */
  dropMarker?: boolean;
  /** A press on the item. */
  onClick?: () => void;
  /** Web only; ignored here. */
  onDoubleClick?: () => void;
  /** A long press on the item, at the point of the touch in the window. */
  onContextMenu?: (at: WindowPoint) => void;
  /** Web only: never called here. */
  onDragStart?: () => void;
  /** Web only: never called here. */
  onDragOver?: (side: ReorderSide) => void;
  /** Web only: never called here. */
  onDragEnd?: () => void;
  /** The web: scrolls the item into view when it turns true; ignored. */
  reveal?: boolean;
  /** The web's element; React Native has one container and ignores it. */
  as?: 'div' | 'li';
  /** The web's `data-*` attributes; ignored. */
  data?: DataAttributes;
  /** Inline style for data-driven values (see `DynamicStyle`). */
  dynamicStyle?: DynamicStyle;
  /** The accessible name of the move-up button. Default `'Move up'`. */
  moveUpLabel?: string;
  /** The accessible name of the move-down button. Default `'Move down'`. */
  moveDownLabel?: string;
  testID?: string;
}

interface ReorderContextValue {
  disabled: boolean;
  /** The ids of the items, top to bottom, as of the list's last render. */
  order: readonly string[];
  /** Called by every item after each of its renders, in render order. */
  report: (id: string) => void;
  /** Called by an item when it unmounts. */
  forget: (id: string) => void;
  onReorder: (fromId: string, toId: string, drop: ReorderDrop) => void;
  listId: string | undefined;
  columns: number | undefined;
  columnClassName: string | undefined;
  hideMoveButtons: boolean;
}

const ReorderContext = React.createContext<ReorderContextValue | null>(null);

// The drawn size of a move button; `touchSlop` extends its hit area.
const BUTTON_SIZE = 28;

export const ReorderList: React.FC<ReorderListProps> = ({
  children,
  onReorder,
  disabled = false,
  className,
  'aria-label': ariaLabel,
  testID,
  listId,
  columns,
  columnClassName,
  dynamicStyle,
  hideMoveButtons = false,
}) => {
  const [order, setOrder] = React.useState<readonly string[]>([]);
  // The ids reported since the list last took the order. An id reported
  // again moves to the end, so after a render of every item the array is
  // in render order whatever it held before.
  const reported = React.useRef<string[]>([]);

  const report = React.useCallback((id: string) => {
    const at = reported.current.indexOf(id);
    if (at !== -1) reported.current.splice(at, 1);
    reported.current.push(id);
  }, []);
  const forget = React.useCallback((id: string) => {
    const at = reported.current.indexOf(id);
    if (at !== -1) reported.current.splice(at, 1);
    setOrder(current =>
      current.includes(id) ? current.filter(other => other !== id) : current
    );
  }, []);

  const take = React.useCallback(() => {
    const next = reported.current;
    if (next.length === 0) return;
    reported.current = [];
    setOrder(current => {
      // Every item rendered (the usual case): what was reported is the
      // order. Some did not (memoised elements): those keep their places.
      const all = current.every(id => next.includes(id));
      const merged = all ? next : mergeOrder(current, next);
      // The same order is the same array: no further render.
      return sameOrder(current, merged) ? current : merged;
    });
  }, []);

  // After the items' own layout effects (children first), on every render
  // of the list: take what they reported.
  React.useLayoutEffect(() => {
    take();
  });

  const value = React.useMemo(
    () => ({
      disabled,
      order,
      report,
      forget,
      onReorder,
      listId,
      columns,
      columnClassName,
      hideMoveButtons,
    }),
    [
      disabled,
      order,
      report,
      forget,
      onReorder,
      listId,
      columns,
      columnClassName,
      hideMoveButtons,
    ]
  );

  return (
    <ReorderContext.Provider value={value}>
      <View
        testID={testID}
        accessibilityRole='list'
        accessibilityLabel={ariaLabel}
        style={dynamicViewStyle(dynamicStyle)}
        className={cn(!columns && 'flex-col', className)}
      >
        {children}
      </View>
    </ReorderContext.Provider>
  );
};

ReorderList.displayName = 'ReorderList';

const sameOrder = (a: readonly string[], b: readonly string[]) =>
  a.length === b.length && a.every((id, i) => id === b[i]);

/**
 * `current` with the ids of `reported` put in the order they were reported:
 * the reported ids take, in their new order, the places reported ids held,
 * and ids new to the list go to the end.
 */
function mergeOrder(
  current: readonly string[],
  reported: readonly string[]
): string[] {
  const known = reported.filter(id => current.includes(id));
  const added = reported.filter(id => !current.includes(id));
  let next = 0;
  return [
    ...current.map(id => (reported.includes(id) ? known[next++] : id)),
    ...added,
  ];
}

export const ReorderItem: React.FC<ReorderItemProps> = ({
  id,
  children,
  className,
  disabled = false,
  draggable = true,
  onClick,
  onContextMenu,
  dynamicStyle,
  moveUpLabel = 'Move up',
  moveDownLabel = 'Move down',
  testID,
}) => {
  const list = React.useContext(ReorderContext);
  if (!list) {
    throw new Error('ReorderItem must be rendered inside a ReorderList');
  }
  const { report, forget, order, onReorder } = list;

  // No dependency list: every render reports, so the list sees the order
  // of the render it is part of.
  React.useLayoutEffect(() => {
    report(id);
  });
  React.useLayoutEffect(() => () => forget(id), [forget, id]);

  const index = order.indexOf(id);
  const above = index > 0 ? order[index - 1] : undefined;
  const below =
    index !== -1 && index < order.length - 1 ? order[index + 1] : undefined;
  const inert = disabled || list.disabled;

  const content =
    typeof children === 'string' || typeof children === 'number' ? (
      <Text className='text-foreground'>{children}</Text>
    ) : (
      children
    );

  const moveButton = (
    label: string,
    glyph: string,
    neighbour: string | undefined,
    buttonTestID: string | undefined,
    side: ReorderSide
  ) => {
    const off = inert || neighbour === undefined;
    return (
      <Pressable
        {...pressProps(
          off
            ? undefined
            : () =>
                onReorder(id, neighbour, {
                  side,
                  fromList: list.listId,
                  toList: list.listId,
                }),
          off
        )}
        disabled={off}
        testID={buttonTestID}
        accessibilityRole='button'
        accessibilityLabel={label}
        accessibilityState={{ disabled: off }}
        hitSlop={touchSlop(BUTTON_SIZE, BUTTON_SIZE)}
        style={{ width: BUTTON_SIZE, height: BUTTON_SIZE }}
        className={cn(
          'items-center justify-center rounded-md',
          off && 'opacity-40'
        )}
      >
        <Text className='text-base text-muted-foreground'>{glyph}</Text>
      </Pressable>
    );
  };

  const longPress = onContextMenu
    ? (event?: GestureResponderEvent) =>
        onContextMenu({
          x: event?.nativeEvent?.pageX ?? 0,
          y: event?.nativeEvent?.pageY ?? 0,
        })
    : undefined;
  const pressable = onClick !== undefined || onContextMenu !== undefined;
  const buttons = !list.hideMoveButtons && draggable;
  const dynamic = dynamicViewStyle(dynamicStyle);

  // The item's own surface: pressed as a whole when it has a press or a
  // long press, else a plain view.
  const surface = (surfaceClassName: string | undefined, own: boolean) =>
    pressable ? (
      <Pressable
        testID={own ? testID : undefined}
        style={own ? dynamic : undefined}
        className={surfaceClassName}
        {...pressProps(onClick && !inert ? () => onClick() : undefined)}
        onLongPress={longPress}
        accessibilityActions={
          onContextMenu ? [{ name: 'longpress' }] : undefined
        }
        onAccessibilityAction={
          onContextMenu
            ? event => {
                if (event.nativeEvent.actionName === 'longpress') longPress?.();
              }
            : undefined
        }
      >
        {content}
      </Pressable>
    ) : (
      <View
        testID={own ? testID : undefined}
        style={own ? dynamic : undefined}
        className={surfaceClassName}
      >
        {content}
      </View>
    );

  const item = buttons ? (
    <View
      testID={testID}
      style={dynamic}
      className={cn('flex-row items-center', className)}
    >
      {surface('flex-1', false)}
      {moveButton(
        moveUpLabel,
        '↑',
        above,
        testID ? `${testID}-move-up` : undefined,
        'before'
      )}
      {moveButton(
        moveDownLabel,
        '↓',
        below,
        testID ? `${testID}-move-down` : undefined,
        'after'
      )}
    </View>
  ) : (
    surface(className, true)
  );

  // No grid here: each item takes its share of a wrapping row.
  return list.columns ? (
    <View
      className={list.columnClassName}
      style={{ width: `${100 / list.columns}%` }}
    >
      {item}
    </View>
  ) : (
    item
  );
};

ReorderItem.displayName = 'ReorderItem';
