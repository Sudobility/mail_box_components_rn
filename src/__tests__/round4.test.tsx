/**
 * The fourth round: the rough edges the product libraries reported, and
 * `GraphSurface`'s pinch zoom, minimap, handle and view reports.
 */
import React from 'react';
import { Alert, ScrollView, Switch as NativeSwitch, Text } from 'react-native';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { ActionMenu, setMenuPresenter } from '../ui/ActionMenu';
import type { ActionMenuCloseReason } from '../ui/ActionMenu';
import { Switch } from '../ui/Switch';
import { ScrollArea } from '../ui/ScrollArea';
import { Box } from '../ui/Box';
import { Text as UiText } from '../ui/Text';
import { CodeBlock } from '../ui/CodeBlock';
import { ReorderItem, ReorderList } from '../ui/ReorderList';
import { Pressable } from '../ui/Pressable';
import { GraphSurface } from '../ui/GraphSurface';
import type {
  GraphNode,
  GraphSurfaceHandle,
  GraphView,
} from '../ui/GraphSurface';
import type { ElementHandle } from '../lib/element-props';

const flat = (style: unknown): Record<string, unknown> =>
  Object.assign({}, ...[style].flat(Infinity as 1));
const settle = () => act(async () => {});

afterEach(() => {
  setMenuPresenter(null);
  jest.restoreAllMocks();
});

describe('ActionMenu (round 4)', () => {
  const box = { x: 200, y: 300, width: 40, height: 30 };
  const anchor: React.RefObject<ElementHandle | null> = {
    current: {
      focus: () => undefined,
      blur: () => undefined,
      scrollIntoView: () => undefined,
      measure: () => Promise.resolve(box),
    },
  };

  it('names the drawn card by aria-label and says why it closed', async () => {
    const calls: string[] = [];
    render(
      <ActionMenu
        open
        onClose={(reason: ActionMenuCloseReason) =>
          calls.push(`close:${reason}`)
        }
        anchor={anchor}
        aria-label='Clef'
        density='compact'
        passThrough
        itemClassName='entry'
        testID='menu'
        items={[
          {
            label: 'Bass',
            testID: 'bass',
            onClick: () => calls.push('bass'),
          },
        ]}
      />
    );
    await settle();
    expect(screen.getByTestId('menu').props.accessibilityLabel).toBe('Clef');
    expect(screen.getByTestId('bass').props.className).toContain('entry');
    fireEvent.press(screen.getByTestId('bass'));
    expect(calls).toEqual(['close:select', 'bass']);
  });

  it('hands the presenter the anchor box, and reports a dismissal', async () => {
    const presenter = jest.fn(() => Promise.resolve<number | null>(null));
    setMenuPresenter(presenter);
    const onClose = jest.fn();
    render(
      <ActionMenu
        open
        onClose={onClose}
        anchor={anchor}
        items={[{ label: 'Bass', onClick: () => undefined }]}
      />
    );
    await settle();
    expect(presenter).toHaveBeenCalledWith(
      [{ label: 'Bass', selected: false, disabled: false }],
      { x: 200, y: 330 },
      box
    );
    expect(onClose).toHaveBeenCalledWith('outside');
  });

  it('reports a presenter choice as a selection', async () => {
    setMenuPresenter(() => Promise.resolve(0));
    const calls: string[] = [];
    render(
      <ActionMenu
        open
        onClose={reason => calls.push(`close:${reason}`)}
        anchor={anchor}
        items={[{ label: 'Bass', onClick: () => calls.push('bass') }]}
      />
    );
    await settle();
    expect(calls).toEqual(['close:select', 'bass']);
  });

  it('says why the system alert closed', () => {
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    const calls: string[] = [];
    render(
      <ActionMenu
        open
        onClose={reason => calls.push(`close:${reason}`)}
        title='Row'
        items={[{ label: 'Edit', onClick: () => calls.push('edit') }]}
      />
    );
    const [, , buttons, options] = alert.mock.calls[0];
    buttons?.[0].onPress?.();
    buttons?.[1].onPress?.();
    options?.onDismiss?.();
    expect(calls).toEqual([
      'close:select',
      'edit',
      'close:cancel',
      'close:outside',
    ]);
  });
});

