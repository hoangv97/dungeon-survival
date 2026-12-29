import { useEffect, useRef, useState } from 'preact/hooks';
import type { ComponentChildren } from 'preact';
import { fleePrice } from '../../engine/combat/flee.ts';
import { shotCost, SKILL_BLOCKED, skillCost, techniqueCost } from '../../engine/combat/heroActs.ts';
import { inFight } from '../../engine/combat/hooks.ts';
import type { SeenState } from '../../engine/map/seenState.ts';
import type { Action, Element, Fight, Fighter, GameEvent } from '../../engine/types.ts';
import { describeItem, describeSkill, describeTechnique, describeWeapon } from '../describe.ts';
import { useEngine, useGame, useText } from '../game.tsx';
import { dialogIsOpen } from '../kit/Dialog.tsx';
import { ElementSign } from '../kit/Things.tsx';

/** What an action would do now, from the engine itself, so the number on the button is always right. */
export function forecast(events: GameEvent[]) {
  // Only what the hero does, not what follows in later turns.
  const later = events.findIndex(({ type }) => type === 'turnStarted');
  const own = later < 0 ? events : events.slice(0, later);
  const acted = own.findIndex(({ type }) => type === 'heroActed');
  const hits = own.filter((event) => event.type === 'enemyHit');
  const paid = (what: 'hp' | 'mp') => own.slice(0, Math.max(0, acted)).reduce((sum, event) => (event.type === 'changed' && event.what === what ? sum - event.amount : sum), 0);
  return {
    damage: hits.reduce((sum, { damage }) => sum + damage, 0),
    how: hits.find(({ how }) => how !== 'normal')?.how ?? 'normal',
    kills: own.some(({ type }) => type === 'enemyDied'),
    breaks: own.some(({ type }) => type === 'shieldBroken'),
    paid: { hp: paid('hp'), mp: paid('mp') },
  };
}

interface ActProps { action: Action; name: ComponentChildren; cost?: string; about: string; element?: Element; explain: boolean; reason?: string | null; onDone: () => void }
/** A command that does something. */
function Act({ action, name, cost, about, element, explain, reason, onDone }: ActProps) {
  const { combat, common } = useText();
  const { ask, send } = useEngine();
  const result = ask(action);
  const why = reason ?? (result.refusal ? common.refusal[result.refusal] : null);
  const { damage, how, kills, breaks } = forecast(result.events);
  const facts = [
    cost, damage > 0 && combat.damage(damage), damage > 0 && how === 'strong' && `▲ ${combat.strong}`, damage > 0 && how === 'weak' && `▼ ${combat.weak}`,
    breaks && combat.blocked, kills && combat.kills,
  ].filter(Boolean);
  return (
    <button type="button" class="command act" aria-disabled={why ? 'true' : undefined} title={about} onClick={() => { if (!why && send(action) === null) onDone(); }}>
      <span>{element && <ElementSign element={element} size={18} name={false} />} {name}</span>
      {(facts.length > 0 || why) && <small>{[...facts, why].filter(Boolean).join(' · ')}</small>}
      {explain && <small class="about">{about}</small>}
    </button>
  );
}

/** Kept for the next turn. */
let explaining = false;

type Page = 'all' | 'skills' | 'items' | 'flee';

