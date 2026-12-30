import * as React from 'react';
import {
  Pressable,
  View,
  type GestureResponderEvent,
  type LayoutChangeEvent,
  type ViewProps,
} from 'react-native';
import { cn } from '../../lib/utils';
import { pressProps } from '../../lib/a11y';
import {
  pressHandler,
  toKeyboardEvent,
  type WebEventHandler,
  type WebPointerEvent,
} from '../../lib/web-events';
import {
  dynamicViewStyle,
  elementHandle,
  measureView,
  type DataAttributes,
  type DynamicStyle,
  type ElementHandle,
  type ElementKeyEvent,
  type ElementSize,
  type MeasurableView,
  type PressPoint,
} from '../../lib/element-props';

/**
 * The roles a `Box` can announce: React Native's own `Role` list written
 * out, so the web `Box` declares the same union.
 */
export type BoxRole =
  | 'alert'
  | 'alertdialog'
  | 'application'
  | 'article'
  | 'banner'
  | 'button'
  | 'cell'
  | 'checkbox'
  | 'columnheader'
  | 'combobox'
  | 'complementary'
  | 'contentinfo'
  | 'definition'
  | 'dialog'
  | 'directory'
  | 'document'
  | 'feed'
  | 'figure'
  | 'form'
  | 'grid'
  | 'group'
  | 'heading'
  | 'img'
  | 'link'
  | 'list'
  | 'listbox'
  | 'listitem'
  | 'log'
  | 'main'
  | 'marquee'
  | 'math'
  | 'menu'
  | 'menubar'
  | 'menuitem'
  | 'meter'
  | 'navigation'
  | 'none'
  | 'note'
  | 'option'
  | 'presentation'
  | 'progressbar'
  | 'radio'
  | 'radiogroup'
  | 'region'
  | 'row'
  | 'rowgroup'
  | 'rowheader'
  | 'scrollbar'
  | 'search'
  | 'searchbox'
  | 'separator'
  | 'slider'
  | 'spinbutton'
  | 'status'
  | 'summary'
  | 'switch'
  | 'tab'
  | 'table'
  | 'tablist'
  | 'tabpanel'
  | 'term'
  | 'timer'
  | 'toolbar'
  | 'tooltip'
  | 'tree'
  | 'treegrid'
  | 'treeitem';

export interface BoxProps extends Omit<ViewProps, 'role' | 'tabIndex'> {
  /** Box content */
  children?: React.ReactNode;
  /**
   * The web's element (`<section>`, `<ul>`, `<h2>`, …). React Native has one
   * container, a `View`: accepted and ignored, except that a heading element
   * (`h1`–`h6`) announces the `heading` role unless `role` says otherwise.
   */
  as?:
    | 'div'
    | 'section'
    | 'article'
    | 'aside'
    | 'main'
    | 'header'
    | 'footer'
    | 'nav'
    | 'ul'
    | 'ol'
    | 'li'
    | 'form'
    | 'fieldset'
    | 'legend'
    | 'label'
    | 'span'
    | 'p'
    | 'h1'
    | 'h2'
    | 'h3'
    | 'h4'
    | 'h5'
    | 'h6'
    | 'dl'
    | 'dt'
    | 'dd'
    | 'figure'
    | 'figcaption'
    | 'del'
    | 'ins'
    | 'strong'
    | 'em'
    | 'code'
    | 'pre'
    | 'small';
  /**
   * The role announced (`group`, `region`, `list`, …). `listbox` is
   * announced as a `list` and `search` as the `search` accessibility role
   * (React Native's `role` knows neither).
   */
  role?: BoxRole;
  /**
   * Called on a press anywhere in the box, with a web-style event. The box
   * is then a pressable, not a plain view.
   */
  onClick?: WebEventHandler<WebPointerEvent>;
  /** The web's tooltip; accepted and ignored. */
  title?: string;
  /** The web's `data-*` attributes; ignored. */
  data?: DataAttributes;
  /** Inline style for data-driven values (see `DynamicStyle`). */
  dynamicStyle?: DynamicStyle;
  /** Layout direction of the content (the web's `dir`). */
  dir?: 'ltr' | 'rtl';
  /**
   * The web: covers the window (`position: fixed`). React Native has no
   * fixed positioning: the box fills its parent absolutely.
   */
  fixed?: boolean;
  /**
   * The web's form submit. React Native has no forms: never called here;
   * submit from the button's `onClick` and the field's `onKeyDown`.
   */
  onSubmit?: () => void;
  /**
   * Key presses reaching the box. Delivered where the platform sends key
   * events to views (react-native-macos, react-native-windows); iOS and
   * Android send none.
   */
  onKeyDown?: (event: ElementKeyEvent) => void;
  /**
   * Called with the box's size when it is laid out and whenever it changes
   * (`onLayout`).
   */
  onResize?: (size: ElementSize) => void;
  /**
   * A handle on the box: focus on demand (macOS, Windows), its window box
   * (`measure`), and the ref `useOutsidePress` takes. Any React ref.
   * `scrollIntoView` does nothing here.
   */
  handle?: React.Ref<ElementHandle>;
  /**
   * The web's tab order. Here: 0 or more makes the box focusable where the
   * platform has keyboard focus for views (macOS, Windows), so `onKeyDown`
   * gets the keys typed while it has it; iOS and Android have no such
   * focus.
   */
  tabIndex?: number;
  /**
   * A press anywhere in the box, as a point in the box's own coordinates
   * with its size (measured in the window when pressed), and whether the
   * press was on the box itself rather than on something inside
   * (`point.self`). Runs with `onClick` (after it). The box is then a
   * pressable.
   */
  onPressAt?: (point: PressPoint) => void;
  /**
   * A pointer over the box or not: macOS and Windows only; a touch screen
   * has no hover.
   */
  onHoverChange?: (hovered: boolean) => void;
  'aria-describedby'?: string;
  /** Web only (the current item of a set); accepted for parity. */
  'aria-current'?: boolean | 'page' | 'step' | 'location' | 'date' | 'time';
  /** Web only (a heading's level); accepted for parity. */
  'aria-level'?: number;
  /** Web only (the id of what this controls); accepted for parity. */
  'aria-controls'?: string;

