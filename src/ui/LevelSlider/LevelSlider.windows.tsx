/** App labels and value callbacks over the shared Windows slider. */
import { Slider } from '../Slider';

export type LevelSliderProps = {
  label: string;
  value: number;
  min?: number;
  max?: number;
  step?: number;
  disabled?: boolean;
  onChange: (value: number) => void;
  onSlidingComplete?: (value: number) => void;
  className?: string;
  /** The control's id (its `nativeID`). */
  id?: string;
  /** The value in words, announced instead of the number. */
  'aria-valuetext'?: string;
};

function BaseSlider({
  label,
  value,
  min = 0,
  max = 1,
  step = 0,
  disabled = false,
  onChange,
  onSlidingComplete,
  className,
  // The shared desktop `Slider` is a native view with a fixed prop list:
  // it has no id or value text to set, so both are accepted and unused.
  id: _id,
  'aria-valuetext': _valueText,
  thumbStyle,
}: LevelSliderProps & { thumbStyle: 'default' | 'fader' }) {
  return (
    <Slider
      className={className}
      accessibilityLabel={label}
      value={value}
      min={min}
      max={max}
      step={step}
      disabled={disabled}
      onValueChange={onChange}
      {...(onSlidingComplete ? { onSlidingComplete } : {})}
      thumbStyle={thumbStyle}
    />
  );
}

export function LevelSlider(props: LevelSliderProps) {
  return <BaseSlider {...props} thumbStyle='default' />;
}

export function PositionSlider(props: LevelSliderProps) {
  return <BaseSlider {...props} thumbStyle='fader' />;
}
