import test from 'node:test';
import assert from 'node:assert/strict';
import { projectContent, projectPanel, ProjectView } from '../src/extension/panel';

// The project view's own script, run against stub DOM objects: the Review search box while the user types
// and the extension redraws the view.
const view = (reviewSearch?: string, extra: Partial<ProjectView> = {}): ProjectView => ({ name: 'Sample project', files: ['main.tex'], state: 'Ready.', writes: true, connected: true, linked: true, rows: [], reviews: {}, activePath: 'main.tex', projectId: 'p1', reviewSearch, ...extra });
type Field = { value: string; defaultValue: string; selectionStart: number; selectionEnd: number; dataset: Record<string, string>; matches(selector: string): boolean; closest(): null; hasAttribute(): boolean; focus(): void; setSelectionRange(start: number, end: number): void; setCustomValidity(): void };
function load(first: ProjectView = view()) {
  const html = projectPanel(first, 'sidebar');
  const script = html.slice(html.indexOf('<script nonce="'), html.lastIndexOf('</script>')).replace(/^<script nonce="[^"]+">/, '');
  const posted: any[] = [], listeners: Record<string, ((event: any) => void)[]> = {}, windowListeners: Record<string, ((event: any) => void)[]> = {};
  const state: Record<string, unknown> = {}, classes = new Set<string>();
  const button = (search: string) => ({ attrs: {} as Record<string, unknown>, dataset: { search }, disabled: false, isConnected: true, setAttribute(k: string, v: unknown) { this.attrs[k] = v; }, focus() { dom.active = this; }, closest(selector: string) { return selector === 'button' ? this : null; }, hasAttribute: () => false });
  const dom = { box: undefined as unknown as Field, replies: [] as Field[], row: { hidden: true }, toggle: button('toggle'), clear: button('clear'), active: null as unknown, draws: 0 };
  const field = (value: string, dataset: Record<string, string>, selector: string, inRow: boolean): Field => {
    const f: Field = { value, defaultValue: value, selectionStart: 0, selectionEnd: 0, dataset, matches: s => s === selector, closest: () => null, hasAttribute: () => false,
      // As in a browser, a box inside a hidden row cannot take focus.
      focus() { if (!inRow || !dom.row.hidden) dom.active = f; }, setSelectionRange(start, end) { f.selectionStart = start; f.selectionEnd = end; }, setCustomValidity() {} };
    return f;
  };
  // A render replaces the box, its row and the reply boxes with the ones the extension drew.
  const draw = (html: string) => {
    dom.draws++;
    dom.box = field(/data-review-search[^>]*? value="([^"]*)"/.exec(html)?.[1] ?? '', { project: /data-review-search data-project="([^"]*)"/.exec(html)?.[1] ?? '' }, '[data-review-search]', true);
    dom.replies = [...html.matchAll(/<textarea data-reply="([^"]*)"/g)].map(m => field('', { reply: m[1] }, 'textarea[data-reply]', false));
    dom.row = { hidden: / role="search" hidden>/.test(html) }; dom.active = null;
  };
  draw(html);
  const project = { set innerHTML(value: string) { draw(value); }, get innerHTML() { return ''; } };
  const document = {
    addEventListener: (type: string, fn: (event: any) => void) => { (listeners[type] ??= []).push(fn); },
    querySelectorAll: (selector: string) => selector === 'textarea[data-reply]' ? dom.replies : [], getElementById: (id: string) => id === 'project' ? project : null,
    querySelector: (selector: string) => selector === '[data-review-search]' ? dom.box : selector === '.search-row' ? dom.row : selector === '[data-search="toggle"]' ? dom.toggle : selector === '[data-search="clear"]' ? dom.clear
      : dom.replies.find(r => selector === `textarea[data-reply="${r.dataset.reply}"]`) ?? null,
    body: { classList: { contains: (c: string) => classes.has(c), toggle: (c: string, on: boolean) => { if (on) classes.add(c); else classes.delete(c); } } }, hasFocus: () => true, get activeElement() { return dom.active; },
  };
  const window = { addEventListener: (type: string, fn: (event: any) => void) => { (windowListeners[type] ??= []).push(fn); }, scrollY: 0, scrollTo() {} };
  const api = { getState: () => state, setState() {}, postMessage: (message: unknown) => posted.push(message) };
  new Function('acquireVsCodeApi', 'document', 'window', 'CSS', script)(() => api, document, window, { escape: (value: string) => value });
  posted.length = 0;
  const fire = (type: string, event: unknown) => (listeners[type] ?? []).forEach(fn => fn(event));
  return {
    dom, state, classes, posted, fire, tick: (ms: number) => new Promise(resolve => setTimeout(resolve, ms)),
    searches: () => posted.filter(m => m.command === 'setReviewSearch').map(m => m.value),
    type(value: string, isComposing = false) { dom.box.focus(); dom.box.value = value; dom.box.selectionStart = dom.box.selectionEnd = value.length; fire('input', { target: dom.box, isComposing }); },
    key(key: string) { fire('keydown', { key, target: dom.active ?? dom.box, preventDefault() {} }); },
    click(b: any) { fire('click', { target: { closest: (selector: string) => selector === 'button' ? b : null }, detail: 1, preventDefault() {} }); },
    render: (search?: string, extra: Partial<ProjectView> = {}) => (windowListeners.message ?? []).forEach(fn => fn({ data: { type: 'render', html: projectContent(view(search, extra), 'sidebar') } })),
  };
}

