# mail_box_components_rn (`@sudobility/components-rn`)

> **Git policy — never auto-commit or auto-push.** Leave your work in the
> working tree. Run `git commit`, `git push`, `gh pr create` or
> `scripts/push_all.sh` **only when the user explicitly asks in that turn.**
> Stay on the current branch; do not open feature branches.

The React Native port of the web `@sudobility/components` library — 90+ UI
primitives under `src/ui/`, with design tokens, colors, typography and variant
functions imported from `@sudobility/design`. Built with TypeScript, Vite
(library mode) and NativeWind v4; ships ESM + CJS. BUSL-1.1. Always use `bun`.

**Domain bundles live under `src/<domain>/`** (email, web3, devops, entity,
marketing, subscription, ratelimit, social, finance, … 40-odd) and are
published as subpath exports — `@sudobility/components-rn/email`,
`/web3`, etc., each resolving to `src/<domain>/index.ts`. Core UI is the root
export (`src/index.ts`). This is one library, not a monorepo of sub-packages.

## Commands

- `bun install`
- `bun run build` — `tsc` + `vite build` + `scripts/fix-esm-imports.mjs`
- `bun run type-check` — `tsc --noEmit`
- `bun run lint` — eslint, `--max-warnings 0`
- `bun run format` / `format:check` — prettier
- `bun run test:unit` — jest (react-native preset); `test:watch`, `test:coverage`
- `bun run dev` — vite watch

## Boundaries

- **Types and vocabulary are `@sudobility/types`; design tokens are
  `@sudobility/design`** (`variants`/`v`, `textVariants`, `designTokens`,
  `colors`), re-exported from `src/index.ts`. Do not restate either here.
- **This is the port target.** A control that exists on the web and not in RN
  is ported into this library, never reimplemented in a consumer app.
- **Each component is `src/ui/ComponentName/{ComponentName.tsx, index.ts}`**,
  re-exported from `src/index.ts`; cross-platform logic in a `*.shared.ts`.
  Every component takes `className?`, extends the matching RN base props, and
  exports its `*Props`. Use `Pressable` (not `TouchableOpacity`) and RN
  accessibility props (not ARIA).
- **Handler props use the web's names and signatures** (plan
  `~/projects/sudobility/plans/ui.md`, decisions 3, 4, 13): `onClick`, not
  `onPress`; `onChange`, not `onChangeText`/`onValueChange`; `on<X>Click`, not
  `on<X>Press`. Where the web component passes a DOM event, the RN one passes
  the web-style event built by `lib/web-events` (`pressHandler`,
  `pointerHandler`, `changeHandler`; text fields spread `useWebTextInput` from
  `lib/web-text-input`); where web passes a plain value
  (`SearchInput.onChange(query)`), RN passes the same value. The RN names stay
  as `@deprecated` aliases for one release, called after the web handler.
  Follow-up behaviour (navigate, close a menu) goes in `onPressed`, so
  `e.preventDefault()` cancels it as on web. (`pressProps` below still takes
  the combined handler: `pressProps(pressHandler(onClick, onPress), disabled)`.)

- **Props shared with the web are declared here under the web's name and
  type text**, or `@sudobility/ui`'s generated contract leaves them out. A
  web prop with no meaning here is accepted and ignored, with a comment
  (`title`, `data`, `keepFocus`, `as`, `min`/`max`, `aria-controls`).
  `lib/element-props.ts` holds `DataAttributes`, `DynamicStyle`
  (`dynamicStyle`: data-driven inline style) and `ElementSize` (`onResize`).
  Services with the web's signatures: `lib/platform-services.ts`,
  `lib/file-services.ts` (an app registers `saveFile` / `pickFile` with
  `setFileServices`), `lib/keyboard-shortcut.tsx` (desktop only, and only
  inside a `KeyboardShortcutRoot`), `lib/outside-press.tsx`
  (`OutsidePressLayer`). The `*.shared.ts` files are byte-identical copies of
  the web package's. A new hook or function also needs its name in
  `ui/scripts/gen-contract.mjs` (`values` / `types` of `components`).
