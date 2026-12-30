import * as React from 'react';
import { Select } from '../Select';
import type { DataAttributes } from '../../lib/element-props';

/**
 * NativeSelect: the platform's own select over a list of options.
 *
 * The twin of the web `@sudobility/components` `NativeSelect` (the
 * browser's `<select>`), with the same props. Here it is the package's
 * `Select` (the system menu on a desktop that provides one, a menu beside
 * the control on a tablet, a sheet on a phone) over the options in order;
 * a group's options are listed without its heading, which `Select` does
 * not draw.
 */

/** One choice of a `NativeSelect`. */
export interface NativeSelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

/** A heading with its options. Drawn here without the heading. */
export interface NativeSelectGroup {
  /** Stable key; the label when left out. */
  key?: string;
  label: string;
  options: readonly NativeSelectOption[];
}

export interface NativeSelectProps {
  /** The control's accessible name. */
  'aria-label'?: string;
  /** The chosen value; `null` is "nothing chosen". */
  value: string | null;
  onChange: (value: string) => void;
  options: readonly (NativeSelectOption | NativeSelectGroup)[];
  /** Shown while `value` matches no option. */
  placeholder?: string;
  disabled?: boolean;
  /** Extra classes on the control. */
  className?: string;
  id?: string;
  testID?: string;
  /** The web's `data-*` attributes; ignored. */
  data?: DataAttributes;
}

export const NativeSelect: React.FC<NativeSelectProps> = ({
  'aria-label': ariaLabel,
  value,
  onChange,
  options,
  placeholder,
  disabled = false,
  className,
  id,
  testID,
}) => {
  const flat = React.useMemo(
    () =>
      options.flatMap((entry): NativeSelectOption[] =>
        'options' in entry ? [...entry.options] : [entry]
      ),
    [options]
  );
  return (
    <Select
      value={value ?? ''}
      options={flat}
      onValueChange={onChange}
      {...(ariaLabel !== undefined ? { 'aria-label': ariaLabel } : {})}
      {...(placeholder !== undefined ? { placeholder } : {})}
      {...(disabled ? { disabled } : {})}
      {...(className ? { className } : {})}
      {...(id !== undefined ? { id } : {})}
      {...(testID ? { testID } : {})}
    />
  );
};

NativeSelect.displayName = 'NativeSelect';
