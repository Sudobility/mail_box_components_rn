/**
 * @sudobility/components-rn
 * React Native UI component library for Sudobility
 */

// Utilities
export { cn } from './lib/utils';
export {
  canCopyText,
  canShare,
  copyText,
  openUrl,
  shareContent,
} from './lib/platform-services';
export type { OpenUrlOptions, ShareContent } from './lib/platform-services';
// Platform services with one interface on web and React Native.
export {
  KeyboardShortcutRoot,
  matchesShortcut,
  useKeyboardShortcut,
} from './lib/keyboard-shortcut';
export type {
  KeyEventLike,
  KeyboardShortcutEvent,
  KeyboardShortcutOptions,
  KeyboardShortcutRootProps,
  MatchShortcutOptions,
} from './lib/keyboard-shortcut';
export {
  OutsidePressBox,
  OutsidePressLayer,
  useOutsidePress,
} from './lib/outside-press';
export type {
  OutsidePressBoxProps,
  OutsidePressLayerProps,
  OutsidePressOptions,
  OutsidePressRef,
} from './lib/outside-press';
export {
  bytesToUri,
  canPickFile,
  canSaveFile,
  pickFile,
  saveFile,
  setFileServices,
} from './lib/file-services';
export type {
  FileServices,
  PickFileOptions,
  PickedFile,
  SaveFileOptions,
} from './lib/file-services';
export { getPixelRatio, useWindowSize } from './lib/window-size';
export {
  canCropImage,
  cropImageTiles,
  setImageServices,
} from './lib/image-services';
export type {
  CropImageTilesOptions,
  ImageServices,
} from './lib/image-services';
export { PersistentFileInput } from './ui/PersistentFileInput';
export type { PersistentFileInputProps } from './ui/PersistentFileInput';
export { DropZone } from './ui/DropZone';
export type { DropZoneProps } from './ui/DropZone';
export { PasteArea } from './ui/PasteArea';
export type { PasteAreaProps } from './ui/PasteArea';
export type {
  DataAttributes,
  DynamicStyle,
  ElementBox,
  ElementHandle,
  ElementKeyEvent,
  ElementSize,
  InputHandle,
  PressModifiers,
  PressPoint,
  ScrollAreaHandle,
  ScrollOffset,
  WindowPoint,
} from './lib/element-props';
export { MIN_TOUCH_TARGET, touchSlop } from './lib/touch-target';
export type { HitSlop } from './lib/touch-target';
/*
  Exported because the sibling packages under `packages/` draw their own
  touchables and need the same pair of activation props. Ten copies of a
  four-line function is ten places for the macOS half to be forgotten, which is
  the whole failure this helper exists to prevent.
*/
export { accessibilityTap, pressProps } from './lib/a11y';
export type { PressHandler, PressProps } from './lib/a11y';
export {
  changeHandler,
  hasHandler,
  pointerHandler,
  pressHandler,
  toChangeEvent,
  toKeyboardEvent,
  toPointerEvent,
  toTextEvent,
  webKey,
} from './lib/web-events';
export type {
  WebChangeEvent,
  WebChangeTarget,
  WebEventBase,
  WebEventHandler,
  WebEventTarget,
  WebKeyboardEvent,
  WebPointerEvent,
  WebTextEvent,
  WebTextTarget,
} from './lib/web-events';
/*
  Exported for the same reason `pressProps` is: the sibling packages under
  `packages/` draw their own edge-anchored surfaces and their own text fields,
  and a rule restated per package is a rule three of them will eventually be
  missing. `safeAreaPadding` is the package's "all four edges" rule;
  `textInputDefaults` is its "Android extract mode is off" one.
*/
export { ALL_EDGES, safeAreaPadding } from './lib/safe-area';
export type { SafeAreaEdge } from './lib/safe-area';
export {
  SafeAreaEdgesProvider,
  maskInsets,
  useSafeAreaEdges,
  useSurfaceInsets,
} from './lib/safe-area-edges';
export type { SafeAreaEdgesProviderProps } from './lib/safe-area-edges';
export { textInputDefaults } from './lib/text-input';
export {
  hslTokenToCss,
  resolveThemeColor,
  themeVariableName,
  themeVariableToCss,
  useThemeColor,
} from './lib/theme-color';
export { resolveIconColor, useIconColor } from './lib/icon-color';
export { renderIcon, type IconLike } from './lib/web-content';
// Heroicons, as the web exports them (src/core/icons there).
export * from './icons';
export {
  extractTextColorClasses,
  stripTextColorClasses,
} from './lib/text-color';
// Lets this package's `Svg` elements take a colour from `className`.
import './lib/svg-interop';
export type {
  ColorSchemeName,
  ThemeColorOptions,
  ThemeColorToken,
} from './lib/theme-color';
export { selectTriggerLabelStyle } from './lib/select-trigger';

