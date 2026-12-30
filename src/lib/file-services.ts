/**
 * File services: saving a file, picking files, showing bytes.
 *
 * The same functions, with the same signatures, as the web
 * `@sudobility/components` (`src/lib/file-services.ts`), so code shared
 * through `@sudobility/ui/components` can export and import files without a
 * platform file.
 *
 * React Native has no file chooser and no way to write a file without a
 * native module, and which module is the app's choice. So an app registers
 * its own with `setFileServices({ saveFile, pickFile })` (a document picker,
 * a file-system module); `saveFile`/`pickFile` then go to those. Without
 * them:
 *
 * - `saveFile({ name, mime, data })` with **text** opens the system share
 *   sheet (`Share.share`, with `name` as the title) on iOS and Android, from
 *   which the user can save or send it; it rejects when the sheet is
 *   dismissed. With **bytes**, or on macOS and Windows (no share sheet), it
 *   rejects with an Error that says an implementation must be registered.
 *   `canSaveFile()` is true only with a registered implementation;
 *   `canSaveFile('text')` is also true where the share sheet exists.
 * - `pickFile()` resolves `[]`, and `canPickFile()` is false.
 * - `bytesToUri(bytes, mime)` gives a base64 `data:` URI (for an `Image`
 *   source); `release()` does nothing. The whole payload is in the string,
 *   so keep it to images and other small data.
 */
import { Platform, Share } from 'react-native';
import {
  encodeBase64,
  getFileServices,
  type PickFileOptions,
  type PickedFile,
  type SaveFileOptions,
} from './file-services.shared';

export { acceptsFile, setFileServices } from './file-services.shared';
export type {
  FileServices,
  PickFileOptions,
  PickedFile,
  SaveFileOptions,
} from './file-services.shared';

const hasShareSheet = (): boolean =>
  Platform.OS === 'ios' || Platform.OS === 'android';

/**
 * Whether `saveFile` can work here. `kind: 'text'` asks only about text data
 * (shared through the share sheet without a registered implementation); the
 * default asks about any data.
 */
export function canSaveFile(kind?: 'text' | 'binary'): boolean {
  if (getFileServices().saveFile) return true;
  return kind === 'text' && hasShareSheet();
}

/** Saves data as a file (see the file header). Rejects when it cannot. */
export async function saveFile(options: SaveFileOptions): Promise<void> {
  const custom = getFileServices().saveFile;
  if (custom) return custom(options);
  if (typeof options.data !== 'string') {
    throw new Error(
      'saveFile: saving binary data needs an implementation registered with setFileServices({ saveFile })'
    );
  }
  if (!hasShareSheet()) {
    throw new Error(
      `saveFile: no share sheet on ${Platform.OS}; register an implementation with setFileServices({ saveFile })`
    );
  }
  const result = await Share.share({
    message: options.data,
    title: options.name,
  });
  if (result.action === Share.dismissedAction) {
    throw new Error('saveFile: dismissed');
  }
}

/** Whether `pickFile` can work here (an implementation is registered). */
export function canPickFile(): boolean {
  return getFileServices().pickFile !== undefined;
}

/**
 * Lets the user choose files, through the registered implementation.
 * Resolves `[]` when cancelled, and when none is registered.
 */
export async function pickFile(
  options: PickFileOptions = {}
): Promise<PickedFile[]> {
  const custom = getFileServices().pickFile;
  if (custom) return custom(options);
  return [];
}

/**
 * A URI that shows bytes (an image source). React Native: a base64 data
 * URI, nothing to release. Web: an object URL, held until `release()`.
 */
export function bytesToUri(
  bytes: Uint8Array,
  mime: string
): { uri: string; release(): void } {
  return {
    uri: `data:${mime};base64,${encodeBase64(bytes)}`,
    release: () => {},
  };
}
