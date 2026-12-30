/**
 * The geometry of `GraphSurface`: its node and edge types, the route of an
 * edge between two nodes and the zoom that fits a drawing in a viewport.
 *
 * Byte-identical in `@sudobility/components` and `@sudobility/components-rn`
 * (`src/lib/graph-surface.shared.ts`): change both together.
 */

/** A node of the graph: a box at a position, in the drawing's own units. */
export interface GraphNode {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  /** Opacity of the whole node (a dimmed node: `0.15`). Default 1. */
  opacity?: number;
  /**
   * The accessible name. With it (and an `onNodePress`) the node is
   * announced as a button; without it the node is a plain container whose
   * content speaks for itself (a node holding its own buttons).
   */
  'aria-label'?: string;
  /** For tests: `data-testid` on the web, `testID` on React Native. */
  testID?: string;
}

/** How an edge runs from its source to its target. */
export type GraphEdgeRouting = 'step' | 'smoothstep' | 'straight' | 'bezier';

/** A line from one node to another, with an arrowhead at the target. */
export interface GraphEdge {
  id: string;
  /** The ids of the nodes it joins. An edge with a missing end is skipped. */
  source: string;
  target: string;
  /**
   * `step`: right-angled runs. `smoothstep`: the same with rounded corners.
   * `straight`: one line. `bezier`: one curve. Default: the surface's
   * `routing`.
   */
  routing?: GraphEdgeRouting;
  /** A dashed line (`6 4`). */
  dashed?: boolean;
  /** A short text at the middle of the line. */
  label?: string;
  /** Line width in drawing units. Default 1.25. */
  strokeWidth?: number;
  /** Opacity of the line, its arrowhead and its label. Default 1. */
  opacity?: number;
  /**
   * The text colour class the line takes its colour from (`text-info`).
   * Default `text-muted-foreground`.
   */
  className?: string;
  /** Drawn over the other edges (a highlighted line). */
  raised?: boolean;
  /** Draw the arrowhead at the target. Default true. */
  arrow?: boolean;
}

/** Which way the graph flows: out of a node's right side, or its bottom. */
export type GraphDirection = 'horizontal' | 'vertical';

/** The box of a node an edge is routed against. */
export interface GraphBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** The route of an edge, in the drawing's units. */
export interface GraphRoute {
  /** The line, as SVG path data. */
  d: string;
  /** The arrowhead at the target, as SVG path data (a closed triangle). */
  arrow: string;
  /** Where the label is centred. */
  labelX: number;
  labelY: number;
}

/** How far a line that turns back runs past its nodes before turning. */
const TURN = 14;
/** Corner radius of a `smoothstep` route. */
const CORNER = 10;
/** Length and half-width of the arrowhead. */
const ARROW_LENGTH = 8;
const ARROW_HALF = 4;

type Point = [number, number];

const round = (value: number) => Math.round(value * 100) / 100;

/** Right-angled path through the points, with corners of the given radius. */
function polyline(points: Point[], radius: number): string {
  let d = `M${round(points[0][0])} ${round(points[0][1])}`;
  for (let index = 1; index < points.length; index++) {
    const [x, y] = points[index];
    const next = points[index + 1];
    if (!next || radius <= 0) {
      d += ` L${round(x)} ${round(y)}`;
      continue;
    }
    const [px, py] = points[index - 1];
    const before = Math.hypot(x - px, y - py);
    const after = Math.hypot(next[0] - x, next[1] - y);
    const r = Math.min(radius, before / 2, after / 2);
    if (r <= 0) {
      d += ` L${round(x)} ${round(y)}`;
      continue;
    }
    const ax = x - ((x - px) / before) * r;
    const ay = y - ((y - py) / before) * r;
    const bx = x + ((next[0] - x) / after) * r;
    const by = y + ((next[1] - y) / after) * r;
    d += ` L${round(ax)} ${round(ay)} Q${round(x)} ${round(y)} ${round(bx)} ${round(by)}`;
  }
  return d;
}

/** A closed triangle whose tip is at `tip`, pointing along `angle`. */
function arrowHead(tip: Point, angle: number): string {
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const baseX = tip[0] - cos * ARROW_LENGTH;
  const baseY = tip[1] - sin * ARROW_LENGTH;
  const ax = baseX - sin * ARROW_HALF;
  const ay = baseY + cos * ARROW_HALF;
  const bx = baseX + sin * ARROW_HALF;
  const by = baseY - cos * ARROW_HALF;
  return `M${round(tip[0])} ${round(tip[1])} L${round(ax)} ${round(ay)} L${round(bx)} ${round(by)} Z`;
}

/**
 * The route from the source's exit side (right, or bottom when `vertical`)
 * to the target's entry side (left, or top).
 */
