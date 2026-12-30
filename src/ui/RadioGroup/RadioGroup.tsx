import * as React from 'react';
import { Pressable, Text, View } from 'react-native';
import { cn } from '../../lib/utils';
import { pressProps } from '../../lib/a11y';

/**
 * RadioGroup / Radio: a one-of-many choice, with the props of the web
 * `RadioGroup` and `Radio` in `@sudobility/components`.
 *
 * Two forms, as on the web:
 * - `options`: a list of radio rows (a drawn circle, the label and an
 *   optional description).
 * - `Radio` children (the compound form): each `Radio` is a pressable that
 *   draws whatever it is given (a tile with an image, a card); `className`
 *   on the group lays them out.
 *
 * The group announces the `radiogroup` role named by `label`; each option
 * the `radio` role with the checked state. The web's version is native
 * radio inputs in a `<fieldset>` (arrow keys move through them); a touch
 * screen has no such movement, and a screen reader moves through the
 * options as through any other elements. `name` (the web's form field name)
 * is accepted and ignored.
 */
export interface RadioOption {
  /** Option value */
  value: string;
  /** Option label */
  label: string;
  /** Option description */
  description?: string;
  /** Disabled state for this option */
  disabled?: boolean;
}

export interface RadioGroupProps {
  /** The web's form field name; accepted and ignored. */
  name?: string;
  /** Currently selected value */
  value: string;
  /** Callback when selection changes */
  onChange: (value: string) => void;
  /** Options drawn as radio rows. Leave out and pass `Radio` children. */
  options?: RadioOption[];
  /** `Radio` elements: the compound form. */
  children?: React.ReactNode;
  /** Group label: the group's accessible name, shown above it. */
  label?: string;
  /** Keeps `label` for assistive technology only. */
  hideLabel?: boolean;
  /** Layout orientation (of the `options` form) */
  orientation?: 'vertical' | 'horizontal';
  /** Disabled state for entire group */
  disabled?: boolean;
  /** Error state */
  error?: boolean;
  /** Error message */
  errorMessage?: string;
  /** Required field */
  required?: boolean;
  /** Size variant (of the `options` form) */
  size?: 'sm' | 'md' | 'lg';
  /** Custom option renderer (of the `options` form) */
  renderOption?: (option: RadioOption) => React.ReactNode;
  /** Additional className */
  className?: string;
}

interface RadioGroupContextValue {
  value: string;
  onChange: (value: string) => void;
  disabled: boolean;
}

const RadioGroupContext = React.createContext<RadioGroupContextValue | null>(
  null
);

export interface RadioProps {
  /** The value the group takes when this radio is chosen. */
  value: string;
  /** What the radio shows: any content (an image, a caption). */
  children?: React.ReactNode;
  /** The accessible name, when the children do not say it. */
  label?: string;
  disabled?: boolean;
  /** Classes of the radio's box. */
  className?: string;
  testID?: string;
}

/** One option of a compound `RadioGroup`. */
export const Radio: React.FC<RadioProps> = ({
  value,
  children,
  label,
  disabled = false,
  className,
  testID,
}) => {
  const group = React.useContext(RadioGroupContext);
  if (!group) {
    throw new Error('Radio must be rendered inside a RadioGroup');
  }
  const isDisabled = group.disabled || disabled;
  const checked = group.value === value;
  return (
    <Pressable
      {...pressProps(() => group.onChange(value), isDisabled)}
      disabled={isDisabled}
      testID={testID}
      accessibilityRole='radio'
      accessibilityLabel={label}
      accessibilityState={{ checked, disabled: isDisabled }}
      className={cn(isDisabled && 'opacity-50', className)}
    >
      {children}
    </Pressable>
  );
};
Radio.displayName = 'Radio';

const SIZES = {
  sm: { radio: 'h-4 w-4', dot: 'h-2 w-2', label: 'text-sm', desc: 'text-xs' },
  md: {
    radio: 'h-5 w-5',
    dot: 'h-2.5 w-2.5',
    label: 'text-base',
    desc: 'text-sm',
  },
  lg: { radio: 'h-6 w-6', dot: 'h-3 w-3', label: 'text-lg', desc: 'text-base' },
} as const;

export const RadioGroup: React.FC<RadioGroupProps> = ({
  value,
  onChange,
  options,
  children,
  label,
  hideLabel = false,
  orientation = 'vertical',
  disabled = false,
  error = false,
  errorMessage,
  required = false,
  size = 'md',
  renderOption,
  className,
}) => {
  const context = React.useMemo<RadioGroupContextValue>(
    () => ({
      value,
      onChange: next => {
        if (!disabled) onChange(next);
      },
      disabled,
    }),
    [value, onChange, disabled]
  );
  const heading =
    label && !hideLabel ? (
      <Text className='mb-2 text-sm font-medium text-foreground'>
        {label}
        {required ? <Text className='text-destructive'> *</Text> : null}
      </Text>
    ) : null;
  const message = errorMessage ? (
    <Text className='mt-1 text-sm text-destructive'>{errorMessage}</Text>
  ) : null;

  if (options === undefined) {
    return (
      <RadioGroupContext.Provider value={context}>
        {heading}
        <View
          accessibilityRole='radiogroup'
          accessibilityLabel={label}
          className={className}
        >
          {children}
        </View>
        {message}
      </RadioGroupContext.Provider>
    );
  }

  const config = SIZES[size];
  return (
    <RadioGroupContext.Provider value={context}>
      <View className={cn('w-full', className)}>
        {heading}
        <View
          accessibilityRole='radiogroup'
          accessibilityLabel={label}
          className={
            orientation === 'horizontal'
              ? 'flex-row flex-wrap gap-4'
              : 'flex-col gap-2'
          }
        >
          {options.map(option => {
            const checked = option.value === value;
            return (
              <Radio
                key={option.value}
                value={option.value}
                label={option.label}
                disabled={option.disabled}
                className='flex-row items-start gap-2'
              >
                <View
                  className={cn(
                    'mt-0.5 items-center justify-center rounded-full border bg-background',
                    config.radio,
                    error
                      ? 'border-destructive'
                      : checked
                        ? 'border-primary'
                        : 'border-input'
                  )}
                >
                  {checked ? (
                    <View
                      className={cn('rounded-full bg-primary', config.dot)}
                    />
                  ) : null}
                </View>
                <View className='min-w-0 flex-1'>
                  {renderOption ? (
                    renderOption(option)
                  ) : (
                    <>
                      <Text
                        className={cn(
                          'font-medium text-foreground',
                          config.label
                        )}
                      >
                        {option.label}
                      </Text>
                      {option.description ? (
                        <Text
                          className={cn(
                            'mt-0.5 text-muted-foreground',
                            config.desc
                          )}
                        >
                          {option.description}
                        </Text>
                      ) : null}
                    </>
                  )}
                </View>
              </Radio>
            );
          })}
        </View>
        {message}
      </View>
    </RadioGroupContext.Provider>
  );
};
RadioGroup.displayName = 'RadioGroup';
