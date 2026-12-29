import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';
import { Column, Row } from '../ui/RowColumn';
import { Pressable } from '../ui/Pressable';
import { Image } from '../ui/Image';

describe('Row and Column', () => {
  it('render their children', () => {
    render(
      <Row>
        <Text>a</Text>
        <Column>
          <Text>b</Text>
        </Column>
      </Row>
    );
    expect(screen.getByText('a')).toBeTruthy();
    expect(screen.getByText('b')).toBeTruthy();
  });
});

describe('Pressable', () => {
  it('is a labelled button that calls onClick with a click event', () => {
    const onClick = jest.fn();
    render(
      <Pressable label='Open' id='tile' onClick={onClick}>
        <Text>Tile</Text>
      </Pressable>
    );
    fireEvent.press(screen.getByRole('button', { name: 'Open' }));
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(onClick.mock.calls[0][0]).toMatchObject({
      type: 'click',
      target: { id: 'tile' },
    });
  });

  it('does not call onClick when disabled', () => {
    const onClick = jest.fn();
    render(
      <Pressable disabled onClick={onClick}>
        <Text>Tile</Text>
      </Pressable>
    );
    fireEvent.press(screen.getByRole('button'));
    expect(onClick).not.toHaveBeenCalled();
  });
});

describe('Image', () => {
  it('labels the image with alt and maps objectFit', () => {
    render(<Image src='https://x/a.png' alt='Logo' objectFit='fill' />);
    const image = screen.getByLabelText('Logo');
    expect(image.props.resizeMode).toBe('stretch');
    expect(image.props.source).toEqual({ uri: 'https://x/a.png' });
  });

  it('switches to the fallback when the image fails', () => {
    const onError = jest.fn();
    render(
      <Image
        src='https://x/a.png'
        alt='Logo'
        fallback='https://x/b.png'
        onError={onError}
      />
    );
    const image = screen.getByLabelText('Logo');
    fireEvent(image, 'error');
    expect(screen.getByLabelText('Logo').props.source).toEqual({
      uri: 'https://x/b.png',
    });
    expect(onError).not.toHaveBeenCalled();
  });
});

describe('Button with href', () => {
  const { Linking } = require('react-native');
  const { Button } = require('../ui/Button');

  afterEach(() => {
    jest.restoreAllMocks();
    jest.clearAllMocks();
  });

  it('is a link that opens its URL after onClick', () => {
    const open = jest.spyOn(Linking, 'openURL').mockResolvedValue(true);
    const onClick = jest.fn();
    render(
      <Button href='https://x/plugin.zip' onClick={onClick}>
        Download
      </Button>
    );
    fireEvent.press(screen.getByRole('link', { name: 'Download' }));
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(open).toHaveBeenCalledWith('https://x/plugin.zip');
  });

  it('does not open the URL when onClick prevents the default', () => {
    const open = jest.spyOn(Linking, 'openURL').mockResolvedValue(true);
    render(
      <Button
        href='https://x'
        onClick={(e: { preventDefault: () => void }) => e.preventDefault()}
      >
        Go
      </Button>
    );
    fireEvent.press(screen.getByRole('link', { name: 'Go' }));
    expect(open).not.toHaveBeenCalled();
  });
});
