/**
 * The navigator form of `MasterDetailLayout` (React Native only): master and
 * detail are each a navigation stack, as in a split view controller.
 *
 * - **Wide** (a tablet, a desktop window): two independent stacks side by
 *   side. A master screen pushes within the master, a detail screen within the
 *   detail, and each has its own back. Choosing an item
 *   (`useMasterDetail().showDetail({ name, params })`) resets the detail stack
 *   to that screen; with nothing chosen the detail shows `emptyDetail`.
 * - **Narrow** (a phone): one stack holding both sets of screens; choosing an
 *   item pushes it over the master, and Back returns to the list.
 *
 * Narrow, inside a host navigator (the usual case: the layout is a tab's
 * screen), the stack nests in the host's navigation tree, so the host's
 * linking config and `navigate('Tab', { screen: 'Detail' })` reach its
 * screens as they reach a plain stack. Wide, each column is an independent
 * tree; a deep link reaches it through `detailRoute`.
 *
 * Crossing the breakpoint (a rotation, a window resize) rebuilds the stacks
 * and keeps the chosen item: narrow → wide opens the detail on it, wide →
 * narrow pushes it over the master.
 *
 * On the web `MasterDetailLayout` takes content, not screens, and handles a
 * phone itself; this form is for the apps' React Native navigation.
 */
import * as React from 'react';
import {
  View,
  useWindowDimensions,
  type LayoutChangeEvent,
} from 'react-native';
import type { NativeStackNavigationOptions } from '@react-navigation/native-stack';
import type {
  NavigationContainerRef,
  ParamListBase,
  Theme,
} from '@react-navigation/native';
import {
  CAN_DRILL_IN,
  MasterDetailContext,
  SPLIT_DETAIL_MIN_WIDTH,
  SPLIT_PRIMARY_PANEL_WIDTH,
  TwoColumn,
  loadNav,
  type MasterDetailContextValue,
  type MasterDetailRoute,
} from './MasterDetailLayout';

/** A screen of one of the two stacks. */
export interface MasterDetailScreen {
  /** Route name; unique across both stacks (they share one stack when narrow). */
  name: string;
  component: React.ComponentType<any>;
  options?:
    | NativeStackNavigationOptions
    | ((props: {
        route: any;
        navigation: any;
      }) => NativeStackNavigationOptions);
  initialParams?: object;
}

/** The navigator form's props (beside the layout's width props). */
export interface MasterDetailNavigatorOptions {
  /**
   * The master stack's screens; the first is its root. Define the array at
   * module level (or memoize it): a new array rebuilds the stacks.
   */
  masterScreens: MasterDetailScreen[];
  /** The detail stack's screens; `showDetail` names one of them. */
  detailScreens: MasterDetailScreen[];
  /** Wide, the detail when nothing is chosen ("Select an item"). */
  emptyDetail?: React.ReactNode;
  /**
   * The chosen detail from outside (a deep link): shown when it changes
   * (compared by value). Pair with `onDetailRouteChange` to keep it in step.
   */
  detailRoute?: MasterDetailRoute | null;
  /** The chosen detail changed (chosen, cleared, or Back when narrow). */
  onDetailRouteChange?: (route: MasterDetailRoute | null) => void;
  /** Options for every screen of both stacks (e.g. `{ headerShown: true }`). */
  screenOptions?: NativeStackNavigationOptions;
  /** Wraps each column (wide) or the stack (narrow), e.g. an error boundary. */
  paneWrapper?: React.ComponentType<{ children: React.ReactNode }>;
}

interface Props extends MasterDetailNavigatorOptions {
  masterWidth?: number;
  collapsible?: boolean;
  detailMinWidth?: number;
  breakpoint?: number;
  theme?: Theme;
  headerTitleAlign?: 'left' | 'center';
}

const keyOf = (route: MasterDetailRoute | null | undefined) =>
  route ? JSON.stringify([route.name, route.params ?? null]) : '';

/** Shared state the per-screen wrappers read. */
interface NavigatorState {
  isWide: boolean;
  selected: MasterDetailRoute | null;
  /**
   * Choose a detail (its stack starts over at it), or, with `stack`, record
   * the detail stack the user is on (`route` its root).
   */
  select: (
    route: MasterDetailRoute | null,
    stack?: MasterDetailRoute[]
  ) => void;
  /** The detail stack: root first, carried across the breakpoint. */
  detailStack: React.MutableRefObject<MasterDetailRoute[]>;
  /** Narrow: the detail stack to push once the master mounts. */
  pending: React.MutableRefObject<MasterDetailRoute[]>;
  /** Narrow: the stack's navigation while its master root is mounted. */
  rootNav: React.MutableRefObject<NarrowNavigation | null>;
}

