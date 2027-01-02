import * as React from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { pressProps } from '../../lib/a11y';
import { MIN_TOUCH_TARGET } from '../../lib/touch-target';
import { cn } from '../../lib/utils';
import { ModalHost } from '../ModalHost';
import type {
  ElementBox,
  ElementHandle,
  WindowPoint,
} from '../../lib/element-props';

/**
 * ActionMenu: a short list of actions on one thing (a row's long-press
 * menu), opened and closed by the caller, with the props of the web
 * `ActionMenu` in `@sudobility/components` (a drawn menu there).
 *
 * Here it is the system's own alert (`Alert.alert`): the title, one button
 * per action (a destructive one in the system's destructive style) and a
 * Cancel button last. It renders nothing itself; the alert is shown when
 * `open` becomes true. Choosing an action calls `onClose`, then the action.
 * Cancel, and dismissing the alert where the platform allows it, call
 * `onClose`.
 *
 * Android's alert has room for three buttons: with Cancel that is two
 * actions, and the system drops the rest. Keep such a menu to two actions,
 * or draw one (`Sheet`). Disabled actions are left out: an alert button
 * cannot be disabled. `className` (the web panel's) is ignored.
 */

/** One action of an `ActionMenu`. */
export interface ActionMenuItem {
  label: string;
  /** Runs after the menu has closed. */
  onClick: () => void;
  /** Shown as a destructive action. */
  destructive?: boolean;
  disabled?: boolean;
  /** The web entry's test id; the system alert has none. */
  testID?: string;
  /** The current choice of a set: its label gets a leading tick. */
  selected?: boolean;
}

/** One entry handed to a registered `MenuPresenter`. */
export interface MenuPresenterItem {
  label: string;
  selected: boolean;
  disabled: boolean;
}

/**
 * An app's own way to show an anchored menu (macOS: the operating system's
 * pop-up menu): resolves the index of the chosen entry, or `null` when the
 * menu was dismissed.
 */
export type MenuPresenter = (
  items: MenuPresenterItem[],
  at: WindowPoint,
  /** The window box of the element the menu was opened against. */
  anchor: ElementBox
) => Promise<number | null>;

/**
 * Why an `ActionMenu` closed: an entry was chosen (`'select'`: its
 * `onClick` follows), the Cancel entry, Escape (web; React Native: the
 * back button), or a press outside it.
 */
export type ActionMenuCloseReason = 'select' | 'cancel' | 'escape' | 'outside';

let menuPresenter: MenuPresenter | null = null;

/**
 * Registers the app's menu presenter (macOS: the operating system's pop-up
 * menu). An `ActionMenu` with an element `anchor` then shows through it
 * instead of drawing its card. `null` unregisters.
 */
export function setMenuPresenter(presenter: MenuPresenter | null): void {
  menuPresenter = presenter;
}