/** Everything the hero can do on their turn, as a menu with pages. */
export function Actions({ state, fight, aim, quiet }: { state: SeenState; fight: Fight; aim: Fighter; quiet: boolean }) {
  const t = useText();
  const { cfg } = useGame();
  const { now, ask } = useEngine();
  const [explain, setExplain] = useState(explaining);
  const [payHp, setPayHp] = useState(false);
  const [page, setPage] = useState<Page>('all');
  const element = useRef<HTMLDivElement>(null);
  /** The page was opened by a click that may be the first half of a double-click. The second half must not choose anything. */
  const fresh = useRef(false);
  const { combat, common, map } = t;
  const { gear } = state;
  const target = aim.key;
  const weapon = gear.weapons[gear.inHand]!;
  const run = now().state;
  const turn = inFight({ state: run, events: [], cfg });
  const price = fleePrice(run, fight.enemies.filter(({ hp }) => hp > 0), cfg);
  const canPayHp = !!cfg.heroes[state.hero].values.hpForMp;
  const shot = shotCost(turn);
  const technique = describeTechnique(t, cfg, weapon.style);
  const shotName = shot === 0 ? combat.noCost : map.cost(shot);
  const others = gear.weapons.map((one, i) => ({ one, i })).filter(({ i }) => i !== gear.inHand);
  const things = gear.items.length + new Set(state.shards).size + others.length;

  const commands = () => [...element.current?.querySelectorAll<HTMLElement>('.command') ?? []];
  /** Pages slide in from the side where they lie. The first one of a turn does not. */
  const turned = useRef(false);
  const go = (next: Page) => { fresh.current = true; turned.current = true; setPage(next); };
  const back = () => go('all');
  const shared = { explain, onDone: () => setPage('all') };

  // The focus comes back for players without a mouse, but not at once: a late dodge with Space must not press a button.
  useEffect(() => {
    if (quiet) return;
    const later = setTimeout(() => { if (document.activeElement === document.body) commands()[0]?.focus({ preventScroll: true }); }, 600);
    return () => clearTimeout(later);
  }, [quiet]);
  /** Back in the first menu, the command that led away is chosen again. */
  const from = useRef<Page>('all');
  useEffect(() => {
    if (page === from.current) return;
    const left = from.current;
    from.current = page;
    const all = commands();
    ((page === 'all' && all.find((one) => one.getAttribute('data-page') === left)) || all[0])?.focus({ preventScroll: true });
  }, [page]);
  useEffect(() => {
    if (quiet) return;
    const onKey = (event: KeyboardEvent) => {
      if (dialogIsOpen()) return;
      const step = event.key === 'ArrowDown' ? 1 : event.key === 'ArrowUp' ? -1 : 0;
      if (event.key === 'Escape' && page !== 'all') back();
      // A key that is held down must not go on into the next page.
      else if (event.key === 'Enter' && event.repeat) event.preventDefault();
      else if (step !== 0) {
        event.preventDefault();
        const all = commands();
        const at = all.indexOf(document.activeElement as HTMLElement);
        all[at < 0 ? 0 : (at + step + all.length) % all.length]?.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [quiet, page]);

  const more = (next: Page, name: string, note: string, empty: boolean) => (
    <button type="button" class="command more" data-page={next} aria-haspopup="true" aria-disabled={empty ? 'true' : undefined} onClick={() => { if (!empty) go(next); }}>
      <span>{name}</span><small>{empty ? map.nothing : note} <span aria-hidden="true">▸</span></small>
    </button>
  );
  const pages: Record<Page, { title: string; note?: string; list: () => ComponentChildren }> = {
    all: {
      title: combat.yourTurn,
      list: () => (
        <>
          <Act {...shared} action={{ type: 'attack', target }} name={combat.attack} element={fight.hero.shard ?? weapon.element} about={combat.about.attack(cfg.combat.attack.mp)} />
          {technique && <Act {...shared} action={{ type: 'technique', target }} name={technique.name} cost={map.cost(techniqueCost(turn) ?? 0)} element={fight.hero.shard ?? weapon.element} about={technique.note} />}
          {more('skills', map.skills, String(gear.skills.length), gear.skills.length === 0)}
          <Act {...shared} action={{ type: 'shoot', target, ...(aim.weakPointOpen && { weakPoint: true }) }} name={aim.weakPointOpen ? <strong class="hot">{combat.shootWeak}</strong> : combat.shoot} cost={shotName} about={combat.about.shoot} />
          {more('items', combat.items, String(things), things === 0)}
          {weapon.style === 'scythe' && <Act {...shared} action={{ type: 'reap', target }} name={combat.reap} about={combat.about.reap} />}
          <Act {...shared} action={{ type: 'finale', target }} name={combat.finale} about={combat.about.finale} />
          {price ? more('flee', combat.flee, '', false) : <Act {...shared} action={{ type: 'flee', pay: 'gold' }} name={combat.flee} about={combat.about.flee} />}
        </>
      ),
    },
    skills: {
      title: map.skills,
      list: () => gear.skills.map((skill, i) => {
        const shown = describeSkill(t, cfg, skill);
        const action = { type: 'skill', skill: i, target, ...(payHp && { payHp }) } as const;
        const paid = payHp ? forecast(ask(action).events).paid : null;
        const cost = paid && paid.hp > 0 ? `${paid.hp} HP${paid.mp > 0 ? ` + ${map.cost(paid.mp)}` : ''}` : map.cost(skillCost(turn, i));
        return <Act key={skill.id} {...shared} action={action} name={shown.name} element={shown.element} cost={cost} about={shown.note} reason={fight.hero.data[SKILL_BLOCKED + i] ? combat.frozen : null} />;
      }),
    },
    items: {
      title: combat.items, note: combat.free,
      list: () => (
        <>
          {gear.items.map((id, i) => { const { name, note } = describeItem(t, cfg, id); return <Act key={`${id}${i}`} {...shared} action={{ type: 'useItem', item: i, target }} name={name} about={note} />; })}
          {[...new Set(state.shards)].map((one) => <Act key={one} {...shared} action={{ type: 'breakShard', shard: state.shards.indexOf(one) }} name={combat.shard(common.element[one])} element={one} about={combat.about.shard} />)}
          {others.map(({ one, i }) => <Act key={i} {...shared} action={{ type: 'swapWeapon', weapon: i }} name={combat.swap(describeWeapon(t, cfg, one).name)} element={one.element} about={combat.about.swap} />)}
        </>
      ),
    },
    flee: {
      title: combat.flee, note: combat.about.flee,
      list: () => price && (['gold', 'energy'] as const).map((pay) => <Act key={pay} {...shared} action={{ type: 'flee', pay }} name={combat.fleeFor(price[pay], common.resource[pay])} about={combat.about.flee} />),
    },
  };
  const { title, note, list } = pages[page];
  /** Must run before the command itself. */
  const onClick = (event: MouseEvent) => {
    if (event.detail > 1 && fresh.current) event.stopPropagation();
    else fresh.current = false;
  };

  return (
    <div class="actions" ref={element} onClickCapture={onClick}>
      <h2>{title}</h2>
      {note && <p class="note">{note}</p>}
      {/* A new page starts at the top. */}
      <div class={`commands${page !== 'all' ? ' forward' : turned.current ? ' backward' : ''}`} key={page}>
        {list()}
        {page !== 'all' && <button type="button" class="command back" onClick={back}><span><span aria-hidden="true">◂</span> {combat.back}</span></button>}
      </div>
      <div class="act-options">
        <label><input type="checkbox" checked={explain} onChange={(event) => { explaining = event.currentTarget.checked; setExplain(explaining); }} /> {combat.details}</label>
        {canPayHp && page === 'skills' && <label><input type="checkbox" checked={payHp} onChange={(event) => setPayHp(event.currentTarget.checked)} /> {combat.payHp}</label>}
      </div>
      <p class="note keys">{combat.help}</p>
    </div>
  );
}
