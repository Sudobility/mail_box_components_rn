import * as React from 'react';
import { cn } from '../../lib/utils';
import { openUrl } from '../../lib/platform-services';
import {
  parseMarkdown,
  safeMarkdownUrl,
  type MarkdownBlock,
  type MarkdownInline,
} from '../../lib/markdown.shared';
import { Box } from '../Box';
import { Image } from '../Image';
import { Pressable } from '../Pressable';
import { Text } from '../Text';

/**
 * Markdown: prose from Markdown source.
 *
 * One interface on both platforms (the web twin in `@sudobility/components`
 * takes the same props); both parse with the package's own parser
 * (`lib/markdown.shared.ts`, no dependency).
 *
 * - **Web:** semantic HTML elements styled by Tailwind typography.
 * - **React Native (this file):** there is no HTML to style, so the tree is
 *   drawn with the package's `Text`, `Box`, `Image` and `Pressable` in the
 *   theme's colours. A link is pressable where it sits, and a press anywhere
 *   else on a paragraph opens its first link. A paragraph that is only an
 *   image is drawn as an `Image`; an image inside running text is its
 *   alternative text. Raw HTML is always shown as text (`allowHtml` is
 *   ignored). Link URLs are limited to `http(s)`, `mailto`, `tel` and
 *   relative ones.
 *
 * Variants: `comment` (a posted comment: tight paragraphs), `preview` (a
 * composer's preview), `article` (long-form writing of the app's own).
 *
 * @example
 * ```tsx
 * <Markdown variant="comment">{comment.content}</Markdown>
 * ```
 */
export interface MarkdownProps {
  /** Markdown source. */
  children: string;
  /**
   * `comment`: a posted comment (tight paragraphs); `preview`: the composer's
   * preview; `article`: a long-form article of the app's own writings.
   */
  variant?: 'comment' | 'preview' | 'article';
  /**
   * Render raw HTML in the source (sanitised) instead of showing it as
   * text. Default: only for `article`. Leave it off for user content.
   * React Native ignores it: raw HTML is always shown as text there.
   */
  allowHtml?: boolean;
  /**
   * Called with a link's URL when it is pressed, instead of opening it
   * (web: the browser's navigation; React Native: `openUrl`).
   */
  onLinkPress?: (href: string) => void;
  className?: string;
  /** For tests: rendered as `data-testid`, as React Native's `testID`. */
  testID?: string;
}

type Variant = NonNullable<MarkdownProps['variant']>;

interface Context {
  variant: Variant;
  open: (href: string) => void;
}

const HEADING_SIZE = ['2xl', 'xl', 'lg', 'base', 'base', 'base'] as const;

function inline(
  nodes: MarkdownInline[],
  key: string,
  context: Context
): React.ReactNode {
  return nodes.map((node, i) => {
    const k = `${key}-${i}`;
    switch (node.type) {
      case 'text':
        return node.text;
      case 'strong':
        return (
          <Text key={k} as='span' weight='bold'>
            {inline(node.children, k, context)}
          </Text>
        );
      case 'em':
        return (
          <Text key={k} as='span' className='italic'>
            {inline(node.children, k, context)}
          </Text>
        );
      case 'del':
        return (
          <Text key={k} as='span' className='line-through'>
            {inline(node.children, k, context)}
          </Text>
        );
      case 'code':
        return (
          <Text key={k} as='span' className='font-mono bg-muted'>
            {node.text}
          </Text>
        );
      case 'link': {
        const href = safeMarkdownUrl(node.href);
        return (
          <Text
            key={k}
            as='span'
            color='primary'
            className='underline'
            onClick={href ? () => context.open(href) : undefined}
          >
            {inline(node.children, k, context)}
          </Text>
        );
      }
      case 'br':
        return '\n';
      case 'image':
        return node.alt;
      default:
        return node.raw;
    }
  });
}

/** The first link of a paragraph, so a press on the paragraph can open it. */
function firstLink(nodes: MarkdownInline[]): string | undefined {
  for (const node of nodes) {
    if (node.type === 'link') {
      const href = safeMarkdownUrl(node.href);
      if (href) return href;
    }
    if ('children' in node) {
      const nested = firstLink(node.children);
      if (nested) return nested;
    }
  }
  return undefined;
}

