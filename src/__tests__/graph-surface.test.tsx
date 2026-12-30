import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';
import {
  GraphSurface,
  type GraphEdge,
  type GraphNode,
} from '../ui/GraphSurface';
import { routeGraphEdge } from '../lib/graph-surface.shared';

const nodes: GraphNode[] = [
  { id: 'a', x: 0, y: 0, width: 100, height: 40, 'aria-label': 'Node A' },
  { id: 'b', x: 200, y: 100, width: 100, height: 40, testID: 'node-b' },
];
const edges: GraphEdge[] = [
  { id: 'a-b', source: 'a', target: 'b', label: 'token', dashed: true },
  { id: 'lit', source: 'a', target: 'b', className: 'text-info', raised: true },
  { id: 'lost', source: 'a', target: 'nowhere' },
];

const setup = (
  props: Partial<React.ComponentProps<typeof GraphSurface>> = {}
) => {
  const handlers = {
    onNodePress: jest.fn(),
    onNodeHover: jest.fn(),
    onBackgroundPress: jest.fn(),
  };
  render(
    <GraphSurface
      testID='graph'
      nodes={nodes}
      edges={edges}
      width={300}
      height={140}
      viewportHeight={200}
      renderNode={node => <Text>{`content ${node.id}`}</Text>}
      {...handlers}
      {...props}
    />
  );
  return handlers;
};

const flat = (style: unknown): Record<string, unknown> =>
  Object.assign({}, ...[style].flat(Infinity as 1));

describe('GraphSurface', () => {
  it('routes edges as the web does', () => {
    expect(
      routeGraphEdge(
        { x: 0, y: 0, width: 100, height: 40 },
        { x: 200, y: 100, width: 100, height: 40 },
        'step'
      ).d
    ).toBe('M100 20 L150 20 L150 120 L200 120');
  });

  it('places the nodes and renders their content', () => {
    setup();
    const b = flat(screen.getByTestId('node-b').props.style);
    expect(b).toMatchObject({ left: 220, top: 120, width: 100, height: 40 });
    expect(screen.getByText('content a')).toBeTruthy();
    expect(flat(screen.getByTestId('graph').props.style).height).toBe(200);
  });

  it('draws the edges whose ends exist, with their colour class and label', () => {
    setup();
    expect(screen.getByTestId('graph-edge-a-b').props.className).toBe(
      'text-muted-foreground'
    );
    expect(screen.getByTestId('graph-edge-lit').props.className).toBe(
      'text-info'
    );
    expect(screen.queryByTestId('graph-edge-lost')).toBeNull();
    expect(screen.getByText('token')).toBeTruthy();
  });

  it('presses a node without hover, and names it as a button', () => {
    const { onNodePress, onNodeHover } = setup();
    fireEvent.press(screen.getByRole('button', { name: 'Node A' }));
    expect(onNodePress).toHaveBeenCalledWith(nodes[0], false);
    fireEvent.press(screen.getByTestId('node-b'));
    expect(onNodePress).toHaveBeenLastCalledWith(nodes[1], false);
    expect(onNodeHover).not.toHaveBeenCalled();
  });

  it('reports a press on the background', () => {
    const { onBackgroundPress } = setup();
    fireEvent.press(screen.getByTestId('graph-background'));
    expect(onBackgroundPress).toHaveBeenCalledTimes(1);
  });

  it('zooms with the controls and fits the viewport', () => {
    setup({ controls: true });
    const size = () => flat(screen.getByTestId('graph-content').props.style);
    expect(size().width).toBe(340);
    fireEvent.press(screen.getByRole('button', { name: 'Zoom in' }));
    expect(size().width).toBeCloseTo(408);
    fireEvent(screen.getByTestId('graph'), 'layout', {
      nativeEvent: { layout: { width: 400, height: 200 } },
    });
    fireEvent.press(screen.getByRole('button', { name: 'Fit view' }));
    // 340 x 180 in 400 x 200 with a tenth around: zoom 160 / 180.
    expect(size().width).toBeCloseTo((340 * 160) / 180);
  });

  it('fits when first laid out with fitView', () => {
    setup({ fitView: true });
    fireEvent(screen.getByTestId('graph'), 'layout', {
      nativeEvent: { layout: { width: 400, height: 200 } },
    });
    const layer = flat(screen.getByTestId('graph-background').props.style);
    expect(layer.transform).toEqual(
      expect.arrayContaining([{ scale: 160 / 180 }])
    );
  });
});
