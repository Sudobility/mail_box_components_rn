/**
 * Image services: the types and the app-provided seam. The same file in
 * `@sudobility/components` and `@sudobility/components-rn` (keep the two
 * copies identical); what each platform does by default is in
 * `image-services.ts`.
 */

export interface CropImageTilesOptions {
  /** Tiles across. */
  columns: number;
  /** Tiles down. */
  rows: number;
  /** The MIME type of the source bytes. Default `'image/png'`. */
  mime?: string;
}

/**
 * What an app registers with `setImageServices` to do the work itself: on
 * React Native, where cutting an image needs a native module the app
 * chooses (an image editor, Skia); on web, to replace the browser default.
 */
export interface ImageServices {
  /** Resolves the tiles as `data:` (or file) URIs, row by row. */
  cropImageTiles?: (
    bytes: Uint8Array,
    options: CropImageTilesOptions
  ) => Promise<string[]>;
}

let registered: ImageServices = {};

/**
 * Registers the app's implementations. Each key given replaces the one
 * registered before; a key given as `undefined` goes back to the platform
 * default; a key left out is kept.
 */
export function setImageServices(services: ImageServices): void {
  registered = { ...registered, ...services };
}

/** What the app registered (for `image-services.ts`). */
export function getImageServices(): ImageServices {
  return registered;
}
