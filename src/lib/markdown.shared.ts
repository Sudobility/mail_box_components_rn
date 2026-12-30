/**
 * A small Markdown parser: source text to a tree both platforms draw
 * (`Markdown`). No dependency, no DOM, no HTML output: the web renders the
 * tree as elements and React Native as its own text and boxes.
 *
 * This file is byte-identical in `@sudobility/components` and
 * `@sudobility/components-rn` (`src/lib/markdown.shared.ts`): change both.
 *
 * Covered: ATX and setext headings, paragraphs, hard and soft line breaks,
 * emphasis, strong, strikethrough, code spans, fenced and indented code,
 * block quotes, bullet / ordered / task lists (nested, tight or loose),
 * thematic breaks, tables, inline and reference links and images,
 * autolinks (`<https://…>` and bare URLs), backslash escapes, character
 * references, and raw HTML kept as written (`html` nodes: the renderer
 * decides whether to show it as text or as sanitised markup).
 */

export type MarkdownInline =
  | { type: 'text'; text: string }
  | { type: 'strong' | 'em' | 'del'; children: MarkdownInline[] }
  | { type: 'code'; text: string }
  | { type: 'link'; href: string; title?: string; children: MarkdownInline[] }
  | { type: 'image'; src: string; alt: string; title?: string }
  | { type: 'br' }
  | { type: 'html'; raw: string };

export interface MarkdownListItem {
  /** A task list item's state; `undefined` for an ordinary item. */
  checked?: boolean;
  children: MarkdownBlock[];
}

export type MarkdownAlign = 'left' | 'center' | 'right' | null;

export type MarkdownBlock =
  | { type: 'heading'; depth: number; children: MarkdownInline[] }
  | { type: 'paragraph'; children: MarkdownInline[] }
  | { type: 'code'; text: string; lang?: string }
  | { type: 'blockquote'; children: MarkdownBlock[] }
  | {
      type: 'list';
      ordered: boolean;
      start: number;
      /** No blank line between items: paragraphs in items are not spaced. */
      tight: boolean;
      items: MarkdownListItem[];
    }
  | { type: 'hr' }
  | {
      type: 'table';
      align: MarkdownAlign[];
      header: MarkdownInline[][];
      rows: MarkdownInline[][][];
    }
  | { type: 'html'; raw: string };

interface LinkDefinition {
  href: string;
  title?: string;
}
type Definitions = Record<string, LinkDefinition>;

const NAMED_ENTITIES: Record<string, string> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: '\u00a0',
  copy: '\u00a9',
  reg: '\u00ae',
  trade: '\u2122',
  hellip: '\u2026',
  mdash: '\u2014',
  ndash: '\u2013',
  lsquo: '\u2018',
  rsquo: '\u2019',
  ldquo: '\u201c',
  rdquo: '\u201d',
  times: '\u00d7',
  middot: '\u00b7',
  bull: '\u2022',
  larr: '\u2190',
  rarr: '\u2192',
};

