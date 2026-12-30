/**
 * Image services: cutting an image into tiles.
 *
 * The same functions, with the same signatures, are exported by the web
 * `@sudobility/components` (`src/lib/image-services.ts`), which cuts on an
 * off-screen canvas. React Native has no canvas and no image decoder in
 * JavaScript: the work needs a native module the app chooses (an image
 * editor such as `@react-native-community/image-editor`, or Skia), so an
 * app registers it once:
 *
 * ```ts
 * setImageServices({ cropImageTiles: async (bytes, { columns, rows }) => … });
 * ```
 *
 * Without one, `canCropImage()` is false and `cropImageTiles` rejects.
 */
import {
  getImageServices,
  type CropImageTilesOptions,
} from './image-services.shared';

export { setImageServices } from './image-services.shared';
export type {
  CropImageTilesOptions,
  ImageServices,
} from './image-services.shared';

/** Whether `cropImageTiles` can work here (the app registered one). */
export function canCropImage(): boolean {
  return getImageServices().cropImageTiles !== undefined;
}

/**
 * Cuts an image into `columns` x `rows` tiles, row by row, as URIs an
 * `Image` can show, through the registered implementation.
 */
export async function cropImageTiles(
  bytes: Uint8Array,
  options: CropImageTilesOptions
): Promise<string[]> {
  const custom = getImageServices().cropImageTiles;
  if (!custom) {
    throw new Error(
      'cropImageTiles: no implementation registered (setImageServices)'
    );
  }
  return custom(bytes, options);
}