// UI Components - Core
export * from './ui/Banner';
export * from './ui/Button';
export * from './ui/Card';
export * from './ui/Input';
export * from './ui/Spinner';
export * from './ui/Alert';
export * from './ui/ActionButton';

// UI Components - Layout
export * from './ui/Box';
export * from './ui/BottomActionBar';
export * from './ui/Flex';
export * from './ui/Stack';
export * from './ui/RowColumn';
export * from './ui/Pressable';
export * from './ui/RadioGroup';
export * from './ui/SwipeActions';
export * from './ui/ActionMenu';
// Cross-platform primitives with web twins of the same props: a disclosure,
// vector elements, a drag surface, a reorderable list.
export * from './ui/Disclosure';
// A prose renderer (its parser is `lib/markdown.shared.ts`), a pannable
// node graph and a code block, twins of the web's.
export * from './ui/Markdown';
export * from './lib/markdown.shared';
export * from './ui/GraphSurface';
export * from './ui/CodeBlock';
// The platform's own select, and a block that animates its own show / hide.
export * from './ui/NativeSelect';
export * from './ui/Reveal';
export * from './ui/Svg';
export * from './ui/DragSurface';
export * from './ui/ReorderList';
export * from './ui/Image';
export * from './ui/Divider';
export * from './ui/Separator';
export * from './ui/Container';
export * from './ui/Center';
export * from './ui/Spacer';
export * from './ui/Grid';

// UI Components - Form
export * from './ui/Label';
export * from './ui/TextArea';
export * from './ui/Checkbox';
export * from './ui/Switch';
export * from './ui/HelperText';
export * from './ui/Select';
export * from './ui/PopupSelect';
export * from './ui/SearchInput';
export * from './ui/NumberInput';

// UI Components - Typography
export * from './ui/Text';
export * from './ui/Heading';
export * from './ui/Code';
export * from './ui/TruncatedText';

// UI Components - Display
export * from './ui/AppVersion';
export * from './ui/Badge';
export * from './ui/Avatar';
export * from './ui/Skeleton';
export * from './ui/List';
export * from './ui/IconText';
export * from './ui/FormattedNumber';
export * from './ui/InfoBox';

// UI Components - Feedback
export * from './ui/Progress';
export * from './ui/LevelSlider';
export * from './ui/SegmentedControl';
export * from './ui/Slider';
export * from './ui/Modal';
export * from './ui/FormModal';
export * from './ui/LoginView';
export * from './ui/LoginModal';
export * from './ui/Toast';
export * from './ui/LoadingOverlay';
export * from './ui/LoadingDots';
export * from './ui/Backdrop';

// UI Components - Overlay
export * from './ui/Sheet';
export * from './ui/SheetSelector';
export * from './ui/Tooltip';
export * from './ui/Dialog';
export * from './ui/Popover';
export * from './ui/Portal';
export * from './ui/ModalHost';
export * from './lib/form-factor';
export * from './lib/select-popover';