/** `&amp;`, `&#39;`, `&#x27;` … as the characters they name. */
export function decodeMarkdownEntities(text: string): string {
  if (text.indexOf('&') < 0) return text;
  return text.replace(
    /&(#[xX][0-9a-fA-F]{1,6}|#[0-9]{1,7}|[a-zA-Z][a-zA-Z0-9]{1,31});/g,
    (match, name: string) => {
      if (name[0] === '#') {
        const code =
          name[1] === 'x' || name[1] === 'X'
            ? parseInt(name.slice(2), 16)
            : parseInt(name.slice(1), 10);
        if (!code || code > 0x10ffff) return '\ufffd';
        try {
          return String.fromCodePoint(code);
        } catch {
          return '\ufffd';
        }
      }
      return NAMED_ENTITIES[name] ?? match;
    }
  );
}

/**
 * A URL a link or image may carry: relative, `#fragment`, `http(s)`,
 * `mailto`, `tel`, and `data:image/…` for images. Anything else
 * (`javascript:`, `vbscript:`, other `data:`) gives `undefined`.
 */
export function safeMarkdownUrl(
  url: string | undefined,
  kind: 'link' | 'image' = 'link'
): string | undefined {
  if (url === undefined) return undefined;
  // Browsers ignore control characters and whitespace inside a scheme.
  // eslint-disable-next-line no-control-regex
  const compact = url.replace(/[\u0000-\u0020\u007f-\u009f]/g, '');
  const scheme = /^([a-zA-Z][a-zA-Z0-9+.-]*):/.exec(compact);
  if (!scheme) return url;
  const name = scheme[1].toLowerCase();
  if (name === 'http' || name === 'https') return url;
  if (kind === 'link' && (name === 'mailto' || name === 'tel')) return url;
  if (
    kind === 'image' &&
    /^data:image\/(png|jpe?g|gif|webp|avif);/i.test(compact)
  )
    return url;
  return undefined;
}

/** The plain text of inline nodes (an image's `alt`, a heading's label). */
export function markdownText(nodes: MarkdownInline[]): string {
  let out = '';
  for (const node of nodes) {
    switch (node.type) {
      case 'text':
      case 'code':
        out += node.text;
        break;
      case 'br':
        out += '\n';
        break;
      case 'image':
        out += node.alt;
        break;
      case 'html':
        break;
      default:
        out += markdownText(node.children);
    }
  }
  return out;
}

// ---------------------------------------------------------------------------
// Inline
// ---------------------------------------------------------------------------

const PUNCTUATION = /[!-/:-@[-`{-~]/;
const ALPHANUMERIC = /[\p{L}\p{N}]/u;

const normalizeLabel = (label: string) =>
  label.trim().replace(/\s+/g, ' ').toLowerCase();

const unescapeText = (text: string) =>
  decodeMarkdownEntities(text.replace(/\\([!-/:-@[-`{-~])/g, '$1'));

/** The index of the `]` closing the `[` at `open`, or -1. */
function closingBracket(src: string, open: number): number {
  let depth = 0;
  for (let i = open; i < src.length; i++) {
    const ch = src[i];
    if (ch === '\\') i++;
    else if (ch === '`') {
      const run = /^`+/.exec(src.slice(i))![0].length;
      const end = src.indexOf('`'.repeat(run), i + run);
      if (end >= 0) i = end + run - 1;
      else i += run - 1;
    } else if (ch === '[') depth++;
    else if (ch === ']') {
      depth--;
      if (depth === 0) return i;
    }
  }
  return -1;
}

/** `(dest "title")` starting at `at` (the `(`): the parts and the end. */
function linkTail(
  src: string,
  at: number
): { href: string; title?: string; end: number } | undefined {
  let i = at + 1;
  const skipSpace = () => {
    while (i < src.length && /\s/.test(src[i])) i++;
  };
  skipSpace();
  let href = '';
  if (src[i] === '<') {
    const end = src.indexOf('>', i + 1);
    if (end < 0 || src.slice(i + 1, end).indexOf('\n') >= 0) return undefined;
    href = src.slice(i + 1, end);
    i = end + 1;
  } else {
    let depth = 0;
    const from = i;
    for (; i < src.length; i++) {
      const ch = src[i];
      if (ch === '\\' && i + 1 < src.length) i++;
      else if (/\s/.test(ch)) break;
      else if (ch === '(') depth++;
      else if (ch === ')') {
        if (depth === 0) break;
        depth--;
      }
    }
    href = src.slice(from, i);
  }
  skipSpace();
  let title: string | undefined;
  const quote = src[i];
  if (quote === '"' || quote === "'" || quote === '(') {
    const close = quote === '(' ? ')' : quote;
    let j = i + 1;
    for (; j < src.length; j++) {
      if (src[j] === '\\') j++;
      else if (src[j] === close) break;
    }
    if (j >= src.length) return undefined;
    title = unescapeText(src.slice(i + 1, j));
    i = j + 1;
    skipSpace();
  }
  if (src[i] !== ')') return undefined;
  return { href: unescapeText(href), title, end: i + 1 };
}

