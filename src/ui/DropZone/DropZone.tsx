/**
 * DropZone: an area files can be dropped on.
 *
 * The same component, with the same props, as the web
 * `@sudobility/components` (`src/ui/drop-zone.tsx`).
 *
 * - Web: a `<div>` taking drag-and-drop of files from the desktop.
 * - React Native (this file): renders the children in a `View`.
 *   - **iOS, Android, Windows**: nothing else. There is no file drop to
 *     offer, and `onFiles` is never called.
 *   - **macOS (react-native-macos)**: the view also takes file drops from
 *     Finder (`draggedTypes: ['fileUrl']` with `onDragEnter`/`onDragLeave`/
 *     `onDrop`, which that platform adds to `View`). While a drag is over
 *     it, `activeClassName` is added; on drop the files that pass `accept`
 *     go to `onFiles` with `uri` a `file://` URL, and `bytes()`/`text()`
 *     read it with `fetch`. Not verified on a device: written against
 *     react-native-macos 0.83.0 (`dataTransferForPasteboard`), tested here
 *     with synthetic events. A sandboxed app can read a dropped file only
 *     while the drop's access lasts.
 *
 * Offer `pickFile` next to it: a drop is never the only way in.
 */
import { useMemo, useState, type ReactNode } from 'react';
import { Platform, View } from 'react-native';
import { cn } from '../../lib/utils';
import { acceptsFile, type PickedFile } from '../../lib/file-services';

export interface DropZoneProps {
  children?: ReactNode;
  /** Called with the dropped files that pass `accept`. */
  onFiles: (files: PickedFile[]) => void;
  /** As `<input type="file" accept>`: `.pdf`, `image/*`, `text/plain`. */
  accept?: string;
  disabled?: boolean;
  className?: string;
  /** Added while files are dragged over the zone. */
  activeClassName?: string;
  testID?: string;
}

/** A dropped file as react-native-macos reports it. */
type DroppedFile = {
  name?: string;
  type?: string | null;
  uri?: string;
  size?: number;
};
type DropEvent = {
  nativeEvent?: { dataTransfer?: { files?: ReadonlyArray<DroppedFile> } };
};

const toUri = (path: string): string =>
  /^[a-z][a-z0-9+.-]*:/i.test(path) ? path : `file://${encodeURI(path)}`;

const toPickedFile = (file: DroppedFile): PickedFile => {
  const uri = toUri(file.uri ?? '');
  return {
    name: file.name ?? '',
    mime: file.type ?? '',
    size: file.size ?? 0,
    uri,
    bytes: async () => new Uint8Array(await (await fetch(uri)).arrayBuffer()),
    text: async () => (await fetch(uri)).text(),
  };
};

export function DropZone({
  children,
  onFiles,
  accept,
  disabled = false,
  className,
  activeClassName,
  testID,
}: DropZoneProps): ReactNode {
  const [active, setActive] = useState(false);
  const droppable = Platform.OS === 'macos' && !disabled;

  // Props react-native-macos adds to View; React Native's types lack them.
  const dropProps = useMemo(() => {
    if (!droppable) return {};
    return {
      draggedTypes: ['fileUrl'],
      onDragEnter: () => setActive(true),
      onDragLeave: () => setActive(false),
      onDrop: (event: DropEvent) => {
        setActive(false);
        const files = (event?.nativeEvent?.dataTransfer?.files ?? [])
          .map(toPickedFile)
          .filter(file => acceptsFile(accept, file));
        if (files.length > 0) onFiles(files);
      },
    };
  }, [droppable, accept, onFiles]);

  return (
    <View
      className={cn(className, active && droppable && activeClassName)}
      testID={testID}
      {...dropProps}
    >
      {children}
    </View>
  );
}
DropZone.displayName = 'DropZone';
