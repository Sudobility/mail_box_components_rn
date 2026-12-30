import React from 'react';
import { act, render, screen } from '@testing-library/react-native';
import { Platform, Text } from 'react-native';
import { DropZone } from '../ui/DropZone';
import { PasteArea } from '../ui/PasteArea';

const originalOS = Platform.OS;
const setOS = (os: string) => {
  Object.defineProperty(Platform, 'OS', { value: os, configurable: true });
};
afterEach(() => {
  setOS(originalOS);
  jest.restoreAllMocks();
});

describe('DropZone', () => {
  it('renders its children in a plain View off macOS', () => {
    const onFiles = jest.fn();
    render(
      <DropZone
        onFiles={onFiles}
        accept='image/*'
        className='p-4'
        activeClassName='bg-primary/10'
        testID='zone'
      >
        <Text>drop here</Text>
      </DropZone>
    );
    const zone = screen.getByTestId('zone');
    expect(screen.getByText('drop here')).toBeTruthy();
    expect(zone.props.onDrop).toBeUndefined();
    expect(zone.props.draggedTypes).toBeUndefined();
  });

  it('takes file drops on macOS', async () => {
    setOS('macos');
    const onFiles = jest.fn();
    const fetchMock = jest.fn().mockResolvedValue({
      arrayBuffer: async () => new Uint8Array([104, 105]).buffer,
      text: async () => 'hi',
    });
    (globalThis as { fetch?: unknown }).fetch = fetchMock;
    render(
      <DropZone onFiles={onFiles} accept='.txt' testID='zone'>
        <Text>drop here</Text>
      </DropZone>
    );
    const zone = () => screen.getByTestId('zone');
    expect(zone().props.draggedTypes).toEqual(['fileUrl']);
    act(() => {
      zone().props.onDragEnter({});
    });
    act(() => {
      zone().props.onDrop({
        nativeEvent: {
          dataTransfer: {
            files: [
              {
                name: 'my notes.txt',
                type: 'text/plain',
                uri: '/Users/me/my notes.txt',
                size: 2,
              },
              { name: 'b.png', type: 'image/png', uri: '/b.png', size: 9 },
            ],
          },
        },
      });
    });
    expect(onFiles).toHaveBeenCalledTimes(1);
    const files = onFiles.mock.calls[0][0];
    expect(files).toHaveLength(1);
    expect(files[0]).toMatchObject({
      name: 'my notes.txt',
      mime: 'text/plain',
      size: 2,
      uri: 'file:///Users/me/my%20notes.txt',
    });
    expect(await files[0].text()).toBe('hi');
    expect(Array.from(await files[0].bytes())).toEqual([104, 105]);
    expect(fetchMock).toHaveBeenCalledWith('file:///Users/me/my%20notes.txt');
  });

  it('takes none when disabled', () => {
    setOS('macos');
    render(
      <DropZone onFiles={() => {}} disabled testID='zone'>
        <Text>drop here</Text>
      </DropZone>
    );
    expect(screen.getByTestId('zone').props.onDrop).toBeUndefined();
  });
});

describe('PasteArea', () => {
  it('renders its children and has no paste event to report', () => {
    const onPaste = jest.fn();
    render(
      <PasteArea onPaste={onPaste} preventDefault className='p-2'>
        <Text>field</Text>
      </PasteArea>
    );
    expect(screen.getByText('field')).toBeTruthy();
    expect(onPaste).not.toHaveBeenCalled();
  });
});
