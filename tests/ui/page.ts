/**
 * A small stand-in for the browser, so tests can look at the real screens and use them.
 * It knows elements, attributes, events and the focus, but no layout. The clock and the frame rate are set by the test.
 */
import { h, render } from 'preact';
import { vi } from 'vitest';
import type { GameState } from '../../src/engine/types.ts';
import { createStore } from '../../src/store/store.ts';
import type { SaveStorage } from '../../src/store/storage.ts';
import type { Settings, Store } from '../../src/store/types.ts';

type Listener = (event: FakeEvent) => void;

export class FakeEvent {
  type: string;
  target: FakeNode | null = null;
  currentTarget: FakeNode | null = null;
  timeStamp = performance.now();
  defaultPrevented = false;
  stopped = false;
  [more: string]: unknown;
  constructor(type: string, more: object = {}) { this.type = type; Object.assign(this, more); }
  preventDefault() { this.defaultPrevented = true; }
  stopPropagation() { this.stopped = true; }
}

class FakeNode {
  parentNode: FakeNode | null = null;
  childNodes: FakeNode[] = [];
  listeners = new Map<string, Set<Listener>>();
  data = '';
  nodeType = 1;
  get firstChild(): FakeNode | null { return this.childNodes[0] ?? null; }
  get children() { return this.childNodes.filter((node) => node instanceof FakeElement); }
  get nextSibling(): FakeNode | null { const all = this.parentNode?.childNodes ?? []; return all[all.indexOf(this) + 1] ?? null; }
  insertBefore(node: FakeNode, before: FakeNode | null) {
    node.remove();
    const at = before ? this.childNodes.indexOf(before) : -1;
    this.childNodes.splice(at < 0 ? this.childNodes.length : at, 0, node);
    node.parentNode = this;
    return node;
  }
  appendChild(node: FakeNode) { return this.insertBefore(node, null); }
  removeChild(node: FakeNode) { node.remove(); return node; }
  remove() {
    if (!this.parentNode) return;
    this.parentNode.childNodes.splice(this.parentNode.childNodes.indexOf(this), 1);
    this.parentNode = null;
  }
  contains(node: FakeNode | null): boolean { return !!node && (node === this || this.contains(node.parentNode)); }
  addEventListener(type: string, listener: Listener) { this.listeners.set(type, (this.listeners.get(type) ?? new Set()).add(listener)); }
  removeEventListener(type: string, listener: Listener) { this.listeners.get(type)?.delete(listener); }
  dispatchEvent(event: FakeEvent) {
    event.target ??= this;
    event.currentTarget = this;
    for (const listener of [...this.listeners.get(event.type) ?? []]) listener.call(this, event);
    const next = this.parentNode ?? (this.nodeType === 9 ? page.window : null);
    if (!event.stopped && next) next.dispatchEvent(event);
    return !event.defaultPrevented;
  }
  /** Every element inside, in the order of the page. */
  all(): FakeElement[] { return this.childNodes.flatMap((node) => (node instanceof FakeElement ? [node, ...node.all()] : [])); }
  get textContent(): string { return this.nodeType === 3 ? this.data : this.childNodes.map((node) => node.textContent).join(''); }
}