  /** With a range role (`progressbar`, `meter`, `slider`): its value. */
  'aria-valuenow'?: number;
  'aria-valuemin'?: number;
  'aria-valuemax'?: number;
  'aria-valuetext'?: string;

  /** Padding */
  p?: 'none' | 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl';
  /** Padding X-axis */
  px?: 'none' | 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl';
  /** Padding Y-axis */
  py?: 'none' | 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl';
  /** Margin */
  m?: 'none' | 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl' | 'auto';
  /** Margin X-axis */
  mx?: 'none' | 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl' | 'auto';
  /** Margin Y-axis */
  my?: 'none' | 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl' | 'auto';
  /** Background color */
  bg?:
    | 'transparent'
    | 'white'
    | 'gray'
    | 'primary'
    | 'success'
    | 'warning'
    | 'danger';
  /** Border */
  border?: boolean;
  /** Border radius */
  rounded?: 'none' | 'sm' | 'md' | 'lg' | 'xl' | 'full';
  /** Shadow */
  shadow?: 'none' | 'sm' | 'md' | 'lg' | 'xl';
  /** Width */
  w?: 'auto' | 'full';
  /** Height */
  h?: 'auto' | 'full';
  /** Additional className */
  className?: string;
}

/**
 * Box Component
 *
 * Fundamental layout primitive with spacing, sizing, and styling props.
 * Acts as a building block for creating layouts and containers.
 *
 * @example
 * ```tsx
 * <Box p="md" bg="white" rounded="lg" shadow="md">
 *   <Text>Card Content</Text>
 * </Box>
 * ```
 */
