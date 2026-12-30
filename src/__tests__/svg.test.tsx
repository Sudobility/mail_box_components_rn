import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react-native';

// The shared mock (jest.mocks.cjs) names only `Svg` and `Path`; these
// primitives use the other elements too. Each stands in as a host element
// named after itself, so a test can tell which one was rendered.
jest.mock('react-native-svg', () => {
  const mockReact = require('react');
  const element = (name: string) => {
    const Element = (props: Record<string, unknown>) =>
      mockReact.createElement(name, props);
    Element.displayName = name;
    return Element;
  };
  const Svg = element('RNSVGSvg');
  return {
    __esModule: true,
    default: Svg,
    Svg,
    Path: element('RNSVGPath'),
    Line: element('RNSVGLine'),
    Circle: element('RNSVGCircle'),
    Rect: element('RNSVGRect'),
    G: element('RNSVGGroup'),
    Text: element('RNSVGText'),
    Defs: element('RNSVGDefs'),
    Marker: element('RNSVGMarker'),
    Polyline: element('RNSVGPolyline'),
    Ellipse: element('RNSVGEllipse'),
  };
});

import {
  Svg,
  SvgCircle,
  SvgDefs,
  SvgEllipse,
  SvgG,
  SvgLine,
  SvgMarker,
  SvgPath,
  SvgPolyline,
  SvgRect,
  SvgText,
} from '../ui/Svg';