type NarrowNavigation = {
  navigate: (name: string, params?: object) => void;
  push: (name: string, params?: object) => void;
  getState: () => { index: number; routes: MasterDetailRoute[] } | undefined;
};
const NavigatorStateContext = React.createContext<NavigatorState | null>(null);

const Identity = ({ children }: { children: React.ReactNode }) => (
  <>{children}</>
);

export function MasterDetailNavigator({
  masterScreens,
  detailScreens,
  emptyDetail,
  detailRoute,
  onDetailRouteChange,
  screenOptions,
  paneWrapper: Pane = Identity,
  masterWidth = SPLIT_PRIMARY_PANEL_WIDTH,
  collapsible = true,
  detailMinWidth = SPLIT_DETAIL_MIN_WIDTH,
  breakpoint,
  theme,
  headerTitleAlign,
}: Props) {
  const window = useWindowDimensions();
  const [measured, setMeasured] = React.useState<number | null>(null);
  const onLayout = React.useCallback((e: LayoutChangeEvent) => {
    setMeasured(e.nativeEvent.layout.width);
  }, []);
  const effectiveBreakpoint =
    breakpoint ?? (collapsible ? masterWidth + detailMinWidth : 0);
  // Until measured, the window's width: a wrong first guess would build the
  // stacks twice.
  const width = measured ?? window.width;
  const isWide = !CAN_DRILL_IN || width >= effectiveBreakpoint;

  const [selected, setSelected] = React.useState<MasterDetailRoute | null>(
    detailRoute ?? null
  );
  const selectedKey = keyOf(selected);
  const onChangeRef = React.useRef(onDetailRouteChange);
  onChangeRef.current = onDetailRouteChange;
  const pending = React.useRef<MasterDetailRoute[]>([]);
  const rootNav = React.useRef<NarrowNavigation | null>(null);
  const detailStack = React.useRef<MasterDetailRoute[]>(
    detailRoute ? [detailRoute] : []
  );
  const selectedRef = React.useRef(selected);
  const select = React.useCallback(
    (route: MasterDetailRoute | null, stack?: MasterDetailRoute[]) => {
      detailStack.current = stack ?? (route ? [route] : []);
      // Nothing chosen: nothing left to push on the next narrow build.
      if (!route) pending.current = [];
      if (keyOf(selectedRef.current) === keyOf(route)) return;
      selectedRef.current = route;
      setSelected(route);
    },
    []
  );
  // The host hears of a change after it is committed, never during a render
  // (a host that sets state in the callback would otherwise update while
  // this renders).
  const reportedKey = React.useRef(selectedKey);
  React.useEffect(() => {
    if (reportedKey.current === selectedKey) return;
    reportedKey.current = selectedKey;
    onChangeRef.current?.(selectedRef.current);
  }, [selectedKey]);

  // A new `detailRoute` from outside is shown.
  const outsideKey = keyOf(detailRoute);
  const firstOutside = React.useRef(true);
  React.useEffect(() => {
    if (firstOutside.current) {
      firstOutside.current = false;
      return;
    }
    const route = outsideKey
      ? (JSON.parse(outsideKey) as [string, object | null])
      : null;
    const next = route
      ? { name: route[0], ...(route[1] ? { params: route[1] } : {}) }
      : null;
    if (!isWide && next) {
      // Narrow: the host's linking has usually opened it already; else open
      // it in the built stack, or once the stack is built.
      const nav = rootNav.current;
      if (nav) {
        const navState = nav.getState();
        const top = navState?.routes[navState.index];
        if (keyOf(top) !== keyOf(next)) nav.navigate(next.name, next.params);
      } else {
        pending.current = [next];
      }
    }
    select(next);
  }, [outsideKey]); // eslint-disable-line react-hooks/exhaustive-deps

  // Narrow with a selection (given up front, or carried across the
  // breakpoint): push its whole detail stack over the master once built.
  const wasWide = React.useRef<boolean | null>(null);
  if (wasWide.current !== isWide) {
    wasWide.current = isWide;
    if (!isWide && selected) {
      pending.current =
        keyOf(detailStack.current[0]) === selectedKey
          ? [...detailStack.current]
          : [selected];
    }
  }

  const state = React.useMemo<NavigatorState>(
    () => ({ isWide, selected, select, detailStack, pending, rootNav }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [isWide, selectedKey, select]
  );

  const wrappedMaster = useWrapped(masterScreens);
  const wrappedDetail = useWrapped(detailScreens);
  const options = React.useMemo<NativeStackNavigationOptions>(
    () => ({ headerTitleAlign, ...screenOptions }),
    [headerTitleAlign, screenOptions]
  );

  return (
    <NavigatorStateContext.Provider value={state}>
      <View testID='master-detail' style={{ flex: 1 }} onLayout={onLayout}>
        {isWide ? (
          <TwoColumn
            masterWidth={masterWidth}
            context={{
              isWide: true,
              selected,
              // No route (a list that only reports a press): nothing to
              // choose, and the current choice stays.
              showDetail: route => {
                if (route) select(route);
              },
              showMaster: () => select(null),
            }}
            master={
              <Pane>
                <IndependentStack
                  screens={wrappedMaster}
                  options={options}
                  theme={theme}
                />
              </Pane>
            }
            detail={
              <Pane>
                {selected ? (
                  <DetailStack
                    screens={wrappedDetail}
                    options={options}
                    theme={theme}
                    selected={selected}
                    selectedKey={selectedKey}
                    detailStack={detailStack}
                  />
                ) : (
                  (emptyDetail ?? null)
                )}
              </Pane>
            }
          />
        ) : (
          <Pane>
            <NarrowStack
              master={wrappedMaster}
              detail={wrappedDetail}
              detailNames={detailScreens.map(s => s.name)}
              options={options}
              theme={theme}
            />
          </Pane>
        )}
      </View>
    </NavigatorStateContext.Provider>
  );
}

/**
 * Each screen's component, wrapped so `useMasterDetail()` inside it drives
 * this navigator (and, narrow, the stack it is in).
 */
function useWrapped(screens: MasterDetailScreen[]): MasterDetailScreen[] {
  return React.useMemo(
    () =>
      screens.map(screen => {
        const Inner = screen.component;
        const Wrapped = (props: any) => (
          <ScreenContext>
            <Inner {...props} />
          </ScreenContext>
        );
        Wrapped.displayName = `MasterDetail(${screen.name})`;
        return { ...screen, component: Wrapped };
      }),
    [screens]
  );
}

function ScreenContext({ children }: { children: React.ReactNode }) {
  const state = React.useContext(NavigatorStateContext)!;
  const navigation = loadNav().native.useNavigation<{
    navigate: (name: string, params?: object) => void;
    popToTop: () => void;
  }>();
  const value = React.useMemo<MasterDetailContextValue>(
    () =>
      state.isWide
        ? {
            isWide: true,
            selected: state.selected,
            showDetail: route => {
              if (route) state.select(route);
            },
            showMaster: () => state.select(null),
          }
        : {
            isWide: false,
            selected: state.selected,
            showDetail: route => {
              if (route) navigation.navigate(route.name, route.params);
            },
            showMaster: () => navigation.popToTop(),
          },
    [state, navigation]
  );
  return (
    <MasterDetailContext.Provider value={value}>
      {children}
    </MasterDetailContext.Provider>
  );
}

function renderScreens(
  Stack: ReturnType<typeof loadNav>['Stack'],
  screens: MasterDetailScreen[]
) {
  return screens.map(s => (
    <Stack.Screen
      key={s.name}
      name={s.name}
      component={s.component}
      options={s.options as any}
      initialParams={s.initialParams}
    />
  ));
}

/** A wide column: a stack in a navigation tree of its own. */
function IndependentStack({
  screens,
  options,
  theme,
}: {
  screens: MasterDetailScreen[];
  options: NativeStackNavigationOptions;
  theme?: Theme;
}) {
  const { native, Stack } = loadNav();
  const { NavigationContainer, NavigationIndependentTree } = native;
  const hostTheme = React.useContext(native.ThemeContext) as Theme | undefined;
  return (
    <NavigationIndependentTree>
      <NavigationContainer theme={theme ?? hostTheme}>
        <Stack.Navigator screenOptions={options}>
          {renderScreens(Stack, screens)}
        </Stack.Navigator>
      </NavigationContainer>
    </NavigationIndependentTree>
  );
}

/** The wide detail column: reset to the chosen screen whenever it changes. */
function DetailStack({
  screens,
  options,
  theme,
  selected,
  selectedKey,
  detailStack,
}: {
  screens: MasterDetailScreen[];
  options: NativeStackNavigationOptions;
  theme?: Theme;
  selected: MasterDetailRoute;
  selectedKey: string;
  detailStack: React.MutableRefObject<MasterDetailRoute[]>;
}) {
  const { native, Stack } = loadNav();
  const { NavigationContainer, NavigationIndependentTree } = native;
  const hostTheme = React.useContext(native.ThemeContext) as Theme | undefined;
  const ref = React.useRef<NavigationContainerRef<ParamListBase>>(null);
  const shown = React.useRef(selectedKey);
  React.useEffect(() => {
    if (shown.current === selectedKey) return;
    shown.current = selectedKey;
    if (ref.current?.isReady()) {
      ref.current.reset({
        index: 0,
        routes: [{ name: selected.name, params: selected.params }],
      });
    }
  }, [selectedKey, selected]);
  // Opens on the stack the user was on (carried from narrow), else the
  // chosen screen alone.
  const [initialState] = React.useState(() => {
    const carried =
      keyOf(detailStack.current[0]) === selectedKey ? detailStack.current : [];
    const routes = (carried.length ? carried : [selected]).map(r => ({
      name: r.name,
      params: r.params,
    }));
    return { index: routes.length - 1, routes };
  });
  if (!screens.some(s => s.name === selected.name)) {
    console.warn(
      `[MasterDetailLayout] showDetail: "${selected.name}" is not one of detailScreens.`
    );
    return null;
  }
  return (
    <NavigationIndependentTree>
      <NavigationContainer
        ref={ref}
        theme={theme ?? hostTheme}
        initialState={initialState}
        onStateChange={navState => {
          if (!navState) return;
          detailStack.current = navState.routes.map(r => ({
            name: r.name,
            ...(r.params ? { params: r.params as object } : {}),
          }));
        }}
      >
        <Stack.Navigator screenOptions={options}>
          {renderScreens(Stack, screens)}
        </Stack.Navigator>
      </NavigationContainer>
    </NavigationIndependentTree>
  );
}

/**
 * Narrow: one stack of both sets. Nested in the host's navigator when there is
 * one (its linking and `navigate` reach these screens), else a tree of its own.
 */
function NarrowStack({
  master,
  detail,
  detailNames,
  options,
  theme,
}: {
  master: MasterDetailScreen[];
  detail: MasterDetailScreen[];
  detailNames: string[];
  options: NativeStackNavigationOptions;
  theme?: Theme;
}) {
  const { native, Stack } = loadNav();
  const state = React.useContext(NavigatorStateContext)!;
  const hosted = React.useContext(native.NavigationContext) !== undefined;
  const names = React.useMemo(() => new Set(detailNames), [detailNames]);

  // The chosen detail follows the stack: its detail screens, the first one
  // the choice (the root of the detail stack), or none.
  const listeners = React.useMemo(
    () => ({
      state: (e: any) => {
        const navState = e?.data?.state;
        if (!navState?.routes) return;
        const routes = navState.routes as {
          name: string;
          params?: object;
        }[];
        const stack = routes
          .filter(r => names.has(r.name))
          .map(r => ({
            name: r.name,
            ...(r.params ? { params: r.params } : {}),
          }));
        state.select(stack[0] ?? null, stack);
      },
    }),
    [names, state]
  );

  const masterNames = new Set(master.map(s => s.name));
  const all = [
    ...withPending(master, state.pending, state.rootNav),
    ...detail.filter(s => !masterNames.has(s.name)),
  ];
  const navigator = (
    <Stack.Navigator
      screenOptions={options}
      screenListeners={listeners}
      initialRouteName={master[0]?.name}
    >
      {renderScreens(Stack, all)}
    </Stack.Navigator>
  );
  if (hosted) return navigator;
  const { NavigationContainer, NavigationIndependentTree } = native;
  return (
    <NavigationIndependentTree>
      <NavigationContainer theme={theme}>{navigator}</NavigationContainer>
    </NavigationIndependentTree>
  );
}

/** The master root pushes a pending selection (wide → narrow) once mounted. */
function withPending(
  master: MasterDetailScreen[],
  pending: React.MutableRefObject<MasterDetailRoute[]>,
  rootNav: React.MutableRefObject<NarrowNavigation | null>
): MasterDetailScreen[] {
  const [root, ...rest] = master;
  if (!root) return master;
  return [
    { ...root, component: PendingPusher(root.component, pending, rootNav) },
    ...rest,
  ];
}

// Per layout (keyed on its `pending` ref), per root component: a stable
// component type, so the stack does not remount the root on a re-render.
const pusherCache = new WeakMap<
  object,
  WeakMap<object, React.ComponentType<object>>
>();
function PendingPusher(
  Inner: React.ComponentType<any>,
  pending: React.MutableRefObject<MasterDetailRoute[]>,
  rootNav: React.MutableRefObject<NarrowNavigation | null>
): React.ComponentType<object> {
  let perLayout = pusherCache.get(pending);
  if (!perLayout) {
    perLayout = new WeakMap();
    pusherCache.set(pending, perLayout);
  }
  const cached = perLayout.get(Inner);
  if (cached) return cached;
  const Pusher = (props: any) => {
    const navigation = loadNav().native.useNavigation<NarrowNavigation>();
    React.useEffect(() => {
      rootNav.current = navigation;
      const routes = pending.current;
      pending.current = [];
      for (const route of routes) navigation.push(route.name, route.params);
      return () => {
        if (rootNav.current === navigation) rootNav.current = null;
      };
    }, [navigation]);
    return <Inner {...props} />;
  };
  perLayout.set(Inner, Pusher);
  return Pusher;
}
