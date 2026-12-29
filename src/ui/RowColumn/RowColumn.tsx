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
export type RowProps = Omit<StackProps, 'direction' | 'children'> & {
  /** Optional, and may be `null`/`false` (a conditional child). */
  children?: React.ReactNode;
};
export type ColumnProps = RowProps;

export const Row: React.FC<RowProps> = ({ children, ...props }) => (
  <Stack {...props} direction='horizontal'>
    {children}
  </Stack>
);
Row.displayName = 'Row';

export const Column: React.FC<ColumnProps> = ({ children, ...props }) => (
  <Stack {...props} direction='vertical'>
    {children}
  </Stack>
);
Column.displayName = 'Column';