export class FakeElement extends FakeNode {
  localName: string;
  namespaceURI: string;
  attributes: { name: string; value: string }[] = [];
  style: Record<string, unknown> = { setProperty(name: string, value: string) { (this as unknown as Record<string, string>)[name] = value; } };
  dataset: Record<string, string> = {};
  scrollLeft = 0; scrollTop = 0; scrollWidth = 0; scrollHeight = 0; clientWidth = 0; clientHeight = 0;
  // Preact looks for these to find the names of events.
  onclick = null; onkeydown = null; onpointerdown = null; onchange = null; oninput = null; onscroll = null; oncancel = null;
  constructor(name: string, namespace: string) { super(); this.localName = name; this.namespaceURI = namespace; }
  get tagName() { return this.localName.toUpperCase(); }
  setAttribute(name: string, value: unknown) {
    this.removeAttribute(name);
    this.attributes.push({ name: name.toLowerCase(), value: String(value) });
  }
  removeAttribute(name: string) { this.attributes = this.attributes.filter((one) => one.name !== name.toLowerCase()); }
  getAttribute(name: string) { return this.attributes.find((one) => one.name === name.toLowerCase())?.value ?? null; }
  /** For a tag, a class, or an attribute with a value. */
  querySelector(what: string): FakeElement | null { return this.all().find((element) => element.matches(what)) ?? null; }
  querySelectorAll(what: string): FakeElement[] { return this.all().filter((element) => element.matches(what)); }
  matches(what: string): boolean {
    const [, attribute, value] = what.match(/^\[([\w-]+)="(.*)"\]$/) ?? [];
    if (attribute) return this.getAttribute(attribute) === value;
    return what.startsWith('.') ? (this.getAttribute('class') ?? '').split(' ').includes(what.slice(1)) : this.localName === what;
  }
  focus() { page.document.activeElement = this; }
  get checked() { return this.getAttribute('checked') !== null; }
  set checked(on: boolean) { if (on) this.setAttribute('checked', ''); else this.removeAttribute('checked'); }
}

class FakeText extends FakeNode {
  override nodeType = 3;
  constructor(text: string) { super(); this.data = text; }
}

class FakeDocument extends FakeNode {
  override nodeType = 9;
  title = '';
  hidden = false;
  body = new FakeElement('body', '');
  documentElement = new FakeElement('html', '');
  focused: FakeElement | null = null;
  constructor() { super(); this.appendChild(this.documentElement); this.documentElement.appendChild(this.body); }
  createElement(name: string) { return new FakeElement(name, 'http://www.w3.org/1999/xhtml'); }
  createElementNS(namespace: string, name: string) { return new FakeElement(name, namespace); }
  createTextNode(text: string) { return new FakeText(text); }
  /** What has the focus is gone when it is removed, as in a browser. */
  get activeElement(): FakeElement { return this.focused && this.body.contains(this.focused) ? this.focused : this.body; }
  set activeElement(element: FakeElement) { this.focused = element; }
}

const page = { document: new FakeDocument(), window: new FakeNode(), frame: 16 };

export interface Page {
  store: Store;
  document: FakeDocument;
  /** Lets time pass. */
  wait(ms?: number): Promise<void>;
  elements(): FakeElement[];
  /** Everything a player can read or hear: texts, labels, titles. */
  words(): string;
  /** The whole page as text, for comparing. */
  html(): string;
  /** The buttons that are in reach: with a window open, only those in it. */
  buttons(): FakeElement[];
  button(text: string | RegExp): FakeElement;
  press(what: string | RegExp | FakeElement): Promise<void>;
  cell(key: string): FakeElement;
  /** A key, on whatever has the focus. Enter and Space press a button, as in a browser. */
  key(key: string, code?: string): Promise<void>;
  /** Moves the focus with the Tab key until it is on this. */
  tabTo(what: string | RegExp | FakeElement): Promise<void>;
  /** A finger goes down. No release follows. */
  touch(what: string | RegExp): void;
  hide(hidden: boolean): Promise<void>;
  close(): Promise<void>;
}

const OWN_WORDS = ['aria-label', 'title', 'alt', 'placeholder', 'aria-description'];
const isOff = (element: FakeElement) => element.getAttribute('aria-disabled') === 'true' || element.getAttribute('disabled') !== null;

