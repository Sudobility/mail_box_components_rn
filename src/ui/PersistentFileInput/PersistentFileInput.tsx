import * as React from 'react';
import { canPickFile, pickFile } from '../../lib/file-services';
import type { PickedFile } from '../../lib/file-services.shared';

/**
 * PersistentFileInput: a file chooser around the control that opens it.
 *
 * `children` is a function: it gets `open`, which shows the chooser, and
 * returns the control (a toolbar button). The files chosen go to `onFiles`
 * as `PickedFile`s. One interface on both platforms (the web twin in
 * `@sudobility/components` takes the same props):
 *
 * - **Web:** a hidden `<input type="file">` that stays in the page and
 *   carries the test id, so a browser test can hand it files.
 * - **React Native (this file):** there is no such element and nothing is
 *   rendered but the children. `open` calls `pickFile` with the same
 *   `accept` / `multiple` (the picker the app registered with
 *   `setFileServices`) and hands a non-empty result to `onFiles`. Where no
 *   picker is registered (`canPickFile()` is false), or while `disabled`,
 *   `open` is `undefined`, so the control can hide or disable itself.
 *   `testID` is the web input's and ignored.
 */
export interface PersistentFileInputProps {
  /**
   * What to offer, as the `accept` attribute of `<input type="file">`:
   * comma-separated extensions, MIME types and wildcards.
   */
  accept?: string;
  /** Let the user choose several. Default false. */
  multiple?: boolean;
  /** The files chosen (never an empty list). */
  onFiles: (files: PickedFile[]) => void;
  disabled?: boolean;
  /** The web input's test id; ignored. */
  testID?: string;
  /**
   * The control. `open` shows the chooser; it is `undefined` where there is
   * none (no picker registered).
   */
  children: (open: (() => void) | undefined) => React.ReactNode;
}

export const PersistentFileInput: React.FC<PersistentFileInputProps> = ({
  accept,
  multiple = false,
  onFiles,
  disabled = false,
  children,
}) => {
  const latest = React.useRef(onFiles);
  React.useEffect(() => {
    latest.current = onFiles;
  });
  const open = React.useCallback(() => {
    pickFile({ accept, multiple }).then(
      files => {
        if (files.length > 0) latest.current(files);
      },
      () => undefined
    );
  }, [accept, multiple]);
  return <>{children(!disabled && canPickFile() ? open : undefined)}</>;
};

PersistentFileInput.displayName = 'PersistentFileInput';