export function routeGraphEdge(
  source: GraphBox,
  target: GraphBox,
  routing: GraphEdgeRouting = 'smoothstep',
  direction: GraphDirection = 'horizontal'
): GraphRoute {
  // Routed as a left-to-right graph; a vertical one is the same, transposed.
  const flip = direction === 'vertical';
  const box = (b: GraphBox): GraphBox =>
    flip ? { x: b.y, y: b.x, width: b.height, height: b.width } : b;
  const at = ([x, y]: Point): Point => (flip ? [y, x] : [x, y]);
  const s = box(source);
  const t = box(target);
  const sx = s.x + s.width;
  const sy = s.y + s.height / 2;
  const tx = t.x;
  const ty = t.y + t.height / 2;

  let points: Point[];
  let label: Point;
  let d: string | null = null;
  let angle = 0;
  if (routing === 'straight') {
    points = [
      [sx, sy],
      [tx, ty],
    ];
    label = [(sx + tx) / 2, (sy + ty) / 2];
    angle = Math.atan2(ty - sy, tx - sx);
  } else if (routing === 'bezier') {
    const reach = Math.max(Math.abs(tx - sx) / 2, 25);
    const c1 = at([sx + reach, sy]);
    const c2 = at([tx - reach, ty]);
    const start = at([sx, sy]);
    const end = at([tx, ty]);
    d = `M${round(start[0])} ${round(start[1])} C${round(c1[0])} ${round(c1[1])} ${round(c2[0])} ${round(c2[1])} ${round(end[0])} ${round(end[1])}`;
    points = [];
    label = [(sx + tx) / 2, (sy + ty) / 2];
  } else if (tx >= sx + TURN) {
    const mid = (sx + tx) / 2;
    points = [
      [sx, sy],
      [mid, sy],
      [mid, ty],
      [tx, ty],
    ];
    label = [mid, (sy + ty) / 2];
  } else {
    // The target is not ahead: go round past both nodes.
    const out = sx + TURN;
    const back = tx - TURN;
    const past = Math.max(s.y + s.height, t.y + t.height) + TURN;
    points = [
      [sx, sy],
      [out, sy],
      [out, past],
      [back, past],
      [back, ty],
      [tx, ty],
    ];
    label = [(out + back) / 2, past];
  }

  if (d === null) {
    d = polyline(points.map(at), routing === 'smoothstep' ? CORNER : 0);
  }
  const tip = at([tx, ty]);
  // Transposing mirrors the angle about the diagonal.
  const heading = flip ? Math.PI / 2 - angle : angle;
  const [labelX, labelY] = at(label);
  return { d, arrow: arrowHead(tip, heading), labelX, labelY };
}

/** A zoom and the offset of the drawing's top-left corner in the viewport. */
export interface GraphView {
  zoom: number;
  x: number;
  y: number;
}

/**
 * The view that shows the whole drawing, centred: the largest zoom at which
 * it fits with `padding` (a fraction of the viewport) around it, kept
 * between `minZoom` and `maxZoom`.
 */
export function fitGraphView(
  content: { width: number; height: number },
  viewport: { width: number; height: number },
  options: { padding?: number; minZoom?: number; maxZoom?: number } = {}
): GraphView {
  const { padding = 0.1, minZoom = 0.5, maxZoom = 1 } = options;
  if (
    content.width <= 0 ||
    content.height <= 0 ||
    viewport.width <= 0 ||
    viewport.height <= 0
  ) {
    return { zoom: 1, x: 0, y: 0 };
  }
  const room = 1 - padding * 2;
  const fit = Math.min(
    (viewport.width * room) / content.width,
    (viewport.height * room) / content.height
  );
  const zoom = Math.min(maxZoom, Math.max(minZoom, fit));
  return {
    zoom,
    x: (viewport.width - content.width * zoom) / 2,
    y: (viewport.height - content.height * zoom) / 2,
  };
}

/** `zoom` kept between the two limits. */
export function clampGraphZoom(
  zoom: number,
  minZoom: number,
  maxZoom: number
): number {
  return Math.min(maxZoom, Math.max(minZoom, zoom));
}

/**
 * A handle on a `GraphSurface` (`handle`): move the view from outside it (a
 * minimap or zoom buttons drawn beside the surface).
 */
export interface GraphSurfaceHandle {
  /** Shows this view; its zoom is kept between the surface's limits. */
  setView(view: GraphView): void;
  /** Shows the whole drawing, centred (as the `fitView` prop does once). */
  fitView(): void;
  zoomIn(): void;
  zoomOut(): void;
}

/** The layout of a minimap: where the drawing and the visible part go. */
export interface GraphMinimapLayout {
  /** Minimap pixels per drawing unit. */
  scale: number;
  /** Where the drawing's top-left corner is in the minimap. */
  originX: number;
  originY: number;
  /** The part of the drawing the viewport shows, in the minimap. */
  visible: GraphBox | null;
}

/**
 * Fits the drawing, together with the part of it the viewport shows (which
 * may reach outside the drawing), in a minimap of `size` with `margin`
 * around it.
 */
export function graphMinimapLayout(
  content: { width: number; height: number },
  view: GraphView,
  viewport: { width: number; height: number },
  size: { width: number; height: number },
  margin: number = 5
): GraphMinimapLayout {
  const seen =
    viewport.width > 0 && viewport.height > 0 && view.zoom > 0
      ? {
          x: -view.x / view.zoom,
          y: -view.y / view.zoom,
          width: viewport.width / view.zoom,
          height: viewport.height / view.zoom,
        }
      : null;
  const left = Math.min(0, seen ? seen.x : 0);
  const top = Math.min(0, seen ? seen.y : 0);
  const right = Math.max(content.width, seen ? seen.x + seen.width : 0);
  const bottom = Math.max(content.height, seen ? seen.y + seen.height : 0);
  const spanX = Math.max(right - left, 1);
  const spanY = Math.max(bottom - top, 1);
  const roomX = Math.max(size.width - margin * 2, 1);
  const roomY = Math.max(size.height - margin * 2, 1);
  const scale = Math.min(roomX / spanX, roomY / spanY);
  const originX = margin + (roomX - spanX * scale) / 2 - left * scale;
  const originY = margin + (roomY - spanY * scale) / 2 - top * scale;
  return {
    scale,
    originX,
    originY,
    visible: seen
      ? {
          x: originX + seen.x * scale,
          y: originY + seen.y * scale,
          width: seen.width * scale,
          height: seen.height * scale,
        }
      : null,
  };
}
