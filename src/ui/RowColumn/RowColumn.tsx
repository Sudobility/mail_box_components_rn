import * as React from 'react';
import { Stack, type StackProps } from '../Stack';

/**
 * Row and Column: a `Stack` whose direction is in its name.
 *
 * The layout primitives of `@sudobility/ui` (plan `ui.md`, phase 1b), with
 * the same props as the web `Row` / `Column` in `@sudobility/components`.
 * Shared code always states its direction, since CSS defaults to `row` and
 * React Native to `column`.
 */
export type RowProps = Omit<StackProps, 'direction'>;
export type ColumnProps = Omit<StackProps, 'direction'>;

export const Row: React.FC<RowProps> = props => (
  <Stack {...props} direction='horizontal' />
);
Row.displayName = 'Row';

export const Column: React.FC<ColumnProps> = props => (
  <Stack {...props} direction='vertical' />
);
Column.displayName = 'Column';