// UI Components - Navigation
export * from './ui/Tabs';
export * from './ui/Link';
export * from './ui/Breadcrumb';
export * from './ui/Pagination';
export * from './ui/SettingsList';
export * from './ui/NavigationList';

// UI Components - Patterns
export * from './ui/Dropdown';
export * from './ui/AspectRatio';
export * from './ui/AspectFitView';
export * from './ui/QuickActions';
export * from './ui/EmptyState';

// UI Components - Data & Selection
export * from './ui/Calendar';
export * from './ui/DataList';
export * from './ui/CheckableSelect';
export * from './ui/MultiSelect';

// UI Components - Progress
export * from './ui/ProgressCircle';

// UI Components - Layout & Structure
export * from './ui/SideNav';
export * from './ui/Section';
export * from './ui/SectionHeader';
export * from './ui/PageContainer';
export * from './ui/FloatingPanel';

// UI Components - Form (Advanced)
export * from './ui/PhoneInput';
export * from './ui/TimePicker';
export * from './ui/Combobox';

// UI Components - Data Display
export * from './ui/TreeView';
export * from './ui/AddressLink';
export * from './ui/CodeDisplay';

// UI Components - Form (Date/Time)
export * from './ui/DateInput';
export * from './ui/DateTimePicker';

// UI Components - Advanced
export * from './ui/InfiniteScroll';
export * from './ui/LazyFlatList';
export * from './ui/FadeInImage';
export * from './ui/ExternalLink';
export * from './ui/TextInputModal';
export * from './ui/FormAlerts';
export * from './ui/ScrollArea';

// UI Components - Badges & Labels
export * from './ui/SectionBadge';
export * from './ui/ChainBadge';

// UI Components - List Items
export * from './ui/ListItemWithAction';

// UI Components - Overlays & Modals
export * from './ui/Overlay';

// UI Components - Transfer & Selection
export * from './ui/TransferList';

// UI Components - File & Media
export * from './ui/FileInput';

// UI Components - Branding
export * from './ui/Logo';

// UI Components - Animation
export * from './ui/AnimatedCounter';
export * from './ui/AnimatedSection';

// UI Components - Layout (Advanced)
export * from './ui/Masonry';

// UI Components - Icons
export * from './ui/IconContainer';
export * from './ui/GradientIconContainer';

// UI Components - Headers
export * from './ui/PageSectionHeader';

// UI Components - Accessibility
export * from './ui/VisuallyHidden';

// UI Components - i18n
export * from './ui/LanguageSelectorModal';

// UI Components - Navigation (Additional)
export * from './ui/BreadcrumbNav';

// UI Components - Display (Additional)
export * from './ui/Kbd';
export * from './ui/Table';

// UI Components - Command Palette
export * from './ui/Command';

// UI Components - Layout
export * from './ui/ContentLayout';
export * from './ui/MasterDetailLayout';
export * from './ui/PageHeader';
export * from './ui/StandardPageLayout';
export * from './ui/StepList';

// UI Components - Features
export * from './ui/FeatureCard';
export * from './ui/FeatureGrid';
export * from './ui/CTASection';
export * from './ui/PromotionalBanner';
export * from './ui/CollapsibleSection';

// UI Components - Stats & Data Display
export * from './ui/DashboardStatCard';
export * from './ui/StatDisplay';
export * from './ui/KeyValuePair';

// UI Components - Smart Navigation
export * from './ui/SmartLink';
export * from './ui/ScrollSpy';

// UI Components - Advanced Layout
export * from './ui/SplitPane';
export * from './ui/SplitView';
export * from './ui/TabSidebar';
export * from './ui/VirtualList';

/**
 * @deprecated Import directly from `@sudobility/design` instead.
 * These re-exports will be removed in a future major version.
 */
export {
  variants,
  textVariants,
  designTokens,
  colors,
} from '@sudobility/design';