export interface ActionMenuProps {
  /** Whether the menu is showing. */
  open: boolean;
  /**
   * Called when the menu closes, with why: Cancel, a dismissal
   * (`'outside'`; the back button: `'escape'`), or an action (`'select'`,
   * before the action's own `onClick`).
   */
  onClose: (reason: ActionMenuCloseReason) => void;
  /** What the actions are about (the row's name). */
  title?: string;
  /**
   * The menu's accessible name without a drawn heading (the web). Here:
   * the drawn card's accessible name. Default: `title`.
   */
  'aria-label'?: string;
  /**
   * The web's row density. The drawn card's rows keep the minimum touch
   * target: ignored.
   */
  density?: 'comfortable' | 'compact';
  /** Classes added to every entry of the drawn card. */
  itemClassName?: string;
  /**
   * The web: an outside press also reaches what is under the menu. The
   * menu is modal here: ignored.
   */
  passThrough?: boolean;
  items: ActionMenuItem[];
  /** The Cancel entry's label. Default `'Cancel'`. */
  cancelLabel?: string;
  /** The web panel's classes; ignored. */
  className?: string;
  /**
   * Where the menu opens. A window point (the web's right click) is
   * ignored: the system alert goes where the system puts it. The `handle`
   * ref of a `Box` opens a drawn card against that element instead of the
   * alert, kept inside the window (every entry shown, disabled ones dimmed,
   * no Cancel: a press outside closes it), or the app's registered
   * `MenuPresenter` when there is one.
   */
  anchor?: WindowPoint | React.RefObject<ElementHandle | null>;
  /**
   * With an element `anchor`: the side of the element the menu opens on
   * (default `'below'`) and the edge it lines up with (default `'start'`).
   */
  placement?: 'below' | 'above';
  align?: 'start' | 'end';
  /**
   * Where the web hears Escape (`'document'`, its default, or `'menu'`).
   * Ignored: the menu is modal here and the back button closes it.
   */
  escapeScope?: 'document' | 'menu';
  /**
   * A registered `MenuPresenter` failed to show the menu ; `onClose`
   * follows.
   */
  onPresenterError?: () => void;
  /** What the entries act on: the alert's message, under the title. */
  subject?: string;
  /** A closing line: added to the alert's message, after the subject. */
  hint?: string;
  /** The panel's test id (the drawn card's; the system alert has none). */
  testID?: string;
}

const CARD_MAX_WIDTH = 300;
const CARD_MAX_HEIGHT = 320;
const CARD_MARGIN = 8;

type Latest = {
  onClose: (reason: ActionMenuCloseReason) => void;
  items: ActionMenuItem[];
};