- **Third round (1.0.168)**, same rules. `lib/element-props.ts`:
  `DynamicStyle` also carries the font, a string `lineHeight` (a plain
  number in it is points, other units are dropped), per-edge border colours
  and `position` (`dynamicViewStyle` drops the text keys); `ElementHandle`
  (`Box handle`: focus on desktop, `measure()` through `measureInWindow`;
  `viewOf` gets the view back for `DragSurface relativeTo`), `InputHandle`
  (`Input` / `TextArea` `handle`: focus, blur, select all), `PressPoint`
  (`Box onPressAt`: measured in the window when pressed), `WindowPoint`.
  A handle is a `handle` prop, never `ref` (the generator leaves `ref` out).
  `lib/window-size.ts` (`useWindowDimensions`, `PixelRatio`),
  `lib/image-services.ts` (no canvas here: `cropImageTiles` rejects unless
  the app registered one with `setImageServices`), `OutsidePressBox` (the
  `OutsidePressLayer` under a view), `ui/PersistentFileInput` (no element:
  `open` calls the registered `pickFile`, `undefined` without one),
  `ui/Markdown` (drawn with `Text` / `Box` / `Image` / `Pressable` from the
  tree of `lib/markdown.shared.ts`; raw HTML is always text),
  `ui/GraphSurface` (nested scroll views, positioned pressables,
  react-native-svg edges; zoom by its buttons and `fitView` only),
  `ui/CodeBlock` (twin of the web's `core/CodeBlock` without `filename`).
- **Web-only props are accepted and ignored with a comment** in the third
  round too: `Checkbox native`, `Input step` / `title` /
  `stopPressPropagation` / `onDoubleClick`, `SelectTrigger onKeyDown`,
  `SelectContent onCloseAutoFocus`, `ActionMenu anchor` / `testID`,
  `ReorderList as` / `axis` / `group`, `ReorderItem` drag callbacks and
  class names, `DragSurface stopPropagation` / `as` / `title`,
  `OutsidePressBox pressEvent`. `BoxRole` `listbox` is announced as a list
  and `search` as the `search` accessibility role.
- **Also in 1.0.168 (gaps reported by `music_ui`)**: `DynamicStyle`
  `translateX` / `translateY` / `scale` / `rotate` (become the `transform`
  array) and `boxShadow` (passed on; drawn on the new architecture only);
  `Pressable` `aria-busy`, `aria-description` (the hint), `ripple` (Android
  borderless ripple), and `onPointerCancel` / `capturePointer` / `as`
  accepted and ignored; `Spinner` `tone='ink'` + `color`, `pixelSize`,
  `aria-hidden`; `Button handle` (an `ElementHandle`); `Box` `aria-value*`; `ScrollArea` `handle`
  (`scrollTo`), `onScroll`, `onResize`, `scrollEnabled`, `bounces`;
  `Input` `multiline` / `numberOfLines`; `SheetSelector` `aria-label` and
  `size` (ignored); `SvgPath fillRule`, `SvgText` `fontStyle` /
  `fontFamily`, `SvgEllipse`; the compositional `Select` applies its
  `SelectTrigger`'s `className` to the control. `ui/NativeSelect` is
  `Select` over flattened options (group headings not drawn); `ui/Reveal`
  fades and slides its block and unmounts it when closed (JS driver: the
  native one left it invisible on macOS). `Reveal` is not
  `interaction/Collapsible`, which owns a trigger.
- **Fourth round (1.0.169)**: `GraphSurface` pinches with two fingers
  (`zoomable`; plain touch events on the surface, the two scroll views held
  still meanwhile, no gesture library — unproven on a device), draws a
  `minimap` (bottom-right, no touch), reports `onViewChange` and takes a
  `handle` (`GraphSurfaceHandle`); `doubleClickZoom` is ignored.
  `ActionMenu`: `onClose(reason)`, `aria-label` and `itemClassName` on the
  drawn card, `density` / `passThrough` ignored; a `MenuPresenter` gets the
  anchor's `ElementBox` third; `escapeScope` (the web's Escape reach) is
  ignored. `Dropdown triggerLabel` names its trigger (default
  `'Open menu'`); `WalletDropdownMenu` passes what the trigger shows (the
  display name, the status label and the chain badge's text), as the web's
  button is named by its content. `CodeBlock`'s check-mark timer restarts
  on a second copy and is cleared on unmount, and a copy that resolves
  after unmount starts none. `Switch aria-label` is passed on as
  `accessibilityLabel`. `ScrollArea centerContent` (`flexGrow: 1` +
  `justifyContent: 'center'` on the content container). `Box` with a
  `handle` or `onPressAt` is `collapsable={false}` (a flattened view cannot
  be measured). `Text pressRole='none'` (no link role). `CodeBlock`
  `copyIcon` / `copiedIcon` / `emptyText`. Accepted and ignored:
  `ReorderItem dropMarker`, the event of `Pressable onPointerCancel`
  (never called here). Types `ElementBox`, `PressModifiers`.
- **Wallet screens (1.0.170)**, shared through
  `@sudobility/ui/components/web3`: `src/web3` takes the web's props.
  `WalletIcon` takes `wallet` (the display name; `provider` is a
  deprecated override) and `connector` (its `icon` is drawn when it is a
  raster image, else the glyph: React Native's image view draws no SVG);
  `className` is the icon's box, or the row with `showLabel`;
  `iconBasePath` is ignored. `WalletOption.onClick` and
  `WalletMenuItem.onClick` are `() => void` and required (`onPress` stays
  as the deprecated alias); `WalletMenuItem.icon` is a component;
  `WalletVerifyScreen chainType` and `WalletDropdownMenu authStatus` /
  `chainType` take the enums of `@sudobility/types` or their string
  values. `WalletEnvironment.ts`: `detectWalletEnvironment()` answers
  "no extensions, no browser wallet" unless the app registered a detector
  with `setWalletEnvironmentDetector` (same names and signatures as the
  web package, which reads the browser). Tests that draw the kit's own
  pieces under a domain folder rebuild `../../index` from the real
  modules (`web3/__tests__/wallet-screens.test.tsx`): `jest.mocks.cjs`
  replaces the root with a stand-in.
- **`ActionMenu` is the system alert, except with an element anchor**: a
  `Box handle` ref as `anchor` draws a card in a transparent `Modal`
  against that element (`placement`, `align`, `subject`, `hint`, ticked
  `selected` entries, disabled ones dimmed), or calls the presenter an app
  registered with `setMenuPresenter` (macOS's own pop-up menu;
  `onPresenterError` when it rejects). A point anchor is still ignored.
- **`ReorderList hideMoveButtons`** (or `ReorderItem draggable={false}`)
  renders the item as its content alone: a `Pressable` when it has
  `onClick` / `onContextMenu` (long press, with the touch's window point),
  else a `View`; `columns` wraps each item in a box of that share of the
  width (`columnClassName`).
- **`SwipeActions` uses react-native-gesture-handler 2's `Swipeable`**; with
  version 3 (which removed it) it renders the row alone.
- **A compositional `Select` reads its `SelectTrigger` child** for the
  accessible name (`aria-label`, else `title`), `id`, `testID`, `disabled`,
  and the `SelectValue`'s `placeholder` (`triggerFromChildren`): the markers
  render nothing themselves.

## Cross-cutting rules (each pinned by a test; do not relearn them)

- **A touchable wires `onPress` AND `onAccessibilityTap` — spread
  `pressProps(handler, disabled)` from `lib/a11y`, never write `onPress`
  alone.** On react-native-macos an assistive activation arrives *only* as
  `onAccessibilityTap` (no synthesized press), so a press-only control focuses,
  announces, and does nothing; iOS hides the gap by falling back to a press.
  `pressProps` withholds the tap when `disabled`, and `accessibilityState` must
  report `disabled`/`selected`/`checked` too. Exemption: a
  `/* no-a11y-tap: <reason> */` comment inside the tag (used by a few scrim-
  swallowing modal panels); a bare one with no reason is not an exemption.
  `__tests__/accessibility-tap-guard.test.ts` fails on any violation via the
  parsing scanner `jest.touchable-scan.cjs` (it parses, not pattern-matches —
  a hand-written blanker once ate a file at a JSX apostrophe and hid real bugs).
- **Every colour is a semantic token, and a class wherever NativeWind can carry
  it** — a class resolves against the host's runtime `vars()`, so a host can
  pick Dark on a light-OS device; `useColorScheme()` / `colors.raw` get that
  wrong. Props that look like strings often take a class: `ActivityIndicator`
  (`className='text-primary'`), `TextInput` placeholder, an `Svg` made in this
  package's JSX (via `lib/svg-interop`, `fill='currentColor'`). What cannot take
  a class (`Switch` `trackColor`, icon `color`) uses `useThemeColor`
  (`lib/theme-color`); an icon slot via `resolveIconColor` (`lib/icon-color`);
  cache per theme with `themeCached` (`lib/theme-cache`), never at module load.
  RN `Text` inherits no colour — put the `text-*` class on the `Text`.
  `__tests__/theme-color-scan.test.ts` refuses `colors.raw`, hex, palette
  classes and `color=` on `ActivityIndicator` (allow-list with a reason each;
  `bg-black/NN` scrims exempt).
- **Full-screen / edge-anchored surfaces pad all four insets — spread
  `safeAreaPadding(insets, edges?)` from `lib/safe-area`, not hand paddings.**
  The bug is always `left`/`right` forgotten: a portrait phone reports both as
  **0**, so it looks fine everywhere until a landscape cutout takes a whole
  column (a modal's close button landed entirely inside it). Padding not margin,
  applied inside the surface; a centred card is centred in the *safe area* and
  capped at the safe width; `edges` only for a surface that truly touches some
  (a bottom sheet skips top — see `SHEET_EDGES`). `SafeAreaView` from
  `react-native-safe-area-context` already does all four — don't narrow it with
  `edges` without the same reasoning. `__tests__/safe-area-insets.test.tsx`
  pins it against asymmetric insets (159 left, 0 right).
- **A picker trigger's label uses `selectTriggerLabelStyle` from
  `lib/select-trigger`, never `flex: 1`.** `flex:1` sets `flexBasis:0` (text
  needs no width); in a content-sized parent (a toolbar/settings row) the
  trigger collapses to a bare chevron. Needs `flexBasis:'auto'` + `flexGrow:1`
  + `flexShrink:1` with `numberOfLines={1}`.
- **Every `TextInput` spreads `textInputDefaults` from `lib/text-input`**
  (carries `disableFullscreenUI: true`, or Android replaces the app with a
  full-screen editor in landscape). Spread it *before* a caller's props so a
  caller can opt back in; components taking no props spread declare their own
  defaulted `disableFullscreenUI?`. `__tests__/text-input-defaults.test.tsx`
  fails on a bare `<TextInput>` in `src/ui`. Domain bundles write the prop
  literally (they resolve this package from npm, not source).

- **Master/detail navigation is `MasterDetailLayout`'s navigator form**
  (`masterScreens`/`detailScreens`, `MasterDetailNavigator.tsx`): wide, two
  independent stacks (split view controller); narrow, one stack nested in the
  host navigator so its linking reaches the screens. Screens choose with
  `useMasterDetail().showDetail({ name, params })` and highlight with
  `selected`. Apps use it instead of hand-built split views (plan decision 19).
  The content form (`masterContent`/`detailContent`) is the web's API.

## Build / packaging

- **Vite library mode**, ESM + CJS, declarations with source maps, not
  minified. `@/` → `src/`. Externals: React, React Native, NativeWind,
  `@sudobility/design`, clsx, CVA. **The `react-native` field (and each export's
  `react-native` condition) points at `src/`**, so Metro consumers run source,
  not `dist` — a locally built copy must have its `src/` synced in too, or the
  app runs source while tests (reading `dist`) pass against the new code.
- **Native slider:** `MoosiacNativeSlider` is a Fabric component — AppKit
  `NSSlider` on macOS (`macos/*.mm`), Composition on Windows (`windows/`,
  `windows/codegen`) — declared in `package.json` `codegenConfig` and shipped
  via `mail_box_components_rn.podspec` (iOS/macOS source under `macos/`,
  guarded by `TARGET_OS_OSX`). iOS uses `@react-native-community/slider`.
- **Jest** uses the react-native preset; `transformIgnorePatterns` must name
  every ESM dep by hand *and* allow bun's `.bun/<pkg>@<ver>/node_modules/<pkg>`
  layout. `jest.mocks.cjs` mocks native modules that throw at import.
- **styling:** `cn()` (`lib/utils`) wraps clsx. Variant maps are plain objects
  in each component; core components (Button, Input, Alert, Card) call
  `@sudobility/design` variant functions. Dark mode via `dark:` classes.

## Structure

- `src/index.ts` — root export (core UI). `src/<domain>/index.ts` — subpath
  exports.
- `src/ui/*` — 90+ component dirs.
- `src/lib/*` — the shared rules above: `a11y`, `theme-color`/`icon-color`/
  `text-color`/`theme-cache`/`svg-interop`, `safe-area`/`safe-area-edges`,
  `select-trigger`/`select-popover`, `text-input`, `touch-target`,
  `form-factor`/`large-screen`, `platform-stack`, `utils` (`cn`).
- `src/__tests__/*` — the guard tests named above; `jest.touchable-scan.cjs`
  (repo root) is the one shared touchable scanner.
- `macos/`, `windows/` — native slider.

## Screen rendering — safe area (per axis, by whether it scrolls)

Pad by the actual inset value, never a magic number. **Not scrollable on an
axis** → pad that axis's insets (content stops clear of status bar / notch /
home indicator / cutout). **Scrollable on an axis** → render full-bleed and
give that axis *scroll* insets (`contentInset` + `scrollIndicatorInsets`, or
`contentInsetAdjustmentBehavior="automatic"`). **Bottom CTA under a tab bar:**
`insets.bottom` already includes the tab-bar height — pad by `insets.bottom`
and nothing more; never add the tab-bar height on top, re-reserve it on the
root, or swap the inset for a flat gap. Canonical fixed screen: flex-column
root → content/scroll region → bottom action bar as last child padding
`insets.bottom`.