function Paragraph({
  nodes,
  id,
  className,
  context,
}: {
  nodes: MarkdownInline[];
  id: string;
  className?: string;
  context: Context;
}) {
  const text = (
    <Text size='sm' className={cn('leading-6', className)}>
      {inline(nodes, id, context)}
    </Text>
  );
  const href = firstLink(nodes);
  return href ? (
    <Pressable role='link' onClick={() => context.open(href)}>
      {text}
    </Pressable>
  ) : (
    text
  );
}

function blocks(
  nodes: MarkdownBlock[],
  key: string,
  context: Context,
  tight = false
): React.ReactNode {
  const { variant } = context;
  const gap = variant === 'comment' ? 'my-1' : 'my-2';
  return nodes.map((node, i) => {
    const k = `${key}-${i}`;
    switch (node.type) {
      case 'heading':
        return (
          <Text
            key={k}
            role='heading'
            weight='bold'
            size={HEADING_SIZE[Math.min(Math.max(node.depth, 1), 6) - 1]}
            className={variant === 'article' ? 'mt-6 mb-2' : 'mt-2 mb-1'}
          >
            {inline(node.children, k, context)}
          </Text>
        );
      case 'paragraph': {
        const only = node.children.length === 1 ? node.children[0] : undefined;
        if (only && only.type === 'image') {
          const src = safeMarkdownUrl(only.src, 'image');
          if (src) {
            return (
              <Image
                key={k}
                src={src}
                alt={only.alt}
                objectFit='contain'
                className='w-full h-48 my-2'
              />
            );
          }
        }
        return (
          <Paragraph
            key={k}
            id={k}
            nodes={node.children}
            className={tight ? undefined : gap}
            context={context}
          />
        );
      }
      case 'list':
        return (
          <Box key={k} className={gap}>
            {node.items.map((item, n) => (
              <Box key={`${k}-${n}`} className='flex-row gap-2 my-0.5'>
                <Text size='sm' color='muted'>
                  {item.checked !== undefined
                    ? item.checked
                      ? '☑'
                      : '☐'
                    : node.ordered
                      ? `${node.start + n}.`
                      : '•'}
                </Text>
                <Box className='flex-1'>
                  {blocks(item.children, `${k}-${n}`, context, node.tight)}
                </Box>
              </Box>
            ))}
          </Box>
        );
      case 'blockquote':
        return (
          <Box key={k} className={cn('border-l-4 border-border pl-3', gap)}>
            {blocks(node.children, k, context)}
          </Box>
        );
      case 'code':
        return (
          <Box key={k} className={cn('rounded-lg bg-muted p-3', gap)}>
            <Text size='sm' selectable className='font-mono'>
              {node.text}
            </Text>
          </Box>
        );
      case 'hr':
        return (
          <Box key={k} className='h-px bg-border my-4'>
            {null}
          </Box>
        );
      case 'table': {
        const rows = [node.header, ...node.rows];
        return (
          <Box key={k} className={cn('rounded-lg border border-border', gap)}>
            {rows.map((row, r) => (
              <Box
                key={`${k}-${r}`}
                className={cn(
                  'flex-row',
                  r > 0 && 'border-t border-border',
                  r === 0 && 'bg-muted'
                )}
              >
                {row.map((cell, c) => (
                  <Box key={`${k}-${r}-${c}`} className='flex-1 p-2'>
                    <Text
                      size='sm'
                      weight={r === 0 ? 'semibold' : 'normal'}
                      align={node.align[c] ?? undefined}
                    >
                      {inline(cell, `${k}-${r}-${c}`, context)}
                    </Text>
                  </Box>
                ))}
              </Box>
            ))}
          </Box>
        );
      }
      default:
        // Raw HTML: as written.
        return node.raw.trim() ? (
          <Text key={k} size='sm' className={gap}>
            {node.raw.trim()}
          </Text>
        ) : null;
    }
  });
}

export const Markdown: React.FC<MarkdownProps> = ({
  children,
  variant = 'comment',
  // Web only: raw HTML is always text here.
  allowHtml: _allowHtml,
  onLinkPress,
  className,
  testID,
}) => {
  const tree = React.useMemo(() => parseMarkdown(children), [children]);
  const context = React.useMemo<Context>(
    () => ({
      variant,
      open: href => {
        if (onLinkPress) onLinkPress(href);
        else void openUrl(href);
      },
    }),
    [variant, onLinkPress]
  );
  return (
    <Box className={className} testID={testID}>
      {blocks(tree, 'md', context)}
    </Box>
  );
};
Markdown.displayName = 'Markdown';
