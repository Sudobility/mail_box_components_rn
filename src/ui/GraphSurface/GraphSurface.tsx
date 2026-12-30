import * as React from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import RNSvg, { G, Path } from 'react-native-svg';
import { cn } from '../../lib/utils';
import { pressProps } from '../../lib/a11y';
import {
  clampGraphZoom,
  fitGraphView,
  graphMinimapLayout,
  routeGraphEdge,
  type GraphDirection,
  type GraphEdge,
  type GraphEdgeRouting,
  type GraphNode,
  type GraphSurfaceHandle,
  type GraphView,
} from '../../lib/graph-surface.shared';
// Registers the class → `color` mapping `currentColor` reads, for the root
// (`svg-interop`) and for the shapes (`Svg`).
import '../../lib/svg-interop';
import '../Svg';

export type {
  GraphDirection,
  GraphEdge,
  GraphEdgeRouting,
  GraphNode,
  GraphSurfaceHandle,
  GraphView,
} from '../../lib/graph-surface.shared';

/**
 * GraphSurface: a node graph that pans and zooms. The caller lays the graph
 * out (every node has a position and a size, in the drawing's own units) and
 * renders each node's content; the surface places the nodes, draws the edges
 * between them (right-angled, rounded, straight or curved; dashed; labelled;
 * an arrowhead at the target) and moves the view.
 *
 * One interface on both platforms (the web twin in `@sudobility/components`
 * takes the same props):
 *
 * - **Web:** a clipped viewport moved with a CSS transform: drag to pan,
 *   wheel to zoom, hover.
 * - **React Native (this file):** a vertical scroll view of `viewportHeight`
 *   holding a horizontal one, so the drawing pans both ways. Edges are one
 *   `react-native-svg` drawing of paths in `currentColor`, coloured by each
 *   edge's text colour class; labels are `Text`. A node is a `Pressable`
 *   (a button with the node's `aria-label` when it has one); a pressable
 *   inside a node's content keeps its own press. A press outside every node
 *   is `onBackgroundPress`.
 *   - Zoom is by two fingers (`zoomable`: the touches are read on the
 *     surface and the scroll views are held still meanwhile; no gesture
 *     library), the `controls` buttons, the `handle` and `fitView` (when
 *     first laid out). There is no wheel, and `doubleClickZoom` is ignored.
 *   - `minimap` draws the map in the bottom-right corner (120 × 90); it
 *     takes no touch.
 *   - `onNodeHover` is never called; `onNodePress` always gets
 *     `hover: false`.
 *   - `background` is ignored.
 *
 * @example
 * ```tsx
 * <GraphSurface
 *   nodes={nodes}
 *   edges={edges}
 *   width={graph.width}
 *   height={graph.height}
 *   viewportHeight={400}
 *   renderNode={node => <Tile node={byId.get(node.id)} />}
 *   onNodePress={node => open(node.id)}
 * />
 * ```
 */
export interface GraphSurfaceProps {
  nodes: GraphNode[];
  edges: GraphEdge[];
  /** The content of a node; it fills the node's box. */
  renderNode: (node: GraphNode) => React.ReactNode;
  /** The size of the drawing, in its own units. */
  width: number;
  height: number;
  /** The height of the viewport, in CSS pixels / points. */
  viewportHeight: number;
  /** Room around the drawing, in its own units. Default 20. */
  padding?: number;
  /** The routing of an edge that names none. Default `smoothstep`. */
  routing?: GraphEdgeRouting;
  /**
   * `horizontal`: edges leave a node's right side and enter the target's
   * left. `vertical`: bottom to top. Default `horizontal`.
   */
  direction?: GraphDirection;
  /** A press on a node. `hover`: the pointer can hover (a mouse). */
  onNodePress?: (node: GraphNode, hover: boolean) => void;
  /**
   * The node under the mouse, `null` when it leaves. React Native never
   * calls it.
   */
  onNodeHover?: (node: GraphNode | null) => void;
  /** A press on the drawing outside every node. */
  onBackgroundPress?: () => void;
  /**
   * Zoom with the wheel or a trackpad pinch (web) and with two fingers on a
   * touch screen (both platforms). `false` leaves the `controls`, the
   * `handle` and `fitView`. Default true.
   */
  zoomable?: boolean;
  /**
   * A double click zooms in around the pointer (×2; with Shift held, out).
   * Web only: React Native ignores it. Default false.
   */
  doubleClickZoom?: boolean;
  /**
   * A small map of the whole drawing in the bottom-right corner, with the
   * part in view outlined. Web: dragging in it moves the view and the wheel
   * over it zooms about the view's centre. React Native: drawn only.
   * Default false.
   */
  minimap?: boolean;
  /** Classes added to the minimap (`max-sm:hidden` to drop it on phones). */
  minimapClassName?: string;
  /** The minimap's accessible name. Default `'Minimap'`. */
  minimapLabel?: string;
  /**
   * The view changed (a pan, a zoom, a fit): the zoom and the offset of the
   * drawing's top-left corner in the viewport.
   */
  onViewChange?: (view: GraphView) => void;
  /** A handle on the surface: `setView`, `fitView`, `zoomIn`, `zoomOut`. */
  handle?: React.Ref<GraphSurfaceHandle>;
  /** Zoom limits. Defaults 0.2 and 2. */
  minZoom?: number;
  maxZoom?: number;
  /**
   * Show the whole drawing, centred, when first laid out (zoom kept between
   * 0.5 and 1). Without it the view starts at the top-left corner, zoom 1.
   */
  fitView?: boolean;
  /** Zoom in / zoom out / fit buttons in the bottom-left corner. */
  controls?: boolean;
  /** Accessible names of the `controls` buttons. */
  zoomInLabel?: string;
  zoomOutLabel?: string;
  fitViewLabel?: string;
  /** `dots`: a dot grid behind the drawing (web; React Native ignores it). */
  background?: 'none' | 'dots';
  /** The accessible name of the surface. */
  'aria-label'?: string;
  className?: string;
  /** For tests: rendered as `data-testid`, as React Native's `testID`. */
  testID?: string;
}

