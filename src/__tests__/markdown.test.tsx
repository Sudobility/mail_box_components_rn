import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { Markdown } from '../ui/Markdown';
import { parseMarkdown } from '../lib/markdown.shared';
import * as services from '../lib/platform-services';

describe('Markdown', () => {
  afterEach(() => jest.restoreAllMocks());

  it('draws headings, paragraphs and inline styles as text', () => {
    render(
      <Markdown testID='md'>
        {'# Title\n\nHello **bold**, *soft* and `code`.'}
      </Markdown>
    );
    expect(screen.getByTestId('md')).toBeTruthy();
    expect(screen.getByText('Title').props.role).toBe('heading');
    expect(screen.getByText('bold')).toBeTruthy();
    expect(screen.getByText('soft').props.className).toContain('italic');
    expect(screen.getByText('code').props.className).toContain('font-mono');
    expect(screen.getByText(/^Hello/)).toBeTruthy();
  });

  it('draws lists with their markers', () => {
    render(<Markdown>{'- one\n- two\n\n3. x\n4. y\n\n- [x] done'}</Markdown>);
    expect(screen.getAllByText('•')).toHaveLength(2);
    expect(screen.getByText('one')).toBeTruthy();
    expect(screen.getByText('3.')).toBeTruthy();
    expect(screen.getByText('4.')).toBeTruthy();
    expect(screen.getByText('☑')).toBeTruthy();
    expect(screen.getByText('done')).toBeTruthy();
  });

  it('draws code blocks, quotes, tables and rules', () => {
    render(
      <Markdown variant='preview'>
        {
          '```\nlet a = 1;\n```\n\n> quoted\n\n| A | B |\n|---|---|\n| 1 | 2 |\n\n---'
        }
      </Markdown>
    );
    expect(screen.getByText('let a = 1;').props.selectable).toBe(true);
    expect(screen.getByText('quoted')).toBeTruthy();
    expect(screen.getByText('A')).toBeTruthy();
    expect(screen.getByText('2')).toBeTruthy();
  });

  it('opens a pressed link with openUrl, the paragraph its first link', () => {
    const open = jest.spyOn(services, 'openUrl').mockResolvedValue(undefined);
    render(
      <Markdown>
        {'See [one](https://a.example) or [two](https://b.example).'}
      </Markdown>
    );
    fireEvent.press(screen.getByText('two'));
    expect(open).toHaveBeenLastCalledWith('https://b.example');
    fireEvent.press(screen.getByRole('link', { name: /^See/ }));
    expect(open).toHaveBeenLastCalledWith('https://a.example');
  });

  it('hands a pressed link to onLinkPress when given', () => {
    const open = jest.spyOn(services, 'openUrl').mockResolvedValue(undefined);
    const onLinkPress = jest.fn();
    render(
      <Markdown onLinkPress={onLinkPress}>{'[go](https://a.example)'}</Markdown>
    );
    fireEvent.press(screen.getByText('go'));
    expect(onLinkPress).toHaveBeenCalledWith('https://a.example');
    expect(open).not.toHaveBeenCalled();
  });

  it('does not make an unsafe link pressable', () => {
    const open = jest.spyOn(services, 'openUrl').mockResolvedValue(undefined);
    render(<Markdown>{'[x](javascript:alert(1))'}</Markdown>);
    expect(screen.queryByRole('link')).toBeNull();
    fireEvent.press(screen.getByText('x'));
    expect(open).not.toHaveBeenCalled();
  });

  it('draws an image paragraph as an image and inline images as text', () => {
    render(
      <Markdown>
        {
          '![pic](https://x.example/p.png)\n\nText ![inline](https://x.example/i.png)'
        }
      </Markdown>
    );
    expect(screen.getByLabelText('pic')).toBeTruthy();
    expect(screen.getByText(/inline/)).toBeTruthy();
  });

  it('shows raw HTML as text, whatever allowHtml says', () => {
    render(
      <Markdown variant='article' allowHtml>
        {'<div class="x">hi</div>\n\na <b>c</b>'}
      </Markdown>
    );
    expect(screen.getByText('<div class="x">hi</div>')).toBeTruthy();
    expect(screen.getByText(/<b>c<\/b>/)).toBeTruthy();
  });

  it('shares the parser with the web package', () => {
    expect(parseMarkdown('a\n\n- b')).toEqual([
      { type: 'paragraph', children: [{ type: 'text', text: 'a' }] },
      {
        type: 'list',
        ordered: false,
        start: 1,
        tight: true,
        items: [
          {
            children: [
              { type: 'paragraph', children: [{ type: 'text', text: 'b' }] },
            ],
          },
        ],
      },
    ]);
  });
});