test('the Review search sends what was typed once typing stops, and a redraw keeps the text, caret and focus', async () => {
  const v = load();
  assert.equal(v.dom.row.hidden, true, 'Closed without a search');
  v.click(v.dom.toggle);
  assert.equal(v.dom.row.hidden, false, 'Its icon opens the box'); assert.equal(v.dom.active, v.dom.box, 'and puts the caret in it');
  v.type('col');
  v.render(); // An update drawn before the text was sent: its row comes hidden, and the box still takes the focus.
  assert.equal(v.dom.box.value, 'col', 'Text not yet sent stays in the box'); assert.equal(v.dom.active, v.dom.box); assert.equal(v.dom.box.selectionStart, 3);
  assert.equal(v.dom.row.hidden, false);
  assert.ok(v.classes.has('searching'), 'Accept all and Reject all go as soon as the box holds a word');
  assert.deepEqual(v.searches(), [], 'Nothing is sent while typing');
  await v.tick(200);
  assert.deepEqual(v.searches(), ['col'], 'Sent 150 ms after typing stops');
  v.render('co');
  assert.equal(v.dom.box.value, 'col', 'An older search drawn after the send does not replace the text');
  v.render('col'); v.render();
  assert.equal(v.dom.box.value, '', 'Once the extension drew the text sent, its own text is shown (here: cleared, as from the other view)');
  assert.ok(!v.classes.has('searching'));
  v.type('colour'); v.key('Enter');
  assert.deepEqual(v.searches(), ['col', 'colour'], 'Enter sends at once'); await v.tick(200);
  assert.deepEqual(v.searches(), ['col', 'colour'], 'and only once');
  v.render('colour');
  v.key('Enter');
  assert.deepEqual(v.searches(), ['col', 'colour'], 'Enter on the text the extension drew sends nothing, since nothing would confirm it');
  v.render('table');
  assert.equal(v.dom.box.value, 'table', 'so a search typed in the other view still replaces it');
  v.key('Escape');
  assert.equal(v.dom.box.value, ''); assert.deepEqual(v.searches().at(-1), '', 'Escape clears the search at once');
  v.render('');
  assert.equal(v.dom.row.hidden, false, 'The box stays open after clearing'); assert.equal(v.dom.active, v.dom.box, 'and keeps the focus through the redraw');
  v.key('Escape');
  assert.equal(v.dom.row.hidden, true, 'Escape in an empty box closes it'); assert.equal(v.dom.active, v.dom.toggle, 'and returns to its icon');
  v.click(v.dom.toggle); v.type('table'); await v.tick(200); v.render('table');
  v.click(v.dom.toggle);
  assert.equal(v.dom.row.hidden, true); assert.deepEqual(v.searches().at(-1), '', 'Closing the box clears the search');
  v.render('');
  assert.equal(v.dom.active, v.dom.toggle, 'and the redraw that confirms it keeps the focus on the icon');
});

