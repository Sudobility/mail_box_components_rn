/**
 * PasteArea: hears what is pasted into the fields inside it.
 *
 * The same component, with the same props, as the web
 * `@sudobility/components` (`src/ui/paste-area.tsx`).
 *
 * - Web: a `<div>` that takes the `paste` clipboard event of the focused
 *   field inside it and calls `onPaste` with the text and HTML.
 * - React Native (this file): renders the children in a `View` and **never
 *   calls `onPaste`**: React Native has no paste event. A `TextInput` sees
 *   pasted text only as a change of its value. `preventDefault` and
 *   `disabled` are accepted and change nothing.
 */
import type { ReactNode } from 'react';
import { View } from 'react-native';

export interface PasteAreaProps {
  children?: ReactNode;
  /** Called with what was pasted (web only). */
  onPaste: (content: { text: string; html?: string }) => void;
  /** Web only: stop the browser inserting the pasted content. */
  preventDefault?: boolean;
  disabled?: boolean;
  className?: string;
}

export function PasteArea({ children, className }: PasteAreaProps): ReactNode {
  return <View className={className}>{children}</View>;
}
PasteArea.displayName = 'PasteArea';
