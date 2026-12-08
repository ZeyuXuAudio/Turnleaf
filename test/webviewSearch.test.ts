import test from 'node:test';
import assert from 'node:assert/strict';
import { projectContent, projectPanel, ProjectView } from '../src/extension/panel';

// The project view's own script, run against stub DOM objects: the Review search box while the user types
// and the extension redraws the view.
const view = (reviewSearch?: string): ProjectView => ({ name: 'Sample project', files: ['main.tex'], state: 'Ready.', writes: true, connected: true, linked: true, rows: [], reviews: {}, activePath: 'main.tex', reviewSearch });
type Box = { value: string; selectionStart: number; selectionEnd: number; dataset: Record<string, string>; matches(selector: string): boolean; closest(): null; hasAttribute(): boolean; focus(): void; setSelectionRange(start: number, end: number): void };
function load() {
  const html = projectPanel(view(), 'sidebar');
  const script = html.slice(html.indexOf('<script nonce="'), html.lastIndexOf('</script>')).replace(/^<script nonce="[^"]+">/, '');
  const posted: any[] = [], listeners: Record<string, ((event: any) => void)[]> = {}, windowListeners: Record<string, ((event: any) => void)[]> = {};
  const state: Record<string, unknown> = {};
  const dom = { box: undefined as unknown as Box, row: { hidden: true }, toggle: { attrs: {} as Record<string, unknown>, dataset: { search: 'toggle' }, disabled: false, setAttribute(k: string, v: unknown) { this.attrs[k] = v; }, focus() { dom.active = this; }, closest(selector: string) { return selector === 'button' ? this : null; } }, active: null as unknown };
  // A render replaces the box and its row with the ones the extension drew.
  const draw = (html: string) => {
    const box: Box = { value: /data-review-search value="([^"]*)"/.exec(html)?.[1] ?? '', selectionStart: 0, selectionEnd: 0, dataset: {}, matches: selector => selector === '[data-review-search]', closest: () => null, hasAttribute: () => false,
      focus() { dom.active = box; }, setSelectionRange(start, end) { box.selectionStart = start; box.selectionEnd = end; } };
    dom.box = box; dom.row = { hidden: / role="search" hidden>/.test(html) }; dom.active = null;
  };
  draw(html);
  const project = { set innerHTML(value: string) { draw(value); }, get innerHTML() { return ''; } };
  const document = {
    addEventListener: (type: string, fn: (event: any) => void) => { (listeners[type] ??= []).push(fn); },
    querySelectorAll: () => [], getElementById: (id: string) => id === 'project' ? project : null,
    querySelector: (selector: string) => selector === '[data-review-search]' ? dom.box : selector === '.search-row' ? dom.row : selector === '[data-search="toggle"]' ? dom.toggle : null,
    body: { classList: { contains: () => false } }, hasFocus: () => true, get activeElement() { return dom.active; },
  };
  const window = { addEventListener: (type: string, fn: (event: any) => void) => { (windowListeners[type] ??= []).push(fn); }, scrollY: 0, scrollTo() {} };
  const api = { getState: () => state, setState() {}, postMessage: (message: unknown) => posted.push(message) };
  new Function('acquireVsCodeApi', 'document', 'window', 'CSS', script)(() => api, document, window, { escape: (value: string) => value });
  posted.length = 0;
  const fire = (type: string, event: unknown) => (listeners[type] ?? []).forEach(fn => fn(event));
  return {
    dom, state, tick: (ms: number) => new Promise(resolve => setTimeout(resolve, ms)),
    searches: () => posted.filter(m => m.command === 'setReviewSearch').map(m => m.value),
    type(value: string) { dom.box.focus(); dom.box.value = value; dom.box.selectionStart = dom.box.selectionEnd = value.length; fire('input', { target: dom.box }); },
    key(key: string) { fire('keydown', { key, target: dom.box, preventDefault() {} }); },
    click(b: any) { fire('click', { target: { closest: (selector: string) => selector === 'button' ? b : null }, detail: 1, preventDefault() {} }); },
    render: (search?: string) => (windowListeners.message ?? []).forEach(fn => fn({ data: { type: 'render', html: projectContent(view(search), 'sidebar') } })),
  };
}

test('the Review search sends what was typed once typing stops, and a redraw keeps the text, caret and focus', async () => {
  const v = load();
  assert.equal(v.dom.row.hidden, true, 'Closed without a search');
  v.click(v.dom.toggle);
  assert.equal(v.dom.row.hidden, false, 'Its icon opens the box'); assert.equal(v.dom.active, v.dom.box, 'and puts the caret in it');
  v.type('col');
  v.render(); // An update drawn before the text was sent.
  assert.equal(v.dom.box.value, 'col', 'Text not yet sent stays in the box'); assert.equal(v.dom.active, v.dom.box); assert.equal(v.dom.box.selectionStart, 3);
  assert.equal(v.dom.row.hidden, false);
  assert.deepEqual(v.searches(), [], 'Nothing is sent while typing');
  await v.tick(200);
  assert.deepEqual(v.searches(), ['col'], 'Sent 150 ms after typing stops');
  v.render('co');
  assert.equal(v.dom.box.value, 'col', 'An older search drawn after the send does not replace the text');
  v.render('col'); v.render();
  assert.equal(v.dom.box.value, '', 'Once the extension drew the text sent, its own text is shown (here: cleared, as after linking another project)');
  v.type('colour'); v.key('Enter');
  assert.deepEqual(v.searches(), ['col', 'colour'], 'Enter sends at once'); await v.tick(200);
  assert.deepEqual(v.searches(), ['col', 'colour'], 'and only once');
  v.render('colour');
  v.key('Escape');
  assert.equal(v.dom.box.value, ''); assert.deepEqual(v.searches().at(-1), '', 'Escape clears the search at once');
  assert.equal(v.dom.row.hidden, false, 'The box stays open after clearing');
  v.render(''); v.key('Escape');
  assert.equal(v.dom.row.hidden, true, 'Escape in an empty box closes it'); assert.equal(v.dom.active, v.dom.toggle, 'and returns to its icon');
  v.click(v.dom.toggle); v.type('table'); await v.tick(200); v.render('table');
  v.click(v.dom.toggle);
  assert.equal(v.dom.row.hidden, true); assert.deepEqual(v.searches().at(-1), '', 'Closing the box clears the search');
});
