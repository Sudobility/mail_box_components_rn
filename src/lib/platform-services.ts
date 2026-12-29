import { Linking, Platform, Share } from 'react-native';

/**
 * Platform services: opening a link, copying text, sharing.
 *
 * The same functions, with the same signatures, as the web
 * `@sudobility/components` (`src/lib/platform-services.ts`), so code shared
 * through `@sudobility/ui/components` can do these things without a platform
 * file (plan `ui.md`). Each returns a promise that rejects when the platform
 * cannot do it, or the user dismisses it; the `can*` checks say up front
 * whether to offer the action at all.
 *
 * - `openUrl` hands the URL to the system (`Linking`); `download` and
 *   `sameWindow` are web distinctions and change nothing here.
 * - `copyText` needs the optional peer `@react-native-clipboard/clipboard`
 *   (React Native has no clipboard of its own); without it `canCopyText()` is
 *   false.
 * - `shareContent` is the system share sheet on iOS and Android
 *   (`canShare()` is false on Windows and macOS).
 */

export interface OpenUrlOptions {
  /** Web only: save the file instead of showing it. */
  download?: boolean;
  /** Web only: replace the current page instead of a new tab. */
  sameWindow?: boolean;
}

export interface ShareContent {
  /** The text to share. Include the URL in it too: Android shares only text. */
  message: string;
  url?: string;
}

type ClipboardModule = { setString: (text: string) => void };

let clipboard: ClipboardModule | null | undefined;
const loadClipboard = (): ClipboardModule | null => {
  if (clipboard === undefined) {
    try {
      const mod = require('@react-native-clipboard/clipboard');
      const candidate = (mod?.default ?? mod) as Partial<ClipboardModule>;
      clipboard =
        typeof candidate?.setString === 'function'
          ? (candidate as ClipboardModule)
          : null;
    } catch {
      clipboard = null;
    }
  }
  return clipboard;
};

/** Opens a URL with the system (browser, or the app that handles it). */
export async function openUrl(
  url: string,
  _options: OpenUrlOptions = {}
): Promise<void> {
  await Linking.openURL(url);
}

/** Whether `copyText` can work here (the clipboard module is installed). */
export function canCopyText(): boolean {
  return loadClipboard() !== null;
}

/** Copies text to the clipboard. */
export async function copyText(text: string): Promise<void> {
  const module = loadClipboard();
  if (!module)
    throw new Error(
      'copyText: @react-native-clipboard/clipboard is not installed'
    );
  module.setString(text);
}

/** Whether `shareContent` can work here (a system share sheet exists). */
export function canShare(): boolean {
  return Platform.OS === 'ios' || Platform.OS === 'android';
}

/** Opens the system share sheet. Rejects when dismissed or unavailable. */
export async function shareContent(content: ShareContent): Promise<void> {
  if (!canShare()) throw new Error('shareContent: no share sheet');
  const result = await Share.share(
    content.url
      ? { message: content.message, url: content.url }
      : { message: content.message }
  );
  if (result.action === Share.dismissedAction) {
    throw new Error('shareContent: dismissed');
  }
}
