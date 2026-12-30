import * as React from 'react';
import {
  ActivityIndicator,
  Image as RNImage,
  View,
  type ImageResizeMode,
} from 'react-native';
import { cn } from '../../lib/utils';
import { toDimension } from '../../lib/web-content';

/**
 * Image, with the props of the web `Image` in `@sudobility/components`
 * (`src`, `alt`, `fallback`, `objectFit`, …), so shared code shows an image
 * the same way on both (plan `ui.md`, phase 1d).
 *
 * - `alt` is the accessibility label (empty `alt` hides the image from
 *   assistive technology, as on web).
 * - `objectFit` maps to `resizeMode`: `cover`, `contain`, `fill` → `stretch`,
 *   `none` → `center`, `scale-down` → `contain`.
 * - `fallback` replaces `src` once it fails to load.
 * - `loading` is accepted for parity and ignored: React Native loads images
 *   when they render.
 * - Without `width` / `height` the image takes its size from `className`
 *   (a remote image has no intrinsic size in React Native).
 * - `objectPosition` (which part of a cropped `cover` image stays in view)
 *   has no React Native style. It is emulated once the image has loaded and
 *   the box is laid out: the image is drawn at its covering size and pinned
 *   to that edge, the box clipping the rest. Until then, and for every other
 *   `objectFit`, the image is centred as React Native centres it.
 * - `title` (the web's tooltip) is accepted and ignored.
 */
export interface ImageProps {
  src: string;
  alt: string;
  fallback?: string;
  width?: string | number;
  height?: string | number;
  objectFit?: 'none' | 'fill' | 'contain' | 'cover' | 'scale-down';
  loading?: 'eager' | 'lazy';
  showLoader?: boolean;
  rounded?: 'none' | 'sm' | 'md' | 'lg' | 'full';
  border?: boolean;
  className?: string;
  onLoad?: () => void;
  onError?: () => void;
  objectPosition?: 'center' | 'top' | 'bottom' | 'left' | 'right';
  testID?: string;
  title?: string;
  /**
   * Android: the fade-in when the picture has loaded, in milliseconds
   * (React Native's default is 300); 0 shows it at once. iOS and the web
   * never fade.
   */
  fadeDuration?: number;
}

interface Size {
  width: number;
  height: number;
}

/**
 * Where a `cover` image of `image` size sits in a `box` so that the
 * `position` edge stays in view: its drawn size and offsets.
 */
export function coverPlacement(
  box: Size,
  image: Size,
  position: NonNullable<ImageProps['objectPosition']>
): { width: number; height: number; left: number; top: number } | undefined {
  if (!(box.width > 0 && box.height > 0 && image.width > 0 && image.height > 0))
    return undefined;
  const scale = Math.max(box.width / image.width, box.height / image.height);
  const width = image.width * scale;
  const height = image.height * scale;
  const spareX = box.width - width;
  const spareY = box.height - height;
  return {
    width,
    height,
    left: position === 'left' ? 0 : position === 'right' ? spareX : spareX / 2,
    top: position === 'top' ? 0 : position === 'bottom' ? spareY : spareY / 2,
  };
}

const RESIZE: Record<NonNullable<ImageProps['objectFit']>, ImageResizeMode> = {
  cover: 'cover',
  contain: 'contain',
  fill: 'stretch',
  none: 'center',
  'scale-down': 'contain',
};

const ROUNDED: Record<NonNullable<ImageProps['rounded']>, string> = {
  none: '',
  sm: 'rounded-sm',
  md: 'rounded-md',
  lg: 'rounded-lg',
  full: 'rounded-full',
};

export const Image: React.FC<ImageProps> = ({
  src,
  alt,
  fallback,
  width,
  height,
  objectFit = 'cover',
  showLoader = false,
  rounded = 'none',
  border = false,
  className,
  onLoad,
  onError,
  objectPosition = 'center',
  testID,
  fadeDuration,
}) => {
  const [current, setCurrent] = React.useState(src);
  const [loading, setLoading] = React.useState(true);
  const [box, setBox] = React.useState<Size | null>(null);
  const [natural, setNatural] = React.useState<Size | null>(null);
  React.useEffect(() => {
    setCurrent(src);
    setLoading(true);
    setNatural(null);
  }, [src]);

  const positioned = objectFit === 'cover' && objectPosition !== 'center';
  const placement =
    positioned && box && natural
      ? coverPlacement(box, natural, objectPosition)
      : undefined;

  const classes = cn(
    ROUNDED[rounded],
    border && 'border border-border',
    'overflow-hidden',
    className
  );
  const size = { width: toDimension(width), height: toDimension(height) };

  return (
    <View
      className={classes}
      style={size}
      testID={testID}
      onLayout={
        positioned
          ? event => {
              const { width: w, height: h } = event.nativeEvent.layout;
              setBox(prev =>
                prev && prev.width === w && prev.height === h
                  ? prev
                  : { width: w, height: h }
              );
            }
          : undefined
      }
    >
      <RNImage
        source={{ uri: current }}
        accessible={alt !== ''}
        accessibilityLabel={alt || undefined}
        // Announced as an image, as the web's `<img alt>`; a decorative
        // one (empty `alt`) is not announced at all.
        role={alt !== '' ? 'img' : undefined}
        accessibilityRole={alt !== '' ? 'image' : undefined}
        {...(fadeDuration !== undefined ? { fadeDuration } : {})}
        accessibilityIgnoresInvertColors
        resizeMode={RESIZE[objectFit]}
        style={
          placement
            ? { position: 'absolute', ...placement }
            : { width: '100%', height: '100%' }
        }
        onLoad={event => {
          const source = event?.nativeEvent?.source;
          if (positioned && source?.width && source?.height) {
            setNatural({ width: source.width, height: source.height });
          }
          setLoading(false);
          onLoad?.();
        }}
        onError={() => {
          if (fallback && current !== fallback) {
            setCurrent(fallback);
            return;
          }
          setLoading(false);
          onError?.();
        }}
      />
      {showLoader && loading && (
        <View className='absolute inset-0 items-center justify-center'>
          <ActivityIndicator className='text-muted-foreground' />
        </View>
      )}
    </View>
  );
};
Image.displayName = 'Image';
