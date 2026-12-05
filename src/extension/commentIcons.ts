import { ReviewRow, textGone } from '../core/review';

/**
 * Where comment markers go while word wrap is on (`turnleaf.commentMarkers`).
 * - `inline`: an icon right after each comment's highlighted text, as an inlay hint, which word
 *   wrap counts; the editor runs its command on Cmd-click (Ctrl-click). A native thread exists
 *   only while its comment is open.
 * - `belowParagraph`: a gutter marker on the blank line under the commented line.
 * - `commentedLine`: a gutter marker on the line where the comment ends; Cursor repeats it on
 *   every wrapped row of that line.
 */
export type CommentMarkers = 'inline' | 'belowParagraph' | 'commentedLine';
export const commentMarkerChoices: readonly CommentMarkers[] = ['inline', 'belowParagraph', 'commentedLine'];

export function commentMarkers(value: unknown): CommentMarkers {
  return commentMarkerChoices.includes(value as CommentMarkers) ? value as CommentMarkers : 'inline';
}

/**
 * The icon's text. Inlay hint labels are plain text: they show neither `$(comment)` nor the
 * outline marker font of the product icon theme, so a speech bubble character stands in.
 */
export const COMMENT_GLYPH = '💬';

/**
 * How the icons are drawn. Inlay hints hidden by `editor.inlayHints.enabled` would hide the
 * icons with them, so those editors get a mark after the highlight, which cannot be clicked.
 */
export function drawnCommentIcon(inlayHintsEnabled: unknown): 'inlayHint' | 'mark' {
  return inlayHintsEnabled === 'off' || inlayHintsEnabled === 'offUnlessPressed' ? 'mark' : 'inlayHint';
}

/**
 * Whether the editor draws an icon whole. It adds up the inlay hint text of a line in order and
 * cuts or skips what passes `editor.inlayHints.maximumLength` (default 43; 0 means no limit), so a
 * long suggested deletion shown as an inlay hint earlier on the line can hide the icon. `before`:
 * the length of the inlay hint text before the icon on its line.
 */
export function iconFits(before: number, maximumLength: unknown): boolean {
  const limit = typeof maximumLength === 'number' ? maximumLength : 43;
  return limit <= 0 || before + COMMENT_GLYPH.length <= limit;
}

/** An inlay hint's text length as the editor counts it against the line's limit (UTF-16 units). */
export function inlayHintLength(hint: { label: string | ReadonlyArray<{ value: string }> }): number {
  return typeof hint.label === 'string' ? hint.label.length : hint.label.reduce((n, part) => n + part.value.length, 0);
}

/**
 * Right after the end of a comment's highlighted text, as an offset in the local text. None for a
 * comment without highlighted text (deleted, or with no place): it keeps its gutter marker.
 */
export function commentIconOffset(row: Pick<ReviewRow, 'line' | 'anchor'>): number | undefined {
  if (!row.line || textGone(row.anchor.label)) return undefined;
  const ends = row.anchor.ranges.filter(r => r.length > 0).map(r => r.pos + r.length);
  return ends.length ? Math.max(...ends) : undefined;
}

/**
 * One icon per comment shown in the editor, in the order of `rows`. `shown` is the same test the
 * highlights use (author filter and Review chips); with Highlights off there are no icons.
 */
export function commentIcons<R extends Pick<ReviewRow, 'line' | 'anchor' | 'thread'>>(rows: readonly R[], highlights: boolean, shown: (row: R) => boolean): Array<{ row: R; offset: number }> {
  if (!highlights) return [];
  return rows.filter(shown).flatMap(row => {
    const offset = commentIconOffset(row);
    return offset === undefined ? [] : [{ row, offset }];
  });
}
