/**
 * `onClick` across the components converted to web handler names (plan
 * `ui.md`, decisions 3, 4 and 13).
 *
 * One row per component: render it with the least it needs, press the
 * control, and check `onClick` got a web-style `click` event (or, for the
 * `on<X>Click` callbacks that pass data, the same arguments the deprecated
 * `on<X>Press` gets). `button.test.tsx` and `web-events.test.ts` cover the
 * event itself; this file only proves each component is wired to it.
 */
import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react-native';
import { Linking, Text } from 'react-native';
import { Avatar } from '../ui/Avatar';
import { Backdrop } from '../ui/Backdrop';
import { Breadcrumb } from '../ui/Breadcrumb';
import { CTASection } from '../ui/CTASection';
import { DataList } from '../ui/DataList';
import { FeatureCard } from '../ui/FeatureCard';
import { Link } from '../ui/Link';
import { Logo } from '../ui/Logo';
import { MasterListItem } from '../ui/MasterDetailLayout';
import { PromotionalBanner } from '../ui/PromotionalBanner';
import { QuickActions } from '../ui/QuickActions';
import { SideNav } from '../ui/SideNav';
import { TabSidebar } from '../ui/TabSidebar';
import { Table } from '../ui/Table';
import { Tag } from '../media/Tag';
import { GasTracker } from '../web3/GasTracker';

interface Row {
  name: string;
}
const rows: Row[] = [{ name: 'Ada' }];
const columns = [{ key: 'name', label: 'Name' }];

/** Renders the component and returns the element to press. */
type Case = [name: string, setup: (onClick: jest.Mock) => unknown];

const eventCases: Case[] = [
  [
    'Avatar',
    onClick => {
      render(<Avatar name='Ada Lovelace' onClick={onClick} />);
      return screen.getByRole('button');
    },
  ],
  [
    'Backdrop',
    onClick => {
      render(
        <Backdrop isOpen onClick={onClick}>
          <Text>content</Text>
        </Backdrop>
      );
      return screen.getByText('content');
    },
  ],
  [
    'Breadcrumb item',
    onClick => {
      render(
        <Breadcrumb items={[{ label: 'Home', onClick }, { label: 'Here' }]} />
      );
      return screen.getByText('Home');
    },
  ],
  [
    'CTASection button',
    onClick => {
      render(
        <CTASection
          title='T'
          description='D'
          primaryButton={{ label: 'Sign up', onClick }}
        />
      );
      return screen.getByText('Sign up');
    },
  ],
  [
    'FeatureCard',
    onClick => {
      render(
        <FeatureCard
          icon={null}
          title='Fast'
          description='D'
          onClick={onClick}
        />
      );
      return screen.getByText('Fast');
    },
  ],
  [
    'Logo',
    onClick => {
      render(<Logo logoText='Acme' onClick={onClick} />);
      return screen.getByText('Acme');
    },
  ],
  [
    'MasterListItem',
    onClick => {
      render(
        <MasterListItem isSelected={false} label='Inbox' onClick={onClick} />
      );
      return screen.getByText('Inbox');
    },
  ],
  [
    'PromotionalBanner (onButtonClick)',
    onClick => {
      render(
        <PromotionalBanner title='T' buttonText='Go' onButtonClick={onClick} />
      );
      return screen.getByText('Go');
    },
  ],
  [
    'QuickActions action',
    onClick => {
      render(<QuickActions actions={[{ id: 'a', label: 'Add', onClick }]} />);
      return screen.getByText('Add');
    },
  ],
  [
    'SideNav item',
    onClick => {
      render(<SideNav items={[{ id: 'a', label: 'Drafts', onClick }]} />);
      return screen.getByText('Drafts');
    },
  ],
  [
    'Tag (media)',
    onClick => {
      render(<Tag onClick={onClick}>JavaScript</Tag>);
      return screen.getByText('JavaScript');
    },
  ],
  [
    'GasTracker (web3)',
    onClick => {
      render(<GasTracker onClick={onClick} />);
      return screen.getByRole('button');
    },
  ],
];

describe('onClick gets a web-style click event', () => {
  it.each(eventCases)('%s', (_name, setup) => {
    const onClick = jest.fn();
    const element = setup(onClick);
    fireEvent.press(element as never);
    expect(onClick).toHaveBeenCalledTimes(1);
    const event = onClick.mock.calls[0][0];
    expect(event.type).toBe('click');
    expect(typeof event.preventDefault).toBe('function');
  });
});

describe('on<X>Click gets the same arguments as on<X>Press', () => {
  it('DataList onRowClick', () => {
    const onRowClick = jest.fn();
    render(
      <DataList
        columns={columns}
        data={rows}
        keyExtractor={row => row.name}
        onRowClick={onRowClick}
      />
    );
    fireEvent.press(screen.getByText('Ada'));
    expect(onRowClick).toHaveBeenCalledWith(rows[0], 0);
  });

  it('Table onRowClick', () => {
    const onRowClick = jest.fn();
    render(
      <Table
        columns={columns}
        data={rows}
        keyExtractor={row => row.name}
        onRowClick={onRowClick}
      />
    );
    fireEvent.press(screen.getByText('Ada'));
    expect(onRowClick).toHaveBeenCalledWith(rows[0], 0);
  });

  it('TabSidebar onTabClick', () => {
    const onTabClick = jest.fn();
    render(
      <TabSidebar
        tabs={[{ name: 'home', label: 'Home', renderIcon: () => null }]}
        activeName='home'
        onTabClick={onTabClick}
      />
    );
    fireEvent.press(screen.getByLabelText('Home'));
    expect(onTabClick).toHaveBeenCalledWith('home');
  });
});

describe('preventDefault in onClick', () => {
  it('keeps a Link from opening its href', () => {
    const canOpen = jest.spyOn(Linking, 'canOpenURL');
    canOpen.mockClear();
    render(
      <Link href='https://example.com' onClick={e => e.preventDefault()}>
        Site
      </Link>
    );
    fireEvent.press(screen.getByText('Site'));
    expect(canOpen).not.toHaveBeenCalled();
  });

  it('lets a Link open its href otherwise', () => {
    const canOpen = jest.spyOn(Linking, 'canOpenURL');
    canOpen.mockClear();
    const onClick = jest.fn();
    render(
      <Link href='https://example.com' onClick={onClick}>
        Site
      </Link>
    );
    fireEvent.press(screen.getByText('Site'));
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(canOpen).toHaveBeenCalledWith('https://example.com');
  });
});