describe('Switch aria-label (round 4)', () => {
  it('names the native switch', () => {
    render(<Switch checked aria-label='Metronome' testID='switch' />);
    const native = screen.UNSAFE_getByType(NativeSwitch);
    expect(native.props.accessibilityLabel).toBe('Metronome');
    expect(screen.getByLabelText('Metronome')).toBeTruthy();
  });

  it('lets an explicit accessibilityLabel win', () => {
    render(<Switch aria-label='Web name' accessibilityLabel='Native name' />);
    expect(screen.UNSAFE_getByType(NativeSwitch).props.accessibilityLabel).toBe(
      'Native name'
    );
  });
});

describe('ScrollArea centerContent (round 4)', () => {
  it('gives the content room to centre in, on the scroll axis', () => {
    render(
      <ScrollArea direction='horizontal' centerContent>
        <Text>strip</Text>
      </ScrollArea>
    );
    expect(
      flat(screen.UNSAFE_getByType(ScrollView).props.contentContainerStyle)
    ).toEqual({ flexGrow: 1, justifyContent: 'center', flexDirection: 'row' });
  });

  it('keeps the row alone without it', () => {
    render(
      <ScrollArea direction='horizontal'>
        <Text>strip</Text>
      </ScrollArea>
    );
    expect(
      flat(screen.UNSAFE_getByType(ScrollView).props.contentContainerStyle)
    ).toEqual({ flexDirection: 'row' });
  });
});

describe('Box handle (round 4)', () => {
  it('is not collapsable when it has a handle', () => {
    const handle = React.createRef<ElementHandle>();
    render(<Box handle={handle} testID='anchor' />);
    expect(screen.getByTestId('anchor').props.collapsable).toBe(false);
  });

  it('leaves a plain box to the platform', () => {
    render(<Box testID='plain' />);
    expect(screen.getByTestId('plain').props.collapsable).toBeUndefined();
  });
});

describe('Text pressRole (round 4)', () => {
  it('is a link by default and plain with pressRole="none"', () => {
    const onClick = jest.fn();
    render(
      <>
        <UiText onClick={() => undefined} testID='link'>
          Open
        </UiText>
        <UiText onClick={onClick} pressRole='none' testID='plain'>
          Edit
        </UiText>
      </>
    );
    expect(screen.getByTestId('link').props.accessibilityRole).toBe('link');
    expect(screen.getByTestId('plain').props.accessibilityRole).toBeUndefined();
    fireEvent.press(screen.getByTestId('plain'));
    expect(onClick).toHaveBeenCalledTimes(1);
  });
});

describe('accepted web-only props (round 4)', () => {
  it('takes dropMarker and a cancel handler with an event', () => {
    render(
      <>
        <ReorderList onReorder={() => undefined} hideMoveButtons>
          <ReorderItem id='a' testID='item' dropMarker={false}>
            <Text>A</Text>
          </ReorderItem>
        </ReorderList>
        <Pressable
          testID='key'
          label='Key'
          onPointerCancel={event => void event.shiftKey}
        />
      </>
    );
    expect(screen.getByTestId('item')).toBeTruthy();
    expect(screen.getByTestId('key')).toBeTruthy();
  });
});

describe('CodeBlock (round 4)', () => {
  it('draws the host icon in the copy button', () => {
    render(
      <CodeBlock
        code='bun add x'
        testID='block'
        copyIcon={<Text testID='copy-icon'>C</Text>}
        copiedIcon={<Text testID='copied-icon'>D</Text>}
      />
    );
    expect(screen.getByTestId('copy-icon')).toBeTruthy();
    expect(screen.queryByTestId('copied-icon')).toBeNull();
    expect(screen.queryByText('⧉')).toBeNull();
  });

  it('says emptyText, its default words, or draws the empty block', () => {
    const { rerender } = render(<CodeBlock code='' emptyText='Nothing yet' />);
    expect(screen.getByText('Nothing yet')).toBeTruthy();
    rerender(<CodeBlock code='' />);
    expect(screen.getByText('No code to display')).toBeTruthy();
    rerender(<CodeBlock code='' emptyText='' title='Fetch' />);
    expect(screen.queryByText('No code to display')).toBeNull();
    expect(screen.getByText('Fetch')).toBeTruthy();
  });
});

