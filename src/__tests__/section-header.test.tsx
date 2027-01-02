import * as React from 'react';
import { render, screen } from '@testing-library/react-native';
import { SectionHeader } from '../ui/SectionHeader';

/** The row keeps one height with or without the add button or spinner, as on the web. */
describe('SectionHeader', () => {
  it('gives the row a fixed height and keeps the title to one line', () => {
    render(<SectionHeader title='Emails' />);
    const title = screen.getByText('Emails');
    expect(title.props.numberOfLines).toBe(1);
    expect(title.props.className).toContain('flex-1');
    expect(title.props.className).toContain('min-w-0');
  });

  it('uses the same row classes with and without the add button and spinner', () => {
    const plain = render(<SectionHeader title='Plain' />);
    const plainRow = JSON.stringify(plain.toJSON()).match(/h-7[^"]*/)?.[0];
    plain.unmount();
    const full = render(
      <SectionHeader
        title='Full'
        onAdd={() => {}}
        loading
        addButtonLabel='Add account'
      />
    );
    const fullRow = JSON.stringify(full.toJSON()).match(/h-7[^"]*/)?.[0];
    expect(plainRow).toBeDefined();
    expect(fullRow).toBe(plainRow);
    expect(screen.getByLabelText('Add account')).toBeTruthy();
  });
});
