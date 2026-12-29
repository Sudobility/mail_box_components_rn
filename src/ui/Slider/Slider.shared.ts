// Shared by Slider.tsx and its macOS / Windows platform files, which cannot
// import values from './Slider' (Metro resolves that to themselves).

/**
 * The one change handler for web's `onChange` and the deprecated
 * `onValueChange`, both called with the value. Shared by the platform files.
 */
export function sliderChange(
  onChange: ((value: number) => void) | undefined,
  onValueChange: ((value: number) => void) | undefined
): ((value: number) => void) | undefined {
  if (!onChange && !onValueChange) return undefined;
  return (value: number) => {
    onChange?.(value);
    onValueChange?.(value);
  };
}
