// First, so the styles of single screens can change these.
import './ui/fonts.css';
import './ui/base.css';
import { render } from 'preact';
import type { ComponentChildren } from 'preact';
import { problemsInConfig } from '../config/check.ts';
import type { FixtureName } from '../fixtures/index.ts';
import type { GameState } from './engine/types.ts';
import { apart, browserStorage } from './store/storage.ts';
import { createStore } from './store/store.ts';
import { App } from './ui/App.tsx';
import { GameProvider } from './ui/game.tsx';
import { StyleProvider } from './ui/styles/index.tsx';

/**
 * Special addresses for developers:
 * ?fixture lists the sample states, ?fixture=name opens one, ?arena is the test arena, ?lab the style lab, ?lab=designs all figures and rooms.
 * ?playtest is the game with a panel that changes numbers and runs, saved apart from the real game.
 * Their code is only loaded when they are opened.
 */
const asked = new URLSearchParams(location.search);
const show = (what: ComponentChildren) => render(<StyleProvider>{what}</StyleProvider>, document.getElementById('app')!);
/** Sample states are never saved, so they cannot replace a real run. */
const showGame = (sample?: GameState) => show(<GameProvider store={sample ? createStore({ start: sample }) : createStore({ storage: browserStorage() })}><App playing={!!sample} /></GameProvider>);

async function start() {
  const problems = problemsInConfig();
  if (problems.length > 0) {
    show(
      <main class="start">
        <h1>The config has problems</h1>
        <p>Fix these, then reload:</p>
        <ul>{problems.map((problem) => <li key={problem}>{problem}</li>)}</ul>
      </main>,
    );
  } else if (asked.has('fixture')) {
    const { FIXTURES } = await import('../fixtures/index.ts');
    const name = asked.get('fixture')!;
    if (Object.hasOwn(FIXTURES, name)) showGame(FIXTURES[name as FixtureName]());
    else show(<main class="start"><h1>Sample states</h1>{Object.keys(FIXTURES).map((one) => <a key={one} href={`?fixture=${one}`}>{one}</a>)}</main>);
  } else if (asked.has('playtest')) {
    const { Playtest, playtestStore } = await import('./ui/playtest/Playtest.tsx');
    const storage = apart(browserStorage(), 'playtest');
    show(<Playtest store={playtestStore(storage)} storage={storage} />);
  } else if (asked.has('arena')) {
    const { Arena } = await import('./arena/Arena.tsx');
    show(<Arena />);
  } else if (asked.get('lab') === 'designs') {
    const { Designs } = await import('./ui/lab/Designs.tsx');
    show(<Designs />);
  } else if (asked.has('lab')) {
    const { StyleLab } = await import('./ui/lab/StyleLab.tsx');
    show(<StyleLab />);
  } else showGame();
}
void start();