/** The system alert: a menu with no element to open at. */
function useAlertMenu(
  active: boolean,
  latest: React.RefObject<Latest>,
  title: string | undefined,
  message: string | undefined,
  cancelLabel: string
): void {
  React.useEffect(() => {
    if (!active) return;
    const close = (reason: ActionMenuCloseReason) =>
      latest.current.onClose(reason);
    Alert.alert(
      title ?? '',
      message,
      [
        ...latest.current.items
          .filter(item => !item.disabled)
          .map(item => ({
            text: item.selected ? `✓ ${item.label}` : item.label,
            style: item.destructive ? ('destructive' as const) : undefined,
            onPress: () => {
              close('select');
              item.onClick();
            },
          })),
        {
          text: cancelLabel,
          style: 'cancel' as const,
          onPress: () => close('cancel'),
        },
      ],
      { cancelable: true, onDismiss: () => close('outside') }
    );
    // Shown once per opening: a change of items while it is up cannot
    // change a system alert.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active]);
}

export const ActionMenu: React.FC<ActionMenuProps> = ({
  open,
  onClose,
  title,
  items,
  cancelLabel = 'Cancel',
  anchor,
  subject,
  hint,
  placement = 'below',
  align = 'start',
  onPresenterError,
  testID,
  'aria-label': ariaLabel,
  density: _density,
  itemClassName,
  passThrough: _passThrough,
  escapeScope: _escapeScope,
}) => {
  // The latest props, read when an entry is pressed: the menu outlives the
  // render that opened it.
  const latest = React.useRef<Latest>({ onClose, items });
  latest.current = { onClose, items };
  const errorRef = React.useRef(onPresenterError);
  errorRef.current = onPresenterError;

  const elementAnchor = anchor && 'current' in anchor ? anchor : undefined;
  const anchored = elementAnchor !== undefined;
  const window = useWindowDimensions();
  const cardWidth = Math.min(CARD_MAX_WIDTH, window.width - 2 * CARD_MARGIN);
  /** Where the card goes; `null` until the element is measured. */
  const [position, setPosition] = React.useState<WindowPoint | null>(null);

  useAlertMenu(
    open && !anchored,
    latest,
    title,
    [subject, hint].filter(Boolean).join('\n\n') || undefined,
    cancelLabel
  );

  React.useEffect(() => {
    if (!open || !elementAnchor) {
      setPosition(null);
      return undefined;
    }
    let live = true;
    const measured = elementAnchor.current?.measure() ?? Promise.resolve(null);
    void measured.then(box => {
      if (!live) return;
      const at = box ?? { x: 0, y: 0, width: 0, height: 0 };
      const entries = latest.current.items;
      if (menuPresenter) {
        menuPresenter(
          entries.map(item => ({
            label: item.label,
            selected: item.selected === true,
            disabled: item.disabled === true,
          })),
          { x: at.x, y: at.y + at.height },
          at
        )
          .then(index => {
            if (!live) return;
            latest.current.onClose(index !== null ? 'select' : 'outside');
            if (index !== null) entries[index]?.onClick();
          })
          .catch(() => {
            if (!live) return;
            errorRef.current?.();
            latest.current.onClose('outside');
          });
        return;
      }
      const cardHeight = Math.min(
        entries.length * MIN_TOUCH_TARGET,
        CARD_MAX_HEIGHT
      );
      const x = align === 'end' ? at.x + at.width - cardWidth : at.x;
      const y =
        placement === 'above' ? at.y - cardHeight - 4 : at.y + at.height + 4;
      setPosition({
        x: Math.max(
          CARD_MARGIN,
          Math.min(x, window.width - cardWidth - CARD_MARGIN)
        ),
        y: Math.max(
          CARD_MARGIN,
          Math.min(y, window.height - cardHeight - CARD_MARGIN)
        ),
      });
    });
    return () => {
      live = false;
    };
    // Measured once per opening, on the entries of the render that opened it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  if (!anchored) return null;
  const close = (reason: ActionMenuCloseReason) =>
    latest.current.onClose(reason);
  return (
    <ModalHost
      visible={open && position !== null}
      animationType='none'
      presentation='popover'
      onRequestClose={() => close('escape')}
    >
      <Pressable
        {...pressProps(() => close('outside'))}
        accessible={false}
        className='flex-1'
      >
        <View
          testID={testID}
          accessibilityRole='menu'
          accessibilityLabel={ariaLabel ?? title}
          className='bg-card border-border rounded-md border shadow-lg'
          style={{
            position: 'absolute',
            left: position?.x ?? 0,
            top: position?.y ?? 0,
            width: cardWidth,
            maxHeight: CARD_MAX_HEIGHT,
          }}
        >
          <ScrollView>
            {subject ? (
              <Text className='text-muted-foreground px-3 pt-2 text-sm font-medium'>
                {subject}
              </Text>
            ) : null}
            {items.map((item, index) => (
              <Pressable
                key={`${index}-${item.label}`}
                {...pressProps(() => {
                  close('select');
                  item.onClick();
                }, item.disabled === true)}
                testID={item.testID}
                accessibilityRole='menuitem'
                accessibilityLabel={item.label}
                accessibilityState={{
                  disabled: item.disabled === true,
                  selected: item.selected === true,
                }}
                disabled={item.disabled === true}
                className={cn(
                  'border-border flex-row items-center border-b px-3 py-2',
                  item.disabled && 'opacity-50',
                  itemClassName
                )}
                style={{ minHeight: MIN_TOUCH_TARGET }}
              >
                <Text
                  className={cn(
                    'flex-1',
                    item.destructive ? 'text-destructive' : 'text-foreground'
                  )}
                  numberOfLines={1}
                >
                  {item.label}
                </Text>
                {item.selected ? <Text className='text-primary'>✓</Text> : null}
              </Pressable>
            ))}
            {hint ? (
              <Text className='text-muted-foreground px-3 py-2 text-sm'>
                {hint}
              </Text>
            ) : null}
          </ScrollView>
        </View>
      </Pressable>
    </ModalHost>
  );
};
ActionMenu.displayName = 'ActionMenu';