/** The length of the run of `ch` at `at`. */
function runLength(src: string, at: number, ch: string): number {
  let n = 0;
  while (src[at + n] === ch) n++;
  return n;
}

/**
 * Where the emphasis opened with `length` × `ch` before `from` closes: the
 * index of the closing run and its length, or `undefined`.
 */
function emphasisCloser(
  src: string,
  from: number,
  ch: string,
  length: number
): { at: number; run: number } | undefined {
  for (let i = from; i < src.length; i++) {
    const c = src[i];
    if (c === '\\') {
      i++;
      continue;
    }
    if (c === '`') {
      const run = runLength(src, i, '`');
      const end = src.indexOf('`'.repeat(run), i + run);
      i = end >= 0 ? end + run - 1 : i + run - 1;
      continue;
    }
    if (c !== ch) continue;
    const run = runLength(src, i, ch);
    const before = src[i - 1];
    const after = src[i + run];
    const closes =
      i > from &&
      before !== undefined &&
      !/\s/.test(before) &&
      (ch !== '_' || after === undefined || !ALPHANUMERIC.test(after)) &&
      (length === 1 ? run !== 2 : run >= length);
    if (closes) return { at: i, run };
    i += run - 1;
  }
  return undefined;
}

const INLINE_HTML =
  /^<(?:\/[A-Za-z][A-Za-z0-9-]*\s*|[A-Za-z][A-Za-z0-9-]*(?:\s+[A-Za-z_:][\w.:-]*(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s"'=<>`]+))?)*\s*\/?)>|^<!--[\s\S]*?-->/;
const ANGLE_AUTOLINK = /^<([a-zA-Z][a-zA-Z0-9+.-]{1,31}:[^\s<>]*)>/;
const ANGLE_EMAIL =
  /^<([a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9-]+(?:\.[a-zA-Z0-9-]+)+)>/;
const BARE_URL = /^(?:https?:\/\/|www\.)[^\s<]+/;

function parseInlines(
  src: string,
  definitions: Definitions,
  inLink = false
): MarkdownInline[] {
  const out: MarkdownInline[] = [];
  let text = '';
  const flush = () => {
    if (text) {
      const decoded = decodeMarkdownEntities(text);
      const last = out[out.length - 1];
      if (last && last.type === 'text') last.text += decoded;
      else out.push({ type: 'text', text: decoded });
      text = '';
    }
  };
  // Raw text that must not be entity-decoded again.
  const literal = (value: string) => {
    flush();
    const last = out[out.length - 1];
    if (last && last.type === 'text') last.text += value;
    else out.push({ type: 'text', text: value });
  };
  const nested = (inner: string, link = inLink) =>
    parseInlines(inner, definitions, link);

  let i = 0;
  while (i < src.length) {
    const ch = src[i];
    const rest = () => src.slice(i);

    if (ch === '\\') {
      const next = src[i + 1];
      if (next === '\n') {
        flush();
        out.push({ type: 'br' });
        i += 2;
        while (src[i] === ' ') i++;
        continue;
      }
      if (next !== undefined && PUNCTUATION.test(next)) {
        literal(next);
        i += 2;
        continue;
      }
      text += ch;
      i++;
      continue;
    }

    if (ch === '\n') {
      // Two spaces before the line end: a hard break. Else a soft one.
      const hard = / {2,}$/.test(text);
      text = text.replace(/ +$/, '');
      flush();
      if (hard) out.push({ type: 'br' });
      else literal('\n');
      i++;
      while (src[i] === ' ') i++;
      continue;
    }

    if (ch === '`') {
      const run = runLength(src, i, '`');
      const fence = '`'.repeat(run);
      let end = src.indexOf(fence, i + run);
      // The closing run must be exactly as long.
      while (end >= 0 && (src[end + run] === '`' || src[end - 1] === '`')) {
        const skip = end + runLength(src, end, '`');
        end = src.indexOf(fence, skip);
      }
      if (end >= 0) {
        let code = src.slice(i + run, end).replace(/\n/g, ' ');
        if (/^ .* $/.test(code) && /[^ ]/.test(code)) code = code.slice(1, -1);
        flush();
        out.push({ type: 'code', text: code });
        i = end + run;
        continue;
      }
      text += fence;
      i += run;
      continue;
    }

    if (ch === '<') {
      const tail = rest();
      const auto = ANGLE_AUTOLINK.exec(tail);
      if (auto) {
        flush();
        out.push({
          type: 'link',
          href: auto[1],
          children: [{ type: 'text', text: auto[1] }],
        });
        i += auto[0].length;
        continue;
      }
      const email = ANGLE_EMAIL.exec(tail);
      if (email) {
        flush();
        out.push({
          type: 'link',
          href: `mailto:${email[1]}`,
          children: [{ type: 'text', text: email[1] }],
        });
        i += email[0].length;
        continue;
      }
      const html = INLINE_HTML.exec(tail);
      if (html) {
        flush();
        out.push({ type: 'html', raw: html[0] });
        i += html[0].length;
        continue;
      }
      text += ch;
      i++;
      continue;
    }

    if (ch === '[' || (ch === '!' && src[i + 1] === '[')) {
      const image = ch === '!';
      const open = image ? i + 1 : i;
      const close = image || !inLink ? closingBracket(src, open) : -1;
      if (close >= 0) {
        const label = src.slice(open + 1, close);
        let target: { href: string; title?: string; end: number } | undefined;
        if (src[close + 1] === '(') target = linkTail(src, close + 1);
        if (!target) {
          // Reference: [text][label], [label][] or [label].
          let name = label;
          let end = close + 1;
          if (src[close + 1] === '[') {
            const refClose = src.indexOf(']', close + 2);
            if (refClose >= 0) {
              const ref = src.slice(close + 2, refClose);
              if (ref.trim()) name = ref;
              end = refClose + 1;
            }
          }
          const definition = definitions[normalizeLabel(name)];
          if (definition) target = { ...definition, end };
        }
        if (target) {
          flush();
          if (image) {
            out.push({
              type: 'image',
              src: target.href,
              alt: markdownText(nested(label)),
              ...(target.title !== undefined ? { title: target.title } : {}),
            });
          } else {
            out.push({
              type: 'link',
              href: target.href,
              ...(target.title !== undefined ? { title: target.title } : {}),
              children: nested(label, true),
            });
          }
          i = target.end;
          continue;
        }
      }
      text += ch;
      i++;
      continue;
    }

    if (ch === '*' || ch === '_' || ch === '~') {
      const run = runLength(src, i, ch);
      const before = i > 0 ? src[i - 1] : undefined;
      const after = src[i + run];
      const opens =
        after !== undefined &&
        !/\s/.test(after) &&
        (ch !== '_' || before === undefined || !ALPHANUMERIC.test(before));
      let done = false;
      if (opens) {
        const lengths =
          ch === '~'
            ? run >= 2
              ? [2]
              : [1]
            : run >= 3
              ? [3, 2, 1]
              : run === 2
                ? [2, 1]
                : [1];
        for (const length of lengths) {
          const closer = emphasisCloser(src, i + run, ch, length);
          if (!closer) continue;
          // The opener is the last `length` characters of its run, the
          // closer the last `length` of its own.
          const innerEnd = closer.at + closer.run - length;
          const inner = src.slice(i + run, innerEnd);
          if (!inner.trim()) continue;
          if (run > length) text += ch.repeat(run - length);
          flush();
          const children = nested(inner);
          if (ch === '~') out.push({ type: 'del', children });
          else if (length === 3)
            out.push({ type: 'em', children: [{ type: 'strong', children }] });
          else out.push({ type: length === 2 ? 'strong' : 'em', children });
          i = closer.at + closer.run;
          done = true;
          break;
        }
      }
      if (!done) {
        text += ch.repeat(run);
        i += run;
      }
      continue;
    }

    if (
      !inLink &&
      (ch === 'h' || ch === 'w') &&
      (i === 0 || !ALPHANUMERIC.test(src[i - 1]))
    ) {
      const bare = BARE_URL.exec(rest());
      if (bare) {
        let url = bare[0].replace(/[?!.,:*_~'"]+$/, '');
        // A closing bracket belongs to the URL only when it has its opener.
        while (
          url.endsWith(')') &&
          url.split(')').length > url.split('(').length
        )
          url = url.slice(0, -1);
        if (url.length > (url.startsWith('www.') ? 4 : 8)) {
          flush();
          out.push({
            type: 'link',
            href: url.startsWith('www.') ? `http://${url}` : url,
            children: [{ type: 'text', text: url }],
          });
          i += url.length;
          continue;
        }
      }
    }

    text += ch;
    i++;
  }
  text = text.replace(/ +$/, '');
  flush();
  return out;
}

/** Inline Markdown (one paragraph's text) as nodes. */
export function parseMarkdownInline(source: string): MarkdownInline[] {
  return parseInlines(source, {});
}

// ---------------------------------------------------------------------------
// Blocks
// ---------------------------------------------------------------------------

const FENCE = /^ {0,3}(`{3,}|~{3,})\s*([^`]*?)\s*$/;
const ATX = /^ {0,3}(#{1,6})(?:[ \t]+(.*?))?(?:[ \t]+#+)?[ \t]*$/;
const HR = /^ {0,3}([-*_])(?:[ \t]*\1){2,}[ \t]*$/;
const QUOTE = /^ {0,3}>/;
const LIST_ITEM = /^( {0,3})([-*+]|\d{1,9}[.)])( +|$)/;
const SETEXT = /^ {0,3}(=+|-+)[ \t]*$/;
const TABLE_RULE =
  /^ {0,3}\|?[ \t]*:?-+:?[ \t]*(?:\|[ \t]*:?-+:?[ \t]*)*\|?[ \t]*$/;
const DEFINITION =
  /^ {0,3}\[((?:[^\]\\]|\\.)+)\]:[ \t]*(?:<([^>\n]*)>|(\S+))(?:[ \t]+(?:"((?:[^"\\]|\\.)*)"|'((?:[^'\\]|\\.)*)'|\(((?:[^)\\]|\\.)*)\)))?[ \t]*$/;
const HTML_BLOCK =
  /^ {0,3}<(?:!--|\/?(?:address|article|aside|blockquote|center|details|dialog|dd|div|dl|dt|fieldset|figcaption|figure|footer|form|h[1-6]|header|hr|iframe|li|main|nav|ol|p|pre|script|section|style|summary|table|tbody|td|tfoot|th|thead|tr|ul|video|audio|img|br)(?:[\s/>]|$))/i;

const isBlank = (line: string) => /^[ \t]*$/.test(line);

/** A table row's cells: split at unescaped pipes outside code spans. */
function tableCells(line: string): string[] {
  const cells: string[] = [];
  let cell = '';
  let code = false;
  const row = line.trim().replace(/^\|/, '');
  for (let i = 0; i < row.length; i++) {
    const ch = row[i];
    if (ch === '\\' && row[i + 1] === '|') {
      cell += '|';
      i++;
    } else if (ch === '`') {
      code = !code;
      cell += ch;
    } else if (ch === '|' && !code) {
      cells.push(cell.trim());
      cell = '';
    } else cell += ch;
  }
  if (cell.trim() || !row.endsWith('|')) cells.push(cell.trim());
  return cells;
}

/** Whether `line` starts a block that ends a paragraph before it. */
function interruptsParagraph(line: string): boolean {
  if (FENCE.test(line) || ATX.test(line) || HR.test(line) || QUOTE.test(line))
    return true;
  if (HTML_BLOCK.test(line)) return true;
  const item = LIST_ITEM.exec(line);
  if (!item) return false;
  // Only a non-empty item, and an ordered one only when it starts at 1.
  if (line.length === item[0].length) return false;
  return /^[-*+]$/.test(item[2]) || /^1[.)]$/.test(item[2]);
}

function parseBlocks(
  lines: string[],
  definitions: Definitions
): MarkdownBlock[] {
  const out: MarkdownBlock[] = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (isBlank(line)) {
      i++;
      continue;
    }

    const fence = FENCE.exec(line);
    if (fence) {
      const marker = fence[1];
      const indent = /^ */.exec(line)![0].length;
      const closing = new RegExp(
        `^ {0,3}${marker[0] === '`' ? '`' : '~'}{${marker.length},}[ \\t]*$`
      );
      const body: string[] = [];
      i++;
      while (i < lines.length && !closing.test(lines[i])) {
        body.push(lines[i].replace(new RegExp(`^ {0,${indent}}`), ''));
        i++;
      }
      i++;
      const lang = unescapeText(fence[2]).split(/\s+/)[0];
      out.push({
        type: 'code',
        text: body.join('\n'),
        ...(lang ? { lang } : {}),
      });
      continue;
    }

    const atx = ATX.exec(line);
    if (atx) {
      out.push({
        type: 'heading',
        depth: atx[1].length,
        children: parseInlines((atx[2] ?? '').trim(), definitions),
      });
      i++;
      continue;
    }

    if (HR.test(line)) {
      out.push({ type: 'hr' });
      i++;
      continue;
    }

    if (QUOTE.test(line)) {
      const body: string[] = [];
      while (i < lines.length) {
        const current = lines[i];
        if (QUOTE.test(current)) body.push(current.replace(/^ {0,3}> ?/, ''));
        else if (
          // A paragraph's lazy continuation.
          !isBlank(current) &&
          body.length > 0 &&
          !isBlank(body[body.length - 1]) &&
          !interruptsParagraph(current)
        )
          body.push(current);
        else break;
        i++;
      }
      out.push({
        type: 'blockquote',
        children: parseBlocks(body, definitions),
      });
      continue;
    }

    const first = LIST_ITEM.exec(line);
    if (first) {
      const ordered = /\d/.test(first[2]);
      const kind = ordered ? first[2].slice(-1) : first[2];
      const sameList = (candidate: string) => {
        const match = LIST_ITEM.exec(candidate);
        if (!match || HR.test(candidate)) return undefined;
        const candidateOrdered = /\d/.test(match[2]);
        if (candidateOrdered !== ordered) return undefined;
        if ((candidateOrdered ? match[2].slice(-1) : match[2]) !== kind)
          return undefined;
        return match;
      };
      const items: MarkdownListItem[] = [];
      let tight = true;
      while (i < lines.length) {
        const match = sameList(lines[i]);
        if (!match) break;
        const spaces = match[3].length;
        const width =
          match[1].length +
          match[2].length +
          (spaces >= 1 && spaces <= 4 ? spaces : 1);
        const body: string[] = [lines[i].slice(width)];
        i++;
        let blankBefore = false;
        while (i < lines.length) {
          const current = lines[i];
          if (isBlank(current)) {
            body.push('');
            blankBefore = true;
            i++;
            continue;
          }
          const indent = /^ */.exec(current)![0].length;
          if (indent >= width) {
            if (blankBefore) tight = false;
            body.push(current.slice(width));
          } else if (
            !blankBefore &&
            !LIST_ITEM.test(current) &&
            !interruptsParagraph(current)
          ) {
            body.push(current.trimStart());
          } else break;
          blankBefore = false;
          i++;
        }
        // Blank lines after the item belong between items, not in it.
        while (body.length > 1 && isBlank(body[body.length - 1])) body.pop();
        if (blankBefore && i < lines.length && sameList(lines[i]))
          tight = false;
        let checked: boolean | undefined;
        const task = /^\[([ xX])\][ \t]+/.exec(body[0]);
        if (task) {
          checked = task[1] !== ' ';
          body[0] = body[0].slice(task[0].length);
        }
        items.push({
          ...(checked !== undefined ? { checked } : {}),
          children: parseBlocks(body, definitions),
        });
      }
      out.push({
        type: 'list',
        ordered,
        start: ordered ? parseInt(first[2], 10) : 1,
        tight,
        items,
      });
      continue;
    }

    if (/^ {4,}\S/.test(line)) {
      const body: string[] = [];
      while (
        i < lines.length &&
        (/^ {4}/.test(lines[i]) || isBlank(lines[i]))
      ) {
        body.push(lines[i].slice(4));
        i++;
      }
      while (body.length && isBlank(body[body.length - 1])) body.pop();
      out.push({ type: 'code', text: body.join('\n') });
      continue;
    }

    if (HTML_BLOCK.test(line)) {
      const body: string[] = [];
      while (i < lines.length && !isBlank(lines[i])) {
        body.push(lines[i]);
        i++;
      }
      out.push({ type: 'html', raw: body.join('\n') });
      continue;
    }

    if (
      line.indexOf('|') >= 0 &&
      i + 1 < lines.length &&
      TABLE_RULE.test(lines[i + 1]) &&
      lines[i + 1].indexOf('-') >= 0
    ) {
      const head = tableCells(line);
      const rule = tableCells(lines[i + 1]);
      if (head.length === rule.length) {
        const align = rule.map((cell): MarkdownAlign => {
          const left = cell.startsWith(':');
          const right = cell.endsWith(':');
          return left && right
            ? 'center'
            : right
              ? 'right'
              : left
                ? 'left'
                : null;
        });
        const rows: MarkdownInline[][][] = [];
        i += 2;
        while (
          i < lines.length &&
          !isBlank(lines[i]) &&
          !interruptsParagraph(lines[i])
        ) {
          const cells = tableCells(lines[i]);
          const row: MarkdownInline[][] = [];
          for (let c = 0; c < head.length; c++)
            row.push(parseInlines(cells[c] ?? '', definitions));
          rows.push(row);
          i++;
        }
        out.push({
          type: 'table',
          align,
          header: head.map(cell => parseInlines(cell, definitions)),
          rows,
        });
        continue;
      }
    }

    // A paragraph, or a setext heading when underlined.
    const body: string[] = [line.trimStart()];
    i++;
    let heading = 0;
    while (i < lines.length) {
      const current = lines[i];
      if (isBlank(current)) break;
      const underline = SETEXT.exec(current);
      if (underline) {
        heading = underline[1][0] === '=' ? 1 : 2;
        i++;
        break;
      }
      if (interruptsParagraph(current)) break;
      body.push(current.trimStart());
      i++;
    }
    const children = parseInlines(body.join('\n').trimEnd(), definitions);
    out.push(
      heading
        ? { type: 'heading', depth: heading, children }
        : { type: 'paragraph', children }
    );
  }
  return out;
}

/** Markdown source as a tree of blocks. */
export function parseMarkdown(source: string): MarkdownBlock[] {
  const all = source.replace(/\r\n?/g, '\n').replace(/\t/g, '    ').split('\n');
  // Link reference definitions are collected first (outside code fences)
  // and leave the text.
  const definitions: Definitions = {};
  const lines: string[] = [];
  let fence: string | undefined;
  for (const line of all) {
    const marker = FENCE.exec(line);
    if (fence) {
      if (
        marker &&
        marker[1][0] === fence[0] &&
        marker[1].length >= fence.length &&
        !marker[2]
      )
        fence = undefined;
    } else if (marker) fence = marker[1];
    else {
      const definition = DEFINITION.exec(line);
      if (definition) {
        const label = normalizeLabel(definition[1]);
        if (!(label in definitions)) {
          const title = definition[4] ?? definition[5] ?? definition[6];
          definitions[label] = {
            href: unescapeText(definition[2] ?? definition[3]),
            ...(title !== undefined ? { title: unescapeText(title) } : {}),
          };
        }
        continue;
      }
    }
    lines.push(line);
  }
  return parseBlocks(lines, definitions);
}