test('the Review search waits for composed text, holds updates while its buttons are pressed, and drops text typed for another project', async () => {
  const v = load();
  v.click(v.dom.toggle);
  v.fire('compositionstart', { target: v.dom.box });
  v.type('に', true);
  const box = v.dom.box, draws = v.dom.draws;
  v.render('');
  await v.tick(200);
  assert.deepEqual(v.searches(), [], 'Nothing is sent while an input method composes');
  assert.equal(v.dom.box, box, 'and an update waits, so the box is not replaced under the composition'); assert.equal(v.dom.draws, draws);
  v.type('日本');
  v.fire('compositionend', { target: v.dom.box });
  assert.equal(v.dom.draws, draws + 1, 'The held update is drawn once the text is composed'); assert.equal(v.dom.box.value, '日本', 'and keeps it');
  await v.tick(200);
  assert.deepEqual(v.searches(), ['日本'], 'The composed text is searched');
  v.render('日本');
  // A press on Clear: an update that arrives meanwhile waits for the release, so the click lands.
  v.fire('pointerdown', { button: 0, target: { closest: (s: string) => s === 'button' ? v.dom.clear : null } });
  v.render('日本 x');
  assert.equal(v.dom.box.value, '日本', 'Held while Clear is pressed');
  v.fire('pointerup', {}); await v.tick(10);
  assert.equal(v.dom.box.value, '日本 x', 'Drawn after the release');
  assert.ok(!v.posted.some(m => m.type === 'press' || m.type === 'release'), 'The search buttons are not reported as presses to the extension');
  v.click(v.dom.clear);
  assert.equal(v.dom.box.value, ''); assert.deepEqual(v.searches().at(-1), '');
  v.render('');
  v.type('beta');
  v.render(undefined, { projectId: 'p2' });
  await v.tick(200);
  assert.equal(v.dom.box.value, '', 'After another project is linked, text typed for the one before is dropped');
  assert.deepEqual(v.searches().at(-1), '', 'and never sent');
  v.type('gamma'); await v.tick(200);
  assert.deepEqual(v.posted.at(-1), { command: 'setReviewSearch', value: 'gamma', project: 'p2' }, 'A search names the project it was typed for');
});

test('an unsent reply survives while the search leaves its card out of the list', () => {
  const thread = (id: string, text: string) => ({ path: 'main.tex', docId: 'd', line: 1, excerpt: '', thread: { id, resolved: false, messages: [{ id: 'm' + id, author: 'Named Reviewer', text }] }, anchor: { label: 'unchanged', ranges: [] } }) as any;
  const rows = [thread('t1', 'Colour scale'), thread('t2', 'Table width')], extra = { rows, selectedThread: 't1' };
  const v = load(view(undefined, extra));
  assert.equal(v.dom.replies.length, 1, 'The selected card has a reply box');
  v.dom.replies[0].value = 'Half a reply';
  v.render('table', extra);
  assert.equal(v.dom.replies.length, 0, 'The search leaves the card out');
  v.render(undefined, extra);
  assert.equal(v.dom.replies[0].value, 'Half a reply', 'and the reply is back with the card');
  v.dom.replies[0].value = '';
  v.render('table', extra); v.render(undefined, extra);
  assert.equal(v.dom.replies[0].value, '', 'A reply emptied by the user stays empty');
});
