/**
 * ActionMenu with an element anchor: the drawn card against the element,
 * and the app's registered menu presenter.
 */
import React from 'react';
import { Alert } from 'react-native';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { ActionMenu, setMenuPresenter } from '../ui/ActionMenu';
import type { ElementHandle } from '../lib/element-props';

const box = { x: 200, y: 300, width: 40, height: 30 };
const handleOf = (
  measured: typeof box | null = box
): React.RefObject<ElementHandle | null> => ({
  current: {
    focus: () => undefined,
    blur: () => undefined,
    scrollIntoView: () => undefined,
    measure: () => Promise.resolve(measured),
  },
});
const settle = () => act(async () => {});

afterEach(() => {
  setMenuPresenter(null);
  jest.restoreAllMocks();
});

describe('ActionMenu: element anchor', () => {
  it('draws a card with every entry instead of the system alert', async () => {
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    const onClose = jest.fn();
    const bass = jest.fn();
    render(
      <ActionMenu
        open
        onClose={onClose}
        anchor={handleOf()}
        title='Clef'
        subject='Staff 1'
        hint='Applies from this bar'
        testID='menu'
        items={[
          { label: 'Treble', onClick: () => undefined, selected: true },
          { label: 'Bass', onClick: bass, testID: 'bass' },
          { label: 'Alto', onClick: () => undefined, disabled: true },
        ]}
      />
    );
    await settle();
    expect(alert).not.toHaveBeenCalled();
    expect(screen.getByText('Staff 1')).toBeTruthy();
    expect(screen.getByText('Applies from this bar')).toBeTruthy();
    expect(screen.getByText('✓')).toBeTruthy();
    expect(
      screen.getByLabelText('Treble').props.accessibilityState
    ).toMatchObject({ selected: true });
    expect(
      screen.getByLabelText('Alto').props.accessibilityState
    ).toMatchObject({ disabled: true });
    fireEvent.press(screen.getByTestId('bass'));
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(bass).toHaveBeenCalledTimes(1);
  });

  it('places the card under the element, or above it lined up at its end', async () => {
    const items = [
      { label: 'One', onClick: () => undefined },
      { label: 'Two', onClick: () => undefined },
    ];
    const { rerender } = render(
      <ActionMenu
        open
        onClose={() => undefined}
        anchor={handleOf()}
        testID='menu'
        items={items}
      />
    );
    await settle();
    const below = screen.getByTestId('menu').props.style;
    expect(below.left).toBe(200);
    expect(below.top).toBe(334);

    rerender(
      <ActionMenu
        open={false}
        onClose={() => undefined}
        anchor={handleOf()}
        items={items}
      />
    );
    rerender(
      <ActionMenu
        open
        onClose={() => undefined}
        anchor={handleOf()}
        placement='above'
        align='end'
        testID='menu'
        items={items}
      />
    );
    await settle();
    const above = screen.getByTestId('menu').props.style;
    // Right edges line up (240), kept 8 points inside the window.
    expect(above.left).toBe(Math.max(8, 240 - above.width));
    expect(above.top).toBeLessThan(300);
  });

  it('shows nothing while closed', async () => {
    render(
      <ActionMenu
        open={false}
        onClose={() => undefined}
        anchor={handleOf()}
        testID='menu'
        items={[{ label: 'One', onClick: () => undefined }]}
      />
    );
    await settle();
    expect(screen.queryByTestId('menu')).toBeNull();
  });

  it('hands the menu to a registered presenter', async () => {
    const presenter = jest.fn().mockResolvedValue(1);
    setMenuPresenter(presenter);
    const onClose = jest.fn();
    const two = jest.fn();
    render(
      <ActionMenu
        open
        onClose={onClose}
        anchor={handleOf()}
        testID='menu'
        items={[
          { label: 'One', onClick: () => undefined, selected: true },
          { label: 'Two', onClick: two },
        ]}
      />
    );
    await settle();
    expect(presenter).toHaveBeenCalledWith(
      [
        { label: 'One', selected: true, disabled: false },
        { label: 'Two', selected: false, disabled: false },
      ],
      { x: 200, y: 330 },
      // The anchor's own box, for a presenter that places itself.
      box
    );
    expect(screen.queryByTestId('menu')).toBeNull();
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(two).toHaveBeenCalledTimes(1);
  });

  it('closes without an action when the presenter is dismissed', async () => {
    setMenuPresenter(() => Promise.resolve(null));
    const onClose = jest.fn();
    const one = jest.fn();
    render(
      <ActionMenu
        open
        onClose={onClose}
        anchor={handleOf()}
        items={[{ label: 'One', onClick: one }]}
      />
    );
    await settle();
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(one).not.toHaveBeenCalled();
  });

  it('reports a presenter that failed, then closes', async () => {
    setMenuPresenter(() => Promise.reject(new Error('no menu')));
    const onClose = jest.fn();
    const onPresenterError = jest.fn();
    render(
      <ActionMenu
        open
        onClose={onClose}
        onPresenterError={onPresenterError}
        anchor={handleOf()}
        items={[{ label: 'One', onClick: () => undefined }]}
      />
    );
    await settle();
    expect(onPresenterError).toHaveBeenCalledTimes(1);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('keeps the system alert for a point anchor', () => {
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    render(
      <ActionMenu
        open
        onClose={() => undefined}
        anchor={{ x: 10, y: 20 }}
        items={[{ label: 'One', onClick: () => undefined }]}
      />
    );
    expect(alert).toHaveBeenCalledTimes(1);
  });
});

describe('Button: handle', () => {
  it('hands out an element handle an ActionMenu can open against', () => {
    const { Button } = jest.requireActual('../ui/Button');
    const handle = React.createRef<ElementHandle>();
    render(
      <Button handle={handle} onClick={() => undefined}>
        Go
      </Button>
    );
    expect(handle.current).not.toBeNull();
    expect(typeof handle.current?.measure).toBe('function');
    // The test renderer's measureInWindow never answers: not awaited here.
    expect(typeof handle.current?.focus).toBe('function');
  });
});
