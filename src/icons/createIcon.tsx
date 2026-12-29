/**
 * @fileoverview The icon base the generated Heroicons are built on.
 *
 * Mirrors the web's `@heroicons/react` components: an outline icon strokes its
 * paths at 1.5 with no fill, a solid one fills them, both in `currentColor`, so
 * a text-colour class (`className='text-primary'`) colours the icon through
 * `lib/svg-interop`. Size classes (`h-5 w-5`) size it as on web; with none, or
 * for an axis no class sets, it is `size` points (24, the web default).
 * Hidden from assistive technology unless it is given a label.
 */
import Svg, { Path } from 'react-native-svg';
import '../lib/svg-interop';

export interface HeroIconPath {
  d: string;
  fillRule?: 'evenodd' | 'nonzero';
  clipRule?: 'evenodd' | 'nonzero';
}

export interface IconProps {
  /** Classes: a text-colour class colours the icon; `h-*`/`w-*` size it. */
  className?: string;
  /** Width and height in points when neither a class nor `width`/`height` sets them. Default 24. */
  size?: number;
  /** Width, as on the web `<svg>`. */
  width?: number | string;
  /** Height, as on the web `<svg>`. */
  height?: number | string;
  /** Stroke width of an outline icon (default 1.5); ignored by solid icons. */
  strokeWidth?: number | string;
  /** Accessible label; also makes the icon visible to assistive technology. */
  title?: string;
  /** Accessible label (takes precedence over `title`). */
  'aria-label'?: string;
  /** Hide from assistive technology. Default: hidden unless labelled. */
  'aria-hidden'?: boolean | 'true' | 'false';
  testID?: string;
}

/** A class that sets width (`w-5`, `md:w-6`, `size-4`). */
const WIDTH_CLASS = /(^|\s)([\w-]+:)*(w|size)-\S/;
/** A class that sets height (`h-5`, `size-4`). */
const HEIGHT_CLASS = /(^|\s)([\w-]+:)*(h|size)-\S/;

export function createIcon(
  displayName: string,
  variant: 'outline' | 'solid',
  paths: readonly HeroIconPath[],
  viewBox = '0 0 24 24'
) {
  const Icon = ({
    className,
    size = 24,
    width,
    height,
    strokeWidth = 1.5,
    title,
    'aria-label': ariaLabel,
    'aria-hidden': ariaHidden,
    testID,
  }: IconProps) => {
    const label = ariaLabel ?? title;
    const hidden =
      ariaHidden === undefined
        ? !label
        : ariaHidden === true || ariaHidden === 'true';
    // A size the className sets must not be overridden by a prop:
    // react-native-svg lets width/height props win over style.
    const dims: { width?: number | string; height?: number | string } = {};
    const w =
      width ?? (className && WIDTH_CLASS.test(className) ? undefined : size);
    const h =
      height ?? (className && HEIGHT_CLASS.test(className) ? undefined : size);
    if (w !== undefined) dims.width = w;
    if (h !== undefined) dims.height = h;
    const paint =
      variant === 'outline'
        ? { fill: 'none', stroke: 'currentColor', strokeWidth }
        : { fill: 'currentColor' };
    const a11y = hidden
      ? {
          accessible: false,
          accessibilityElementsHidden: true,
          importantForAccessibility: 'no-hide-descendants' as const,
        }
      : {
          accessible: true,
          accessibilityRole: 'image' as const,
          accessibilityLabel: label,
        };
    return (
      <Svg
        viewBox={viewBox}
        {...dims}
        {...paint}
        className={className}
        testID={testID}
        {...a11y}
      >
        {paths.map(p =>
          variant === 'outline' ? (
            <Path
              key={p.d}
              strokeLinecap='round'
              strokeLinejoin='round'
              d={p.d}
            />
          ) : (
            <Path
              key={p.d}
              d={p.d}
              fillRule={p.fillRule}
              clipRule={p.clipRule}
            />
          )
        )}
      </Svg>
    );
  };
  Icon.displayName = displayName;
  return Icon;
}
