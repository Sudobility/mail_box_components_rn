/**
 * File services: the types, the app-provided seam and the pure helpers. The
 * same file in `@sudobility/components` and `@sudobility/components-rn` (keep
 * the two copies identical); what each platform does by default is in
 * `file-services.ts`.
 */

export interface SaveFileOptions {
  /** The suggested file name, with its extension. */
  name: string;
  /** The MIME type (`'text/plain'`, `'application/pdf'`). */
  mime: string;
  /** The contents: text, or bytes. */
  data: string | Uint8Array;
}

export interface PickFileOptions {
  /**
   * What to offer, as the `accept` attribute of `<input type="file">`:
   * comma-separated extensions (`.pdf`), MIME types (`image/png`) and
   * wildcards (`image/*`).
   */
  accept?: string;
  /** Let the user choose several. Default false. */
  multiple?: boolean;
}

/** A file the user chose or dropped. */
export interface PickedFile {
  name: string;
  /** The MIME type, or `''` when the platform does not know it. */
  mime: string;
  /** Size in bytes. */
  size: number;
  /** Where the file is, when the platform has a location for it. */
  uri?: string;
  /** The contents as bytes. */
  bytes(): Promise<Uint8Array>;
  /** The contents as UTF-8 text. */
  text(): Promise<string>;
}

/**
 * What an app registers with `setFileServices` to do the work itself: on
 * React Native, where saving and picking need a native module the app
 * chooses; on web, to replace the browser default.
 */
export interface FileServices {
  saveFile?: (options: SaveFileOptions) => Promise<void>;
  /** Resolves `[]` when the user cancels. */
  pickFile?: (options: PickFileOptions) => Promise<PickedFile[]>;
}

let registered: FileServices = {};

/**
 * Registers the app's implementations. Each key given replaces the one
 * registered before; a key given as `undefined` goes back to the platform
 * default; a key left out is kept.
 */
export function setFileServices(services: FileServices): void {
  registered = { ...registered, ...services };
}

/** The implementations registered with `setFileServices`. */
export function getFileServices(): FileServices {
  return registered;
}

const BASE64 =
  'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

/** Standard base64 (RFC 4648, with padding) of bytes. */
export function encodeBase64(bytes: Uint8Array): string {
  let out = '';
  const length = bytes.length;
  for (let i = 0; i < length; i += 3) {
    const a = bytes[i];
    const b = i + 1 < length ? bytes[i + 1] : 0;
    const c = i + 2 < length ? bytes[i + 2] : 0;
    out += BASE64[a >> 2];
    out += BASE64[((a & 3) << 4) | (b >> 4)];
    out += i + 1 < length ? BASE64[((b & 15) << 2) | (c >> 6)] : '=';
    out += i + 2 < length ? BASE64[c & 63] : '=';
  }
  return out;
}

/**
 * Whether a file passes an `accept` list (see `PickFileOptions.accept`). An
 * empty or missing list accepts everything.
 */
export function acceptsFile(
  accept: string | undefined,
  file: { name: string; mime: string }
): boolean {
  const rules = (accept ?? '')
    .split(',')
    .map(rule => rule.trim().toLowerCase())
    .filter(Boolean);
  if (rules.length === 0) return true;
  const name = file.name.toLowerCase();
  const mime = file.mime.toLowerCase();
  return rules.some(rule => {
    if (rule.startsWith('.')) return name.endsWith(rule);
    if (rule === '*/*' || rule === '*') return true;
    if (rule.endsWith('/*')) return mime.startsWith(rule.slice(0, -1));
    return mime === rule;
  });
}
