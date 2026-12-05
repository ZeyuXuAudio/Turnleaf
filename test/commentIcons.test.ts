import test from 'node:test';
import assert from 'node:assert/strict';
import type { Inspection } from '../src/core/models';
import { reviewRows, ReviewRow } from '../src/core/review';
import { COMMENT_GLYPH, commentIconOffset, commentIcons, commentMarkers, drawnCommentIcon, iconFits, inlayHintLength } from '../src/extension/commentIcons';
import { deletionPreview, struckThrough } from '../src/extension/deletionDisplay';
import { matchesThreadFilter, reviewFilterDefault } from '../src/extension/panel';

// An abstract written one sentence per line, with no blank lines between them.
const abstract = [
  '\\begin{abstract}',
  'To achieve an immersive auditory experience in virtual environments, we require acoustic modeling.',
  'In this paper, we introduce Versa, a reciprocity-based approach. Due to the limited number of emitters, obtaining data is challenging.',
  'Experimental results show that Versa could sufficiently improve RIR estimation performance.',
  '\\end{abstract}',
].join('\n');
const quoted = { first: 'To achieve an immersive auditory experience in virtual environments', we: 'In this paper, we introduce Versa', limited: 'Due to the limited number of emitters, obtaining data is challenging.', resolved: 'could sufficiently improve' };
const comment = (id: keyof typeof quoted) => ({ threadId: id, ranges: [{ pos: abstract.indexOf(quoted[id]), length: quoted[id].length }], state: 'placed' as const });
const inspection: Inspection = { projectId: 'p', projectName: 'P', fetchedAt: '', missingFiles: [], unassignedThreadCount: 0,
  threads: Object.fromEntries(Object.keys(quoted).map(id => [id, { id, resolved: id === 'resolved', messages: [{ id: `m-${id}`, author: 'Reviewer', text: `About ${id}.` }] }])),
  docs: [{ path: 'main.tex', docId: 'd', otType: 'sharejs-text-ot', version: 1, text: abstract, changes: [], diagnostics: [], comments: (Object.keys(quoted) as Array<keyof typeof quoted>).map(comment) }] };
const rows = (local = abstract) => reviewRows(inspection, { schema: 1, anchors: {} }, { 'main.tex': local });
// The Review chips as the editor applies them, with no comment waiting for Send.
const chips = (filter = reviewFilterDefault) => (row: ReviewRow) => matchesThreadFilter(row.thread.resolved, false, filter);
const ids = (icons: Array<{ row: ReviewRow }>) => icons.map(icon => icon.row.thread.id).sort();
const place = (text: string, offset: number) => { const before = text.slice(0, offset).split('\n'); return { line: before.length, column: before.at(-1)!.length }; };

test('comment markers default to the icon in the text', () => {
  assert.equal(commentMarkers(undefined), 'inline');
  assert.equal(commentMarkers('ghost'), 'inline');
  assert.equal(commentMarkers('belowParagraph'), 'belowParagraph');
  assert.equal(commentMarkers('commentedLine'), 'commentedLine');
});

test('each comment in an abstract without blank lines gets one icon, right after its highlighted text', () => {
  const icons = commentIcons(rows(), true, chips({ ...reviewFilterDefault, resolved: true })).sort((a, b) => a.offset - b.offset);
  assert.deepEqual(icons.map(icon => icon.row.thread.id), ['first', 'we', 'limited', 'resolved']);
  for (const { row, offset } of icons) {
    const id = row.thread.id as keyof typeof quoted;
    assert.equal(offset, abstract.indexOf(quoted[id]) + quoted[id].length, `${id} ends where its text ends`);
    assert.equal(abstract.slice(offset - quoted[id].length, offset), quoted[id]);
  }
  // Two comments on line 3 get two icons on that line, each at its own range end.
  const line3 = icons.filter(({ offset }) => place(abstract, offset).line === 3);
  assert.deepEqual(line3.map(({ row, offset }) => [row.thread.id, place(abstract, offset).column]), [['we', quoted.we.length], ['limited', abstract.split('\n')[2].length]]);
});

test('typing inside the commented text keeps the icon at the end of the range', () => {
  const insertAt = abstract.indexOf('introduce'), local = abstract.slice(0, insertAt) + 'first ' + abstract.slice(insertAt);
  const icon = commentIcons(rows(local), true, chips()).find(icon => icon.row.thread.id === 'we')!;
  assert.equal(local.slice(0, icon.offset).endsWith('we first introduce Versa'), true);
  assert.equal(icon.offset, abstract.indexOf(quoted.we) + quoted.we.length + 'first '.length);
});

test('comments hidden by the Review chips or by the Highlights switch get no icon', () => {
  assert.deepEqual(ids(commentIcons(rows(), true, chips())), ['first', 'limited', 'we'], 'Resolved is off by default');
  assert.deepEqual(ids(commentIcons(rows(), true, chips({ ...reviewFilterDefault, open: false, resolved: true }))), ['resolved']);
  assert.deepEqual(commentIcons(rows(), false, chips({ ...reviewFilterDefault, resolved: true })), [], 'Highlights off shows no icons');
});

test('a comment without highlighted text keeps its gutter marker instead of an icon', () => {
  const [row] = rows();
  assert.equal(commentIconOffset({ ...row, anchor: { ...row.anchor, label: 'anchor removed' } }), undefined, 'Text deleted on Overleaf');
  assert.equal(commentIconOffset({ ...row, anchor: { ...row.anchor, label: 'deleted locally' } }), undefined, 'Text deleted locally');
  assert.equal(commentIconOffset({ ...row, line: 0 }), undefined, 'No place in the file');
  assert.equal(commentIconOffset({ ...row, anchor: { ...row.anchor, ranges: [{ pos: 12, length: 0 }] } }), undefined, 'An empty range');
  assert.equal(commentIconOffset({ ...row, anchor: { ...row.anchor, ranges: [{ pos: 30, length: 4 }, { pos: 10, length: 5 }] } }), 34, 'A split range ends at its last part');
});

test('with inlay hints off, the icon is a mark after the highlight', () => {
  assert.equal(drawnCommentIcon('on'), 'inlayHint');
  assert.equal(drawnCommentIcon(undefined), 'inlayHint');
  assert.equal(drawnCommentIcon('onUnlessPressed'), 'inlayHint');
  assert.equal(drawnCommentIcon('off'), 'mark');
  assert.equal(drawnCommentIcon('offUnlessPressed'), 'mark');
  assert.equal([...COMMENT_GLYPH].length, 1, 'One character, so word wrap counts little');
});

test('an icon the editor would cut for the line\'s inlay hint limit becomes a mark', () => {
  // The editor adds up a line's inlay hint text and cuts what passes the limit (43 by default).
  const deletion = (text: string) => ({ label: struckThrough(deletionPreview(text)) });
  const short = inlayHintLength(deletion('old')), long = inlayHintLength(deletion('a deletion of twenty-two'));
  assert.equal(long > 43, true, 'A struck-through deletion counts twice its characters');
  assert.equal(iconFits(short, 43), true);
  assert.equal(iconFits(long, 43), false, 'A long deletion earlier on the line leaves no room');
  assert.equal(iconFits(41, 43), true, 'The glyph fits exactly');
  assert.equal(iconFits(42, 43), false, 'Half a glyph would be cut');
  assert.equal(iconFits(long, 0), true, '0 means no limit');
  assert.equal(iconFits(long, undefined), false, 'Unset means the default, 43');
  assert.equal(inlayHintLength({ label: [{ value: COMMENT_GLYPH }, { value: 'ab' }] }), COMMENT_GLYPH.length + 2);
});
