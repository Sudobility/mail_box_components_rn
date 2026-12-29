/**
 * The Heroicons ported from the web (`src/icons`): drawn like web (outline vs
 * solid), coloured by a class, hidden from assistive technology unless
 * labelled, and the same names as the web barrel so the two cannot drift.
 */
import * as React from 'react';
import { existsSync, readFileSync } from 'fs';
import { join } from 'path';
import { render, screen } from '@testing-library/react-native';

import * as Icons from '../icons';
import { HEROICON_NAMES } from '../icons/heroicon-names.generated';
import {
  CheckCircleIconSolid,
  PlusIcon,
  StarIconSolid,
  TrashIcon,
} from '../icons';

const WEB_BARREL = join(
  __dirname,
  '../../../mail_box_components/src/core/icons/index.ts'
);

const webIconNames = (): string[] => {
  const src = readFileSync(WEB_BARREL, 'utf8');
  const names: string[] = [];
  for (const m of src.matchAll(
    /export\s*\{([^}]*)\}\s*from\s*'@heroicons\/react\/[^']+'/g
  )) {
    for (const raw of m[1].split(',')) {
      const item = raw.replace(/\/\/.*$/gm, '').trim();
      if (item) names.push(item.split(/\s+as\s+/).pop()!);
    }
  }
  return names;
};

describe('icon names', () => {
  // The web repo is a sibling checkout locally; CI clones this repo alone.
  (existsSync(WEB_BARREL) ? it : it.skip)(
    'match the web core/icons exports',
    () => {
      expect([...HEROICON_NAMES].sort()).toEqual(webIconNames().sort());
    }
  );

  // jest.mocks.cjs mocks the package root, so read its barrel instead.
  it('are exported from the package root', () => {
    const root = readFileSync(join(__dirname, '../index.ts'), 'utf8');
    expect(root).toMatch(/^export \* from '\.\/icons';$/m);
    for (const name of HEROICON_NAMES) {
      expect([name, typeof (Icons as Record<string, unknown>)[name]]).toEqual([
        name,
        'function',
      ]);
    }
  });
});

describe('drawing', () => {
  it('outline: no fill, currentColor stroke at 1.5, round paths', () => {
    render(<PlusIcon testID='i' />);
    const svg = screen.getByTestId('i', { includeHiddenElements: true });
    expect(svg.props).toMatchObject({
      fill: 'none',
      stroke: 'currentColor',
      strokeWidth: 1.5,
      width: 24,
      height: 24,
      viewBox: '0 0 24 24',
    });
    const path = svg.children[0] as unknown as {
      props: Record<string, unknown>;
    };
    expect(path.props).toMatchObject({
      d: 'M12 4.5v15m7.5-7.5h-15',
      strokeLinecap: 'round',
      strokeLinejoin: 'round',
    });
  });

  it('outline takes strokeWidth', () => {
    render(<TrashIcon testID='i' strokeWidth={2} />);
    expect(
      screen.getByTestId('i', { includeHiddenElements: true }).props.strokeWidth
    ).toBe(2);
  });

  it('solid: currentColor fill, no stroke, evenodd rules kept', () => {
    render(<StarIconSolid testID='i' />);
    const svg = screen.getByTestId('i', { includeHiddenElements: true });
    expect(svg.props.fill).toBe('currentColor');
    expect(svg.props.stroke).toBeUndefined();
    expect(svg.props.strokeWidth).toBeUndefined();
    const path = svg.children[0] as unknown as {
      props: Record<string, unknown>;
    };
    expect(path.props).toMatchObject({
      fillRule: 'evenodd',
      clipRule: 'evenodd',
    });
  });
});

describe('colour and size classes', () => {
  it('hands the colour class to the Svg', () => {
    render(<CheckCircleIconSolid testID='i' className='text-primary' />);
    expect(
      screen.getByTestId('i', { includeHiddenElements: true }).props.className
    ).toBe('text-primary');
  });

  it('leaves the size to h-*/w-* classes', () => {
    render(<PlusIcon testID='i' className='h-5 w-5 text-muted-foreground' />);
    const props = screen.getByTestId('i', {
      includeHiddenElements: true,
    }).props;
    expect('width' in props).toBe(false);
    expect('height' in props).toBe(false);
  });

  it('size, width and height props', () => {
    render(
      <>
        <PlusIcon testID='a' size={16} />
        <PlusIcon testID='b' width={10} height={12} className='w-5' />
      </>
    );
    const a = screen.getByTestId('a', { includeHiddenElements: true }).props;
    const b = screen.getByTestId('b', { includeHiddenElements: true }).props;
    expect([a.width, a.height]).toEqual([16, 16]);
    expect([b.width, b.height]).toEqual([10, 12]);
  });
});

describe('accessibility', () => {
  it('is hidden by default', () => {
    render(<PlusIcon testID='i' />);
    expect(screen.queryByTestId('i')).toBeNull();
    const svg = screen.getByTestId('i', { includeHiddenElements: true });
    expect(svg.props.accessibilityElementsHidden).toBe(true);
    expect(svg.props.importantForAccessibility).toBe('no-hide-descendants');
  });

  it('aria-label makes it an accessible image', () => {
    render(<TrashIcon aria-label='Delete' />);
    expect(screen.getByLabelText('Delete').props.accessibilityRole).toBe(
      'image'
    );
  });

  it('title is the label when aria-label is absent', () => {
    render(<PlusIcon title='Add' />);
    expect(screen.getByLabelText('Add')).toBeTruthy();
  });

  it('aria-hidden wins over a label', () => {
    render(<PlusIcon title='Add' aria-hidden />);
    expect(screen.queryByLabelText('Add')).toBeNull();
  });
});
