import * as React from 'react';
import { Text, type DimensionValue } from 'react-native';
import { resolveIconColor } from './icon-color';

/**
 * Content props the web components type more widely than React Native can
 * render as is (plan `ui.md`, phase 1d: one prop type on both).
 *
 * - An icon on web is a component (`icon={HomeIcon}`, from
 *   `@heroicons/react`); on React Native it was an element (`icon={<HomeIcon />}`).
 *   `IconLike` takes both; `renderIcon` draws either.
 * - A label on web is any node; a React Native label must sit in `<Text>`.
 *   `renderText` wraps strings and numbers, and passes elements through.
 */
export type IconLike =
  React.ReactNode | React.ComponentType<{ className?: string }>;

const isComponent = (
  icon: IconLike
): icon is React.ComponentType<{ className?: string }> =>
  typeof icon === 'function' ||
  (typeof icon === 'object' &&
    icon !== null &&
    !React.isValidElement(icon) &&
    '$$typeof' in icon);

/**
 * Renders an icon given as an element or as a component. A prebuilt icon
 * component does not take its colour or size from a class on React Native
 * (`lib/icon-color.ts`), so a component gets `color` and `size` as props, and
 * an element without a colour of its own gets `color` (`resolveIconColor`).
 */
export function renderIcon(
  icon: IconLike,
  options: { className?: string; color?: string; size?: number } = {}
): React.ReactNode {
  if (isComponent(icon)) {
    const props: Record<string, unknown> = { className: options.className };
    if (options.color !== undefined) props.color = options.color;
    if (options.size !== undefined) props.size = options.size;
    return React.createElement(
      icon as React.ComponentType<Record<string, unknown>>,
      props
    );
  }
  return resolveIconColor(icon as React.ReactNode, options.color);
}

/** Wraps a string or number in `<Text className>`; other nodes pass through. */
export function renderText(
  node: React.ReactNode,
  className?: string,
  numberOfLines?: number
): React.ReactNode {
  if (typeof node === 'string' || typeof node === 'number') {
    return (
      <Text className={className} numberOfLines={numberOfLines}>
        {node}
      </Text>
    );
  }
  return node;
}

/** The text of a label, for an accessibility label; undefined for elements. */
export const textOf = (node: React.ReactNode): string | undefined =>
  typeof node === 'string' || typeof node === 'number'
    ? String(node)
    : undefined;

/**
 * A web CSS length as React Native takes it: numbers and `px` as points,
 * `%` and `auto` as they are, `rem` / `em` at 16 points. Anything else
 * (`calc()`, `vw`, ...) has no React Native meaning and gives undefined.
 */
export function toDimension(
  value: string | number | undefined
): DimensionValue | undefined {
  if (value === undefined || typeof value === 'number') return value;
  const text = value.trim();
  if (text === 'auto' || /^-?\d+(\.\d+)?%$/.test(text)) {
    return text as DimensionValue;
  }
  const match = /^(-?\d+(?:\.\d+)?)(px|rem|em)?$/.exec(text);
  if (!match) return undefined;
  const amount = Number.parseFloat(match[1]);
  return match[2] === 'rem' || match[2] === 'em' ? amount * 16 : amount;
}
