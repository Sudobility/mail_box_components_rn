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
}) => {
  const [current, setCurrent] = React.useState(src);
  const [loading, setLoading] = React.useState(true);
  React.useEffect(() => {
    setCurrent(src);
    setLoading(true);
  }, [src]);

  const classes = cn(
    ROUNDED[rounded],
    border && 'border border-border',
    'overflow-hidden',
    className
  );
  const size = { width: toDimension(width), height: toDimension(height) };

  return (
    <View className={classes} style={size}>
      <RNImage
        source={{ uri: current }}
        accessible={alt !== ''}
        accessibilityLabel={alt || undefined}
        accessibilityIgnoresInvertColors
        resizeMode={RESIZE[objectFit]}
        style={{ width: '100%', height: '100%' }}
        onLoad={() => {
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