const ZOOM_STEP = 1.2;
const MINIMAP = { width: 120, height: 90 };

/** The distance between the first two touches of an event. */
function touchDistance(
  touches: ReadonlyArray<{ pageX: number; pageY: number }>
): number {
  const [a, b] = touches;
  if (!a || !b) return 0;
  return Math.hypot(a.pageX - b.pageX, a.pageY - b.pageY);
}

export const GraphSurface: React.FC<GraphSurfaceProps> = ({
  nodes,
  edges,
  renderNode,
  width,
  height,
  viewportHeight,
  padding = 20,
  routing = 'smoothstep',
  direction = 'horizontal',
  onNodePress,
  onNodeHover: _onNodeHover,
  onBackgroundPress,
  zoomable = true,
  doubleClickZoom: _doubleClickZoom,
  minimap = false,
  minimapClassName,
  minimapLabel = 'Minimap',
  onViewChange,
  handle,
  minZoom = 0.2,
  maxZoom = 2,
  fitView = false,
  controls = false,
  zoomInLabel = 'Zoom in',
  zoomOutLabel = 'Zoom out',
  fitViewLabel = 'Fit view',
  background: _background,
  'aria-label': ariaLabel,
  className,
  testID,
}) => {
  const [zoom, setZoom] = React.useState(1);
  const viewportWidth = React.useRef(0);
  const fitted = React.useRef(false);
  const vertical = React.useRef<ScrollView>(null);
  const horizontal = React.useRef<ScrollView>(null);
  // How far the two scroll views are scrolled; state only when something
  // draws from it (the minimap).
  const offset = React.useRef({ x: 0, y: 0 });
  const [seen, setSeen] = React.useState({ x: 0, y: 0, width: 0 });
  // Two fingers down: the scroll views are held while they zoom.
  const pinch = React.useRef<{ distance: number; zoom: number } | null>(null);
  const [pinching, setPinching] = React.useState(false);

  const viewChange = React.useRef(onViewChange);
  viewChange.current = onViewChange;
  const zoomRef = React.useRef(zoom);
  zoomRef.current = zoom;
  const report = React.useCallback(() => {
    viewChange.current?.({
      zoom: zoomRef.current,
      // `0 - n`, not `-n`: an unscrolled axis is 0, not -0.
      x: 0 - offset.current.x,
      y: 0 - offset.current.y,
    });
  }, []);
  const firstZoom = React.useRef(true);
  React.useEffect(() => {
    // Not for the initial view: only what changed it.
    if (firstZoom.current) {
      firstZoom.current = false;
      return;
    }
    report();
  }, [zoom, report]);
  const scrolled = (axis: 'x' | 'y', value: number) => {
    offset.current = { ...offset.current, [axis]: value };
    if (minimap) setSeen(current => ({ ...current, [axis]: value }));
    report();
  };

  const contentWidth = width + padding * 2;
  const contentHeight = height + padding * 2;

  const fit = React.useCallback(() => {
    if (viewportWidth.current <= 0) return;
    setZoom(
      fitGraphView(
        { width: contentWidth, height: contentHeight },
        { width: viewportWidth.current, height: viewportHeight },
        { padding: 0.1 }
      ).zoom
    );
  }, [contentWidth, contentHeight, viewportHeight]);

  const byId = React.useMemo(
    () => new Map(nodes.map(node => [node.id, node])),
    [nodes]
  );

  const routes = React.useMemo(() => {
    const drawn = [];
    for (const edge of edges) {
      const source = byId.get(edge.source);
      const target = byId.get(edge.target);
      if (!source || !target) continue;
      drawn.push({
        edge,
        route: routeGraphEdge(
          source,
          target,
          edge.routing ?? routing,
          direction
        ),
      });
    }
    // Raised edges last, so they are drawn over the others.
    return drawn.sort(
      (a, b) => Number(!!a.edge.raised) - Number(!!b.edge.raised)
    );
  }, [edges, byId, routing, direction]);

  const step = React.useCallback(
    (factor: number) =>
      setZoom(current => clampGraphZoom(current * factor, minZoom, maxZoom)),
    [minZoom, maxZoom]
  );

  React.useImperativeHandle(
    handle,
    () => ({
      setView: next => {
        setZoom(clampGraphZoom(next.zoom, minZoom, maxZoom));
        // After the zoomed content has its new size.
        setTimeout(() => {
          vertical.current?.scrollTo({ y: -next.y, animated: false });
          horizontal.current?.scrollTo({ x: -next.x, animated: false });
        }, 0);
      },
      fitView: fit,
      zoomIn: () => step(ZOOM_STEP),
      zoomOut: () => step(1 / ZOOM_STEP),
    }),
    [fit, step, minZoom, maxZoom]
  );

  const map = minimap
    ? graphMinimapLayout(
        { width: contentWidth, height: contentHeight },
        { zoom, x: -seen.x, y: -seen.y },
        { width: seen.width, height: viewportHeight },
        MINIMAP
      )
    : null;

  const endPinch = () => {
    if (!pinch.current) return;
    pinch.current = null;
    setPinching(false);
  };

  return (
    <View
      testID={testID}
      accessibilityLabel={ariaLabel}
      className={cn('overflow-hidden', className)}
      style={{ height: viewportHeight }}
      onTouchStart={
        zoomable
          ? event => {
              const touches = event.nativeEvent.touches;
              if (touches.length !== 2) return;
              pinch.current = {
                distance: touchDistance(touches),
                zoom: zoomRef.current,
              };
              setPinching(true);
            }
          : undefined
      }
      onTouchMove={
        zoomable
          ? event => {
              const active = pinch.current;
              const touches = event.nativeEvent.touches;
              if (!active || touches.length < 2 || active.distance <= 0) return;
              setZoom(
                clampGraphZoom(
                  (active.zoom * touchDistance(touches)) / active.distance,
                  minZoom,
                  maxZoom
                )
              );
            }
          : undefined
      }
      onTouchEnd={zoomable ? endPinch : undefined}
      onTouchCancel={zoomable ? endPinch : undefined}
      onLayout={event => {
        viewportWidth.current = event.nativeEvent.layout.width;
        if (minimap) {
          const width = event.nativeEvent.layout.width;
          setSeen(current =>
            current.width === width ? current : { ...current, width }
          );
        }
        if (fitView && !fitted.current && viewportWidth.current > 0) {
          fitted.current = true;
          fit();
        }
      }}
    >
      <ScrollView
        ref={vertical}
        nestedScrollEnabled
        scrollEnabled={!pinching}
        scrollEventThrottle={16}
        onScroll={event => scrolled('y', event.nativeEvent.contentOffset.y)}
      >
        <ScrollView
          ref={horizontal}
          horizontal
          nestedScrollEnabled
          scrollEnabled={!pinching}
          scrollEventThrottle={16}
          onScroll={event => scrolled('x', event.nativeEvent.contentOffset.x)}
        >
          {/* The scrolled size is the zoomed one; the drawing inside keeps
              its own units and is scaled about its top-left corner. */}
          <View
            testID={testID ? `${testID}-content` : undefined}
            style={{
              width: contentWidth * zoom,
              height: contentHeight * zoom,
            }}
          >
            <Pressable
              accessible={false}
              testID={testID ? `${testID}-background` : undefined}
              {...pressProps(
                onBackgroundPress ? () => onBackgroundPress() : undefined
              )}
              style={{
                width: contentWidth,
                height: contentHeight,
                transform: [
                  { translateX: (contentWidth * (zoom - 1)) / 2 },
                  { translateY: (contentHeight * (zoom - 1)) / 2 },
                  { scale: zoom },
                ],
              }}
            >
              <RNSvg
                width={contentWidth}
                height={contentHeight}
                viewBox={`${-padding} ${-padding} ${contentWidth} ${contentHeight}`}
                style={{ position: 'absolute', left: 0, top: 0 }}
                pointerEvents='none'
                accessible={false}
              >
                {routes.map(({ edge, route }) => (
                  <G
                    key={edge.id}
                    testID={testID ? `${testID}-edge-${edge.id}` : undefined}
                    className={edge.className ?? 'text-muted-foreground'}
                    opacity={edge.opacity}
                  >
                    <Path
                      d={route.d}
                      fill='none'
                      stroke='currentColor'
                      strokeWidth={edge.strokeWidth ?? 1.25}
                      strokeDasharray={edge.dashed ? '6 4' : undefined}
                    />
                    {edge.arrow !== false ? (
                      <Path d={route.arrow} fill='currentColor' stroke='none' />
                    ) : null}
                  </G>
                ))}
              </RNSvg>
              {routes.map(({ edge, route }) =>
                edge.label ? (
                  <Text
                    key={edge.id}
                    numberOfLines={1}
                    className='bg-background text-foreground'
                    style={{
                      position: 'absolute',
                      opacity: edge.opacity,
                      left: padding + route.labelX - 50,
                      top: padding + route.labelY - 7,
                      width: 100,
                      textAlign: 'center',
                      fontSize: 10,
                      lineHeight: 14,
                    }}
                  >
                    {edge.label}
                  </Text>
                ) : null
              )}
              {nodes.map(node => {
                const label = node['aria-label'];
                const press = onNodePress
                  ? () => onNodePress(node, false)
                  : undefined;
                return (
                  <Pressable
                    key={node.id}
                    testID={node.testID}
                    {...pressProps(press)}
                    disabled={!press}
                    accessible={label !== undefined}
                    accessibilityRole={
                      label !== undefined && press ? 'button' : undefined
                    }
                    accessibilityLabel={label}
                    style={{
                      position: 'absolute',
                      left: padding + node.x,
                      top: padding + node.y,
                      width: node.width,
                      height: node.height,
                      opacity: node.opacity ?? 1,
                    }}
                  >
                    {renderNode(node)}
                  </Pressable>
                );
              })}
            </Pressable>
          </View>
        </ScrollView>
      </ScrollView>
      {controls ? (
        <View
          className='absolute bottom-2 left-2 overflow-hidden rounded border border-border bg-card'
          style={{ position: 'absolute', left: 8, bottom: 8 }}
        >
          {(
            [
              [zoomInLabel, '+', () => step(ZOOM_STEP), zoom >= maxZoom],
              [zoomOutLabel, '−', () => step(1 / ZOOM_STEP), zoom <= minZoom],
              [fitViewLabel, '⤢', fit, false],
            ] as const
          ).map(([label, glyph, action, disabled]) => (
            <Pressable
              key={label}
              accessibilityRole='button'
              accessibilityLabel={label}
              accessibilityState={{ disabled }}
              disabled={disabled}
              {...pressProps(action, disabled)}
              className='items-center justify-center border-b border-border'
              style={{ width: 32, height: 32, opacity: disabled ? 0.5 : 1 }}
            >
              <Text className='text-sm text-foreground'>{glyph}</Text>
            </Pressable>
          ))}
        </View>
      ) : null}
      {map ? (
        <View
          testID={testID ? `${testID}-minimap` : undefined}
          accessible
          accessibilityRole='image'
          accessibilityLabel={minimapLabel}
          pointerEvents='none'
          className={cn(
            'overflow-hidden rounded border border-border bg-card',
            minimapClassName
          )}
          style={{
            position: 'absolute',
            right: 8,
            bottom: 8,
            width: MINIMAP.width,
            height: MINIMAP.height,
          }}
        >
          {nodes.map(node => (
            <View
              key={node.id}
              className='bg-muted-foreground'
              style={{
                position: 'absolute',
                left: map.originX + (padding + node.x) * map.scale,
                top: map.originY + (padding + node.y) * map.scale,
                width: node.width * map.scale,
                height: node.height * map.scale,
                opacity: 0.5,
              }}
            />
          ))}
          {map.visible ? (
            <View
              testID={testID ? `${testID}-minimap-view` : undefined}
              className='border border-primary bg-primary/10'
              style={{
                position: 'absolute',
                left: map.visible.x,
                top: map.visible.y,
                width: map.visible.width,
                height: map.visible.height,
              }}
            />
          ) : null}
        </View>
      ) : null}
    </View>
  );
};

GraphSurface.displayName = 'GraphSurface';