export const Box: React.FC<BoxProps> = ({
  children,
  p,
  px,
  py,
  m,
  mx,
  my,
  bg,
  border = false,
  rounded,
  shadow,
  w,
  h,
  className,
  as: element,
  role,
  onClick,
  title: _title,
  data: _data,
  dynamicStyle,
  dir,
  fixed = false,
  onSubmit: _onSubmit,
  onKeyDown,
  onResize,
  handle,
  tabIndex,
  onPressAt,
  onHoverChange,
  'aria-describedby': _ariaDescribedby,
  'aria-current': _ariaCurrent,
  'aria-level': _ariaLevel,
  'aria-controls': _ariaControls,
  style,
  onLayout,
  ...viewProps
}) => {
  const view = React.useRef<MeasurableView | null>(null);
  React.useImperativeHandle(
    handle,
    () => elementHandle(() => view.current),
    []
  );

  // Spacing configurations
  const spacingClasses: Record<string, string> = {
    none: '0',
    xs: '1',
    sm: '2',
    md: '4',
    lg: '6',
    xl: '8',
    '2xl': '12',
    auto: 'auto',
  };

  // Background configurations
  const bgClasses = bg
    ? {
        transparent: 'bg-transparent',
        white: 'bg-card',
        gray: 'bg-muted',
        primary: 'bg-primary/10',
        success: 'bg-success/10',
        warning: 'bg-warning/10',
        danger: 'bg-destructive/10',
      }[bg]
    : '';

  // Border radius configurations
  const roundedClasses = rounded
    ? {
        none: 'rounded-none',
        sm: 'rounded-sm',
        md: 'rounded-md',
        lg: 'rounded-lg',
        xl: 'rounded-xl',
        full: 'rounded-full',
      }[rounded]
    : '';

  // Shadow configurations
  const shadowClasses = shadow
    ? {
        none: 'shadow-none',
        sm: 'shadow-sm',
        md: 'shadow-md',
        lg: 'shadow-lg',
        xl: 'shadow-xl',
      }[shadow]
    : '';

  // Width configurations
  const wClasses = w
    ? {
        auto: '',
        full: 'w-full',
      }[w]
    : '';

  // Height configurations
  const hClasses = h
    ? {
        auto: '',
        full: 'h-full',
      }[h]
    : '';

  // Build padding classes
  const paddingClasses: string[] = [];
  if (p) paddingClasses.push('p-' + spacingClasses[p]);
  if (px) paddingClasses.push('px-' + spacingClasses[px]);
  if (py) paddingClasses.push('py-' + spacingClasses[py]);

  // Build margin classes
  const marginClasses: string[] = [];
  if (m) marginClasses.push('m-' + spacingClasses[m]);
  if (mx) marginClasses.push('mx-' + spacingClasses[mx]);
  if (my) marginClasses.push('my-' + spacingClasses[my]);

  const handleLayout =
    onResize || onLayout
      ? (event: LayoutChangeEvent) => {
          onLayout?.(event);
          const { width, height } = event.nativeEvent.layout;
          onResize?.({ width, height });
        }
      : undefined;
  const dynamic = dynamicViewStyle(dynamicStyle);
  const shared = {
    role:
      role === 'listbox'
        ? 'list'
        : role === 'search'
          ? undefined
          : (role ??
            (element && /^h[1-6]$/.test(element) ? 'heading' : undefined)),
    ...(role === 'search' ? { accessibilityRole: 'search' as const } : {}),
    ...(tabIndex !== undefined ? { focusable: tabIndex >= 0 } : {}),
    // Hover exists where there is a pointer (macOS, Windows); the props
    // are unknown to, and ignored by, iOS and Android.
    ...(onHoverChange
      ? {
          onMouseEnter: () => onHoverChange(true),
          onMouseLeave: () => onHoverChange(false),
          onHoverIn: () => onHoverChange(true),
          onHoverOut: () => onHoverChange(false),
        }
      : {}),
    onLayout: handleLayout,
    style:
      dynamic || dir
        ? [dir ? { direction: dir } : undefined, dynamic, style]
        : style,
    // Only the desktop platforms send key events to a view; the prop is
    // theirs, and unknown to (and ignored by) iOS and Android.
    ...(onKeyDown
      ? {
          onKeyDown: (event: Parameters<typeof toKeyboardEvent>[0]) => {
            onKeyDown(toKeyboardEvent(event, ''));
          },
        }
      : {}),
  } as ViewProps;
  const pressable = onClick !== undefined || onPressAt !== undefined;
  const Container = (pressable ? Pressable : View) as React.ElementType;
  const press = onPressAt
    ? (event: GestureResponderEvent) => {
        const native = event.nativeEvent;
        const self =
          event.target === undefined || event.target === event.currentTarget;
        const fallback: PressPoint = {
          x: native.locationX ?? 0,
          y: native.locationY ?? 0,
          width: 0,
          height: 0,
          clientX: native.pageX ?? 0,
          clientY: native.pageY ?? 0,
          self,
        };
        // Measured, not `locationX`: that is relative to the view that
        // took the touch, which may be a child.
        measureView(view.current).then(
          box =>
            onPressAt(
              box
                ? {
                    ...fallback,
                    x: fallback.clientX - box.x,
                    y: fallback.clientY - box.y,
                    width: box.width,
                    height: box.height,
                  }
                : fallback
            ),
          () => onPressAt(fallback)
        );
      }
    : undefined;

  return (
    <Container
      ref={view}
      // A view with a handle must exist natively to be measured: Android
      // (and Fabric's view flattening) removes a layout-only view, and
      // `measure()` then resolves nothing.
      {...(handle !== undefined || onPressAt !== undefined
        ? { collapsable: false }
        : {})}
      {...(pressable ? pressProps(pressHandler(onClick, press)) : {})}
      className={cn(
        fixed && 'absolute inset-0',
        ...paddingClasses,
        ...marginClasses,
        bgClasses,
        border && 'border border-border',
        roundedClasses,
        shadowClasses,
        wClasses,
        hClasses,
        className
      )}
      {...viewProps}
      {...shared}
    >
      {children}
    </Container>
  );
};
