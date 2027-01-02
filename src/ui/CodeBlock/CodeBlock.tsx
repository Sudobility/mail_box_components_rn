import * as React from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { cn } from '../../lib/utils';
import { pressProps } from '../../lib/a11y';
import { copyText } from '../../lib/platform-services';

/**
 * CodeBlock: a block of monospace text that scrolls sideways, under a
 * header holding a title and a copy button.
 *
 * The twin of the web `@sudobility/components` `CodeBlock`, with the props
 * both take. The code is selectable. The copy button (in the header, so
 * only with `showHeader`) copies the code through `copyText` and shows a
 * check mark for two seconds; without a clipboard module it does nothing
 * and the code stays selectable. The web's `filename` (loading the code
 * from the site) and its syntax-highlighting class have no counterpart
 * here.
 *
 * @example
 * ```tsx
 * <CodeBlock code={'bun add @sudobility/ui'} title="Install" copyLabel="Copy code" />
 * ```
 */
export interface CodeBlockProps {
  /** The text shown, as written (white space kept). */
  code?: string;
  /** Names the language (the default title is `<language> code`). */
  language?: string;
  /** Header text. Default: `<language> code`. */
  title?: string;
  className?: string;
  /** Show the copy button in the header. Default true. */
  showCopy?: boolean;
  /** Show the header (title and copy button). Default true. */
  showHeader?: boolean;
  /** The copy button's accessible name. Default `'Copy code'`. */
  copyLabel?: string;
  /** Called after the code was copied. */
  onCopy?: () => void;
  /** The copy button's icon. Default: a `⧉` glyph. */
  copyIcon?: React.ReactNode;
  /** The icon shown for two seconds after copying. Default: `✓`. */
  copiedIcon?: React.ReactNode;
  /**
   * What is shown when there is no code. Default `'No code to display'`
   * in a muted box. An empty string draws the block as usual, with
   * nothing in it.
   */
  emptyText?: string;
  testID?: string;
}

export const CodeBlock: React.FC<CodeBlockProps> = ({
  code,
  language = 'text',
  title,
  className,
  showCopy = true,
  showHeader = true,
  copyLabel = 'Copy code',
  onCopy,
  copyIcon,
  copiedIcon,
  emptyText,
  testID,
}) => {
  const [copied, setCopied] = React.useState(false);
  const timer = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  // The check mark's two seconds: one timer, restarted by a second copy and
  // cleared on unmount (a copy that resolves after unmount starts none).
  const mounted = React.useRef(true);
  React.useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      if (timer.current !== null) clearTimeout(timer.current);
      timer.current = null;
    };
  }, []);

  const copy = async () => {
    if (!code) return;
    try {
      await copyText(code);
    } catch {
      // No clipboard here: the code stays selectable.
      return;
    }
    if (mounted.current) {
      setCopied(true);
      if (timer.current !== null) clearTimeout(timer.current);
      timer.current = setTimeout(() => {
        timer.current = null;
        setCopied(false);
      }, 2000);
    }
    onCopy?.();
  };

  if (!code && emptyText !== '') {
    return (
      <View
        testID={testID}
        className={cn('rounded-lg bg-muted p-4', className)}
      >
        <Text className='font-mono text-sm text-muted-foreground'>
          {emptyText ?? 'No code to display'}
        </Text>
      </View>
    );
  }

  return (
    <View
      testID={testID}
      className={cn('rounded-lg border border-border bg-muted', className)}
    >
      {showHeader ? (
        <View className='flex-row items-center justify-between border-b border-border bg-card px-4 py-2'>
          <Text className='font-mono text-sm text-foreground'>
            {title || `${language} code`}
          </Text>
          {showCopy ? (
            <Pressable
              {...pressProps(() => {
                void copy();
              })}
              accessibilityRole='button'
              accessibilityLabel={copyLabel}
              testID={testID ? `${testID}-copy` : undefined}
              hitSlop={8}
              className='rounded-lg p-2'
            >
              {copied && copiedIcon !== undefined ? (
                copiedIcon
              ) : !copied && copyIcon !== undefined ? (
                copyIcon
              ) : (
                <Text
                  className={cn(
                    'text-sm',
                    copied ? 'text-success' : 'text-muted-foreground'
                  )}
                >
                  {copied ? '✓' : '⧉'}
                </Text>
              )}
            </Pressable>
          ) : null}
        </View>
      ) : null}
      <ScrollView horizontal contentContainerStyle={{ padding: 16 }}>
        <Text selectable className='font-mono text-sm text-foreground'>
          {code}
        </Text>
      </ScrollView>
    </View>
  );
};

CodeBlock.displayName = 'CodeBlock';