describe('Svg primitives', () => {
  it('render the react-native-svg elements with their geometry', () => {
    render(
      <Svg testID='svg' width={24} height={24} viewBox='0 0 24 24'>
        <SvgG testID='g' transform='translate(1 2)'>
          <SvgPath testID='path' d='M0 0L1 1' />
          <SvgLine testID='line' x1={0} y1={1} x2={2} y2={3} />
          <SvgCircle testID='circle' cx={5} cy={6} r={7} />
          <SvgRect
            testID='rect'
            x={1}
            y={2}
            width={3}
            height={4}
            rx={1}
            ry={2}
          />
          <SvgText
            testID='text'
            x={1}
            y={2}
            fontSize={12}
            fontWeight='bold'
            textAnchor='middle'
          >
            Hi
          </SvgText>
        </SvgG>
      </Svg>
    );
    const svg = screen.getByTestId('svg');
    expect(svg.type).toBe('RNSVGSvg');
    expect(svg.props).toMatchObject({
      width: 24,
      height: 24,
      viewBox: '0 0 24 24',
    });
    const g = screen.getByTestId('g');
    expect(g.type).toBe('RNSVGGroup');
    expect(g.props.transform).toBe('translate(1 2)');
    expect(screen.getByTestId('path').type).toBe('RNSVGPath');
    expect(screen.getByTestId('path').props.d).toBe('M0 0L1 1');
    expect(screen.getByTestId('line').type).toBe('RNSVGLine');
    expect(screen.getByTestId('line').props).toMatchObject({
      x1: 0,
      y1: 1,
      x2: 2,
      y2: 3,
    });
    expect(screen.getByTestId('circle').type).toBe('RNSVGCircle');
    expect(screen.getByTestId('circle').props).toMatchObject({
      cx: 5,
      cy: 6,
      r: 7,
    });
    expect(screen.getByTestId('rect').type).toBe('RNSVGRect');
    expect(screen.getByTestId('rect').props).toMatchObject({
      x: 1,
      y: 2,
      width: 3,
      height: 4,
      rx: 1,
      ry: 2,
    });
    const text = screen.getByTestId('text');
    expect(text.type).toBe('RNSVGText');
    expect(text.props).toMatchObject({
      x: 1,
      y: 2,
      fontSize: 12,
      fontWeight: 'bold',
      textAnchor: 'middle',
      children: 'Hi',
    });
  });

  it('passes paint and the colour class on', () => {
    render(
      <Svg testID='svg' className='text-primary'>
        <SvgPath
          testID='path'
          className='text-destructive'
          d='M0 0'
          fill='none'
          stroke='currentColor'
          strokeWidth={2}
          strokeDasharray='4 2'
          strokeLinecap='round'
          strokeLinejoin='bevel'
          opacity={0.5}
          fillOpacity={0.25}
          strokeOpacity={0.75}
        />
      </Svg>
    );
    expect(screen.getByTestId('svg').props.className).toBe('text-primary');
    expect(screen.getByTestId('path').props).toMatchObject({
      className: 'text-destructive',
      fill: 'none',
      stroke: 'currentColor',
      strokeWidth: 2,
      strokeDasharray: '4 2',
      strokeLinecap: 'round',
      strokeLinejoin: 'bevel',
      opacity: 0.5,
      fillOpacity: 0.25,
      strokeOpacity: 0.75,
    });
  });

  it('maps the accessibility props of the root', () => {
    const { rerender } = render(
      <Svg testID='svg' role='img' aria-label='Chart' />
    );
    expect(screen.getByTestId('svg').props).toMatchObject({
      accessible: true,
      accessibilityRole: 'image',
      accessibilityLabel: 'Chart',
    });
    rerender(<Svg testID='svg' aria-hidden role='presentation' />);
    expect(
      screen.getByTestId('svg', { includeHiddenElements: true }).props
    ).toMatchObject({
      accessible: false,
      accessibilityRole: 'none',
      accessibilityElementsHidden: true,
      importantForAccessibility: 'no-hide-descendants',
    });
  });

  it('labels a shape, and drops `data` and the web-only names', () => {
    render(
      <Svg>
        <SvgRect
          testID='rect'
          aria-label='Cell'
          role='button'
          data={{ row: 2 }}
        />
        <SvgRect testID='plain' />
      </Svg>
    );
    const rect = screen.getByTestId('rect');
    expect(rect.props).toMatchObject({
      accessible: true,
      accessibilityLabel: 'Cell',
    });
    for (const name of ['data', 'aria-label', 'role', 'onClick']) {
      expect(rect.props).not.toHaveProperty(name);
    }
    expect(screen.getByTestId('plain').props).not.toHaveProperty('onPress');
    expect(screen.getByTestId('plain').props).not.toHaveProperty('accessible');
  });

  it('calls onClick with a web click event on a shape press', () => {
    const onClick = jest.fn();
    render(
      <Svg>
        <SvgCircle testID='circle' r={3} onClick={onClick} />
      </Svg>
    );
    fireEvent.press(screen.getByTestId('circle'), {
      nativeEvent: { pageX: 4, pageY: 5 },
    });
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(onClick.mock.calls[0][0]).toMatchObject({
      type: 'click',
      target: { id: 'circle' },
      clientX: 4,
      clientY: 5,
    });
  });

  it('calls the root onClick on a press and on an assistive activation', () => {
    const onClick = jest.fn();
    render(<Svg testID='svg' onClick={onClick} />);
    fireEvent.press(screen.getByTestId('svg'));
    fireEvent(screen.getByTestId('svg'), 'accessibilityTap');
    expect(onClick).toHaveBeenCalledTimes(2);
    expect(onClick.mock.calls[1][0]).toMatchObject({ type: 'click' });
  });

  it('draws arrowheads: a marker in defs, referred to by a line', () => {
    render(
      <Svg testID='svg'>
        <SvgDefs>
          <SvgMarker
            id='arrow'
            markerWidth={8}
            markerHeight={8}
            refX={7}
            refY={4}
            orient='auto'
          >
            <SvgPath testID='head' d='M0,0 L8,4 L0,8 Z' />
          </SvgMarker>
          <SvgMarker id='turned' orient={90} />
        </SvgDefs>
        <SvgPath testID='curve' d='M0 0 L9 9' markerEnd='url(#arrow)' />
        <SvgLine testID='line' x2={5} markerStart='url(#arrow)' />
        <SvgPolyline
          testID='poly'
          points='0,0 10,5 20,0'
          markerMid='url(#arrow)'
          className='text-primary'
        />
      </Svg>
    );
    const tree = screen.toJSON() as {
      children: {
        type: string;
        props: Record<string, unknown>;
        children: [];
      }[];
    };
    const [defs] = tree.children;
    expect(defs.type).toBe('RNSVGDefs');
    const [marker, turned] = defs.children as {
      type: string;
      props: Record<string, unknown>;
    }[];
    expect(marker.type).toBe('RNSVGMarker');
    expect(marker.props).toMatchObject({
      id: 'arrow',
      markerWidth: 8,
      markerHeight: 8,
      refX: 7,
      refY: 4,
      orient: 'auto',
    });
    // react-native-svg takes an angle as text.
    expect(turned.props.orient).toBe('90');
    expect(screen.getByTestId('head').props.d).toBe('M0,0 L8,4 L0,8 Z');
    expect(screen.getByTestId('curve').props.markerEnd).toBe('url(#arrow)');
    expect(screen.getByTestId('line').props.markerStart).toBe('url(#arrow)');
    const poly = screen.getByTestId('poly');
    expect(poly.type).toBe('RNSVGPolyline');
    expect(poly.props).toMatchObject({
      points: '0,0 10,5 20,0',
      markerMid: 'url(#arrow)',
      className: 'text-primary',
    });
  });

  it('reads a title as the accessible name, unless there is a label', () => {
    render(
      <Svg testID='svg' title='Tension'>
        <SvgPath testID='titled' d='M0 0' title='Select the link' />
        <SvgPath
          testID='both'
          d='M0 0'
          title='Select the link'
          aria-label='Link 1'
        />
        <SvgPath testID='hidden' d='M0 0' title='Decoration' aria-hidden />
      </Svg>
    );
    expect(screen.getByTestId('svg').props.accessibilityLabel).toBe('Tension');
    expect(screen.getByTestId('svg').props).not.toHaveProperty('title');
    const titled = screen.getByTestId('titled');
    expect(titled.props).toMatchObject({
      accessible: true,
      accessibilityLabel: 'Select the link',
    });
    expect(titled.props).not.toHaveProperty('title');
    expect(screen.getByTestId('both').props.accessibilityLabel).toBe('Link 1');
    expect(
      screen.getByTestId('hidden', { includeHiddenElements: true }).props
    ).not.toHaveProperty('accessibilityLabel');
  });

  it('draws an ellipse, a fill rule and an italic text', () => {
    const onClick = jest.fn();
    render(
      <Svg width={40} height={40}>
        <SvgEllipse
          testID='head'
          cx={10}
          cy={12}
          rx={6}
          ry={4}
          transform='rotate(-20 10 12)'
          fill='currentColor'
          className='text-foreground'
          aria-label='Note head'
          onClick={onClick}
        />
        <SvgPath testID='hole' d='M0 0h4v4h-4z' fillRule='evenodd' />
        <SvgText
          testID='mark'
          x={0}
          y={10}
          fontStyle='italic'
          fontFamily='serif'
        >
          mf
        </SvgText>
      </Svg>
    );
    const head = screen.getByTestId('head');
    expect(head.type).toBe('RNSVGEllipse');
    expect(head.props).toMatchObject({
      cx: 10,
      cy: 12,
      rx: 6,
      ry: 4,
      transform: 'rotate(-20 10 12)',
      fill: 'currentColor',
      className: 'text-foreground',
      accessibilityLabel: 'Note head',
      accessible: true,
    });
    fireEvent.press(head);
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId('hole').props.fillRule).toBe('evenodd');
    expect(screen.getByTestId('mark').props).toMatchObject({
      fontStyle: 'italic',
      fontFamily: 'serif',
    });
  });
});