/** Opens the whole game with a sample state, a storage, or nothing. "frame" is the time between two frames. */
export async function openPage({ start = null, storage = null, settings = {}, frame = 16, playing = !!start }: {
  start?: GameState | null; storage?: SaveStorage | null; settings?: Partial<Settings>; frame?: number; playing?: boolean;
} = {}): Promise<Page> {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'performance'] });
  page.document = new FakeDocument();
  page.window = new FakeNode();
  vi.stubGlobal('document', page.document);
  vi.stubGlobal('window', page.window);
  vi.stubGlobal('requestAnimationFrame', (draw: (now: number) => void) => setTimeout(() => draw(performance.now()), frame));
  vi.stubGlobal('cancelAnimationFrame', (id: ReturnType<typeof setTimeout>) => clearTimeout(id));
  const [{ App }, { GameProvider }, { StyleProvider }] = await Promise.all([import('../../src/ui/App.tsx'), import('../../src/ui/game.tsx'), import('../../src/ui/styles/index.tsx')]);
  const store = createStore({ start, storage });
  store.changeSettings({ language: 'en', sound: false, hints: false, ...settings });
  const { body } = page.document;
  const root = body as unknown as Element;
  render(h(StyleProvider, { id: 'glass', children: h(GameProvider, { store, children: h(App, { playing }) }) }), root);

  const wait = async (ms = 60) => { await vi.advanceTimersByTimeAsync(ms); };
  const elements = () => body.all();
  /** Under an open window nothing can be reached. */
  const reachable = () => (elements().filter(({ localName }) => localName === 'dialog').at(-1) ?? body).all();
  const buttons = () => reachable().filter((element) => element.localName === 'button' || element.getAttribute('role') === 'button');
  const nameOf = (element: FakeElement) => element.getAttribute('aria-label') ?? element.textContent;
  const fits = (element: FakeElement, text: string | RegExp) => (typeof text === 'string' ? nameOf(element).trim().startsWith(text) : text.test(nameOf(element)));
  const button = (text: string | RegExp) => {
    const found = buttons().find((element) => fits(element, text));
    if (!found) throw new Error(`No button ${text}. There are: ${buttons().map(nameOf).join(' | ')}`);
    return found;
  };
  const html = (node: FakeNode = body): string => (node instanceof FakeElement
    ? `<${node.localName}${node.attributes.map(({ name, value }) => ` ${name}="${value}"`).join('')} ${JSON.stringify(node.style)}>${node.childNodes.map(html).join('')}</>`
    : node.data);
  await wait();
  const self: Page = {
    store, document: page.document, wait, elements, buttons, button, html: () => html(),
    words: () => elements().flatMap((element) => [
      ...OWN_WORDS.map((name) => element.getAttribute(name)), ...element.childNodes.filter(({ nodeType }) => nodeType === 3).map(({ data }) => data),
    ]).filter(Boolean).join('\n'),
    async press(what) {
      const element = what instanceof FakeElement ? what : button(what);
      element.dispatchEvent(new FakeEvent('click'));
      await wait();
    },
    cell(key) {
      const found = elements().find((element) => element.getAttribute('data-cell') === key);
      if (!found) throw new Error(`No place ${key}`);
      return found;
    },
    async key(key, code = key) {
      const target = page.document.activeElement;
      const goesOn = target.dispatchEvent(new FakeEvent('keydown', { key, code, repeat: false, ctrlKey: false, metaKey: false, altKey: false }));
      if (goesOn && (key === 'Enter' || key === ' ') && target.localName === 'button') target.dispatchEvent(new FakeEvent('click'));
      if (goesOn && key === 'Escape') elements().filter(({ localName }) => localName === 'dialog').at(-1)?.dispatchEvent(new FakeEvent('cancel'));
      await wait();
    },
    async tabTo(what) {
      const element = what instanceof FakeElement ? what : button(what);
      const stops = element.getAttribute('tabindex') !== '-1' && (element.getAttribute('tabindex') !== null || ['button', 'input'].includes(element.localName));
      if (!stops || !reachable().includes(element)) throw new Error(`The Tab key does not reach ${nameOf(element)}`);
      element.focus();
      await wait();
    },
    touch: (what) => { button(what).dispatchEvent(new FakeEvent('pointerdown', { pointerType: 'touch' })); },
    async hide(hidden) {
      page.document.hidden = hidden;
      page.document.dispatchEvent(new FakeEvent('visibilitychange'));
      await wait();
    },
    async close() {
      render(null, root);
      await wait();
      vi.useRealTimers();
      vi.unstubAllGlobals();
    },
  };
  return self;
}

/** Every button that cannot be used, but does not say why. */
export const withoutReason = (page: Page) => page.buttons().filter((button) => isOff(button) && !button.all().some((one) => (one.localName === 'small' || one.matches('.signs')) && one.textContent.trim() !== ''))
  .map(({ textContent }) => textContent);
export const canPress = (button: FakeElement) => !isOff(button);