describe('GraphSurface (round 4)', () => {
  const nodes: GraphNode[] = [
    { id: 'a', x: 0, y: 0, width: 100, height: 40, 'aria-label': 'Node A' },
    { id: 'b', x: 200, y: 100, width: 100, height: 40 },
  ];
  const setup = (
    props: Partial<React.ComponentProps<typeof GraphSurface>> = {}
  ) => {
    render(
      <GraphSurface
        testID='graph'
        nodes={nodes}
        edges={[]}
        width={300}
        height={140}
        viewportHeight={200}
        renderNode={node => <Text>{node.id}</Text>}
        {...props}
      />
    );
    fireEvent(screen.getByTestId('graph'), 'layout', {
      nativeEvent: { layout: { width: 400, height: 200 } },
    });
  };
  const width = () =>
    flat(screen.getByTestId('graph-content').props.style).width as number;
  const touches = (...points: [number, number][]) => ({
    nativeEvent: {
      touches: points.map(([pageX, pageY]) => ({ pageX, pageY })),
    },
  });
  const scrollers = () => screen.UNSAFE_getAllByType(ScrollView);

  it('zooms with two fingers and holds the scroll views meanwhile', () => {
    setup();
    const surface = screen.getByTestId('graph');
    expect(width()).toBe(340);
    fireEvent(surface, 'touchStart', touches([100, 100], [200, 100]));
    expect(scrollers().map(view => view.props.scrollEnabled)).toEqual([
      false,
      false,
    ]);
    fireEvent(surface, 'touchMove', touches([75, 100], [225, 100]));
    expect(width()).toBeCloseTo(340 * 1.5);
    // Kept within the limits.
    fireEvent(surface, 'touchMove', touches([0, 100], [900, 100]));
    expect(width()).toBe(340 * 2);
    fireEvent(surface, 'touchEnd', touches([0, 100]));
    expect(scrollers().map(view => view.props.scrollEnabled)).toEqual([
      true,
      true,
    ]);
  });

  it('leaves one finger to the scroll views', () => {
    setup();
    const surface = screen.getByTestId('graph');
    fireEvent(surface, 'touchStart', touches([100, 100]));
    fireEvent(surface, 'touchMove', touches([150, 100]));
    expect(width()).toBe(340);
    expect(scrollers()[0].props.scrollEnabled).toBe(true);
  });

  it('does not pinch when not zoomable', () => {
    setup({ zoomable: false });
    const surface = screen.getByTestId('graph');
    expect(surface.props.onTouchStart).toBeUndefined();
    expect(width()).toBe(340);
  });

  it('draws no minimap by default', () => {
    setup();
    expect(screen.queryByTestId('graph-minimap')).toBeNull();
  });

  it('draws a minimap whose outline follows the scroll', () => {
    setup({ minimap: true, minimapLabel: 'Overview' });
    const map = screen.getByTestId('graph-minimap');
    expect(map.props.accessibilityLabel).toBe('Overview');
    expect(map.props.pointerEvents).toBe('none');
    expect(flat(map.props.style)).toMatchObject({ right: 8, bottom: 8 });
    const outline = () =>
      flat(screen.getByTestId('graph-minimap-view').props.style);
    // 400 x 200 viewport over a 340 x 180 drawing in 110 x 80: 0.275.
    expect(outline().width).toBeCloseTo(110);
    const before = outline().left as number;
    fireEvent.scroll(scrollers()[1], {
      nativeEvent: { contentOffset: { x: 40, y: 0 } },
    });
    expect(outline().left as number).toBeGreaterThan(before - 0.001);
    expect(outline().width as number).toBeLessThan(110);
  });

  it('reports the view and takes a handle', () => {
    const onViewChange = jest.fn<void, [GraphView]>();
    const handle = React.createRef<GraphSurfaceHandle>();
    setup({ onViewChange, handle });
    expect(onViewChange).not.toHaveBeenCalled();
    fireEvent.scroll(scrollers()[1], {
      nativeEvent: { contentOffset: { x: 40, y: 0 } },
    });
    expect(onViewChange).toHaveBeenLastCalledWith({ zoom: 1, x: -40, y: 0 });
    act(() => handle.current?.zoomIn());
    expect(width()).toBeCloseTo(408);
    expect(onViewChange.mock.calls.at(-1)?.[0].zoom).toBeCloseTo(1.2);
    act(() => handle.current?.zoomOut());
    expect(width()).toBeCloseTo(340);
    act(() => handle.current?.setView({ zoom: 9, x: 0, y: 0 }));
    expect(width()).toBe(680);
    act(() => handle.current?.fitView());
    expect(width()).toBeCloseTo((340 * 160) / 180);
  });
});
