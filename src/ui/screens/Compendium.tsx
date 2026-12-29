import { useState } from 'preact/hooks';
import type { ComponentChildren } from 'preact';
import { config } from '../../../config/index.ts';
import { say } from '../../../config/text/index.ts';
import type { Texts } from '../../../config/text/index.ts';
import {
  BOSSES, CHARMS, CURSES, ELEMENTS, ENEMIES, FIXED_ROOMS, GROUNDS, HEROES, ITEMS, REACTIONS, ROOMS, SKILLS, TRAITS, TROPHIES, WEAPON_STYLES,
} from '../../engine/ids.ts';
import { available, patternKey } from '../../engine/lookup.ts';
import { typeOf } from '../../engine/map/roomType.ts';
import type { Config, FighterId, Ground, HeroId } from '../../engine/types.ts';
import type { Compendium as Known, CompendiumGroup } from '../../store/types.ts';
import { bossElement, colorOf, describeCharm, describeCurse, describeItem, describeSkill, describeTrophy, fighterName, fighterNote, matchOf, styleNote } from '../describe.ts';
import { Drawing } from '../drawings/index.tsx';
import { useGame, useText } from '../game.tsx';
import { Dialog } from '../kit/Dialog.tsx';
import { Tabs } from '../kit/Tabs.tsx';
import { ElementSign, HitLine, StartsWith, Thing } from '../kit/Things.tsx';
import { GroundSign } from '../map/Areas.tsx';

const TABS = ['heroes', 'rooms', 'grounds', 'elements', 'enemies', 'bosses', 'weapons', 'skills', 'charms', 'items', 'trophies', 'curses'] as const;
type Tab = (typeof TABS)[number];
/** Two groups share a tab where they belong together. Heroes have nothing to find: you can choose any of them from the start. */
const GROUPS: Record<Tab, CompendiumGroup[]> = {
  heroes: [], rooms: ['rooms'], grounds: ['grounds'], elements: ['elements', 'reactions'], enemies: ['enemies'], bosses: ['bosses'], weapons: ['weapons', 'traits'],
  skills: ['skills'], charms: ['charms'], items: ['items'], trophies: ['trophies'], curses: ['curses'],
};
/** Everything there is to find. What is switched off in the config is left out. */
export const ALL: Record<CompendiumGroup, readonly string[]> = {
  rooms: [...FIXED_ROOMS, ...available(config, 'rooms', ROOMS)], grounds: GROUNDS, elements: ELEMENTS, reactions: REACTIONS,
  enemies: available(config, 'enemies', ENEMIES), bosses: available(config, 'bosses', BOSSES), weapons: WEAPON_STYLES,
  traits: TRAITS.filter((id) => config.weapons.traits[id]), skills: available(config, 'skills', SKILLS), charms: available(config, 'charms', CHARMS),
  items: available(config, 'items', ITEMS), trophies: available(config, 'trophies', TROPHIES), curses: CURSES,
};

/** The attacks of one enemy: those seen as lines of hits, the others as "?". */
function Attacks({ id, known }: { id: FighterId; known: Known }) {
  const t = useText();
  const { cfg } = useGame();
  const { patterns } = { ...cfg.enemies, ...cfg.bosses }[id]!;
  const all = Object.entries(patterns);
  const seen = all.filter(([name]) => known.patterns.includes(patternKey(id, name)));
  return (
    <div class="attacks">
      <span class="facts">{t.screens.attacks(seen.length, all.length)}</span>
      {seen.map(([name, { hits }]) => <HitLine key={name} hits={hits} />)}
    </div>
  );
}

const Words = ({ picture, name, children }: { picture: ComponentChildren; name: string; children: ComponentChildren }) => (
  <div class="thing">{picture}<div><strong>{name}</strong>{children}</div></div>
);

function Hero({ id }: { id: HeroId }) {
  const t = useText();
  const { cfg } = useGame();
  const { hp, weapon } = cfg.heroes[id];
  const { name, passive } = t.gear.hero[id];
  return (
    <Words picture={<Drawing id={id} size={110} tint={colorOf(weapon.element)} />} name={name}>
      <span class="facts">{hp} {t.common.resource.hp} · {t.gear.style[weapon.style]}</span>
      <p>{say(passive, cfg)}</p>
      <p class="note"><StartsWith hero={id} cfg={cfg} /></p>
      <p class="note">{t.gear.style[weapon.style]}: {styleNote(t, cfg, weapon.style)}</p>
    </Words>
  );
}

function pageOf(group: CompendiumGroup, id: string, t: Texts, cfg: Config, known: Known): ComponentChildren {
  switch (group) {
    case 'rooms': {
      const room = id as keyof Texts['rooms']['room'];
      return <Thing shown={{ name: t.rooms.room[room].name, note: say(t.rooms.room[room].effect, cfg), facts: [t.rooms.type[typeOf(room, cfg)]], picture: room }} />;
    }
    case 'grounds': {
      const kind = id as keyof Texts['map']['ground'];
      const ground: Ground = kind === 'element' ? { kind, element: 'fire' } : { kind };
      return <Words picture={<svg width="48" height="48" viewBox="26 -58 32 32" aria-hidden="true"><GroundSign ground={ground} /></svg>} name={t.common.ground[kind]}><p class="note">{t.map.ground[kind](cfg)}</p></Words>;
    }
    case 'elements': {
      const element = id as keyof Texts['screens']['mark'];
      return <Words picture={<Drawing id={`element-${element}`} size={48} tint={colorOf(element)} />} name={t.common.element[element]}><span class="facts">{t.screens.strongAgainst(t.common.element[cfg.elements.beats[element]])}</span><p class="note">{t.screens.mark[element](cfg)}</p></Words>;
    }
    case 'reactions': {
      const reaction = id as keyof Texts['screens']['reaction'];
      const pair = reaction === 'echo' ? null : cfg.elements.reactions[reaction].pair;
      return (
        <Words picture={<span class="pair">{(pair ?? ['arcane' as const]).map((one) => <Drawing key={one} id={`element-${one}`} size={24} tint={colorOf(one)} />)}</span>} name={t.common.reaction[reaction]}>
          <span class="facts">{pair ? pair.map((one) => t.common.element[one]).join(' + ') : `${t.common.element.arcane} + ${t.screens.anyOther}`}</span><p class="note">{t.screens.reaction[reaction](cfg)}</p>
        </Words>
      );
    }
    case 'enemies': {
      const enemy = id as FighterId;
      return <Words picture={<Drawing id={enemy} size={80} />} name={fighterName(t, enemy)}><p class="note">{fighterNote(t, cfg, enemy)}</p><Attacks id={enemy} known={known} /></Words>;
    }
    case 'bosses': {
      const boss = id as keyof Texts['bosses']['boss'];
      const element = bossElement(cfg, boss);
      const { bring, avoid } = matchOf(cfg, element);
      return (
        <Words picture={<Drawing id={boss} size={110} tint={colorOf(element)} />} name={fighterName(t, boss)}>
          <span class="facts"><ElementSign element={element} size={18} /> · {t.map.bring(t.common.element[bring])}{avoid && ` · ${t.map.avoid(t.common.element[avoid])}`}</span>
          <p class="note">{fighterNote(t, cfg, boss)}</p><Attacks id={boss} known={known} />
        </Words>
      );
    }
    case 'weapons': {
      const style = id as keyof Texts['screens']['style'];
      return <Thing shown={{ name: t.gear.style[style], note: styleNote(t, cfg, style), facts: [], picture: style }} />;
    }
    case 'traits': {
      const { name, effect } = t.gear.trait[id as keyof Texts['gear']['trait']];
      return <Words picture={<span />} name={name}><p class="note">{say(effect, cfg)}</p></Words>;
    }
    case 'skills': return <Thing shown={describeSkill(t, cfg, { id: id as keyof Texts['gear']['skill'], upgraded: false })} />;
    case 'charms': return <Thing shown={describeCharm(t, cfg, { id: id as keyof Texts['gear']['charm'], worn: false, wins: 0, mastered: false, better: false })} />;
    case 'items': return <Thing shown={describeItem(t, cfg, id as keyof Texts['gear']['item'])} />;
    case 'trophies': return <Thing shown={describeTrophy(t, cfg, id as keyof Texts['gear']['trophy'])} />;
    case 'curses': return <Thing shown={describeCurse(t, cfg, id as keyof Texts['gear']['curse'])} />;
  }
}

/** What was found in all runs. What was not is only a "?". */
export function Compendium({ onClose }: { onClose: () => void }) {
  const t = useText();
  const { compendium, cfg } = useGame();
  const [tab, setTab] = useState<Tab>('heroes');
  const isFound = (group: CompendiumGroup, id: string) => !!compendium.found[group]?.includes(id);
  const countOf = (groups: CompendiumGroup[]) => {
    const all = groups.flatMap((group) => ALL[group].map((id) => isFound(group, id)));
    return [all.filter(Boolean).length, all.length] as const;
  };
  return (
    <Dialog title={t.screens.compendium} onClose={onClose} wide tall>
      <Tabs tabs={TABS.map((id) => ({ id, name: t.screens.tabs[id], note: id === 'heroes' ? `${HEROES.length}` : countOf(GROUPS[id]).join(' / ') }))} open={tab} onOpen={setTab}>
        {tab === 'heroes'
          ? <div class="entries">{HEROES.map((id) => <Hero key={id} id={id} />)}</div>
          : <p class="note">{t.screens.found(...countOf(GROUPS[tab]))}</p>}
        {GROUPS[tab].map((group) => (
          <section key={group}>
            {group === 'reactions' && <h3>{t.screens.reactions}</h3>}
            {group === 'traits' && <h3>{t.screens.traits}</h3>}
            <div class="entries">
              {ALL[group].map((id, i) => (isFound(group, id)
                ? <div key={i}>{pageOf(group, id, t, cfg, compendium)}</div>
                : <div key={i} class="thing not-found"><span role="img" aria-label={t.common.notFound}>?</span></div>))}
            </div>
          </section>
        ))}
      </Tabs>
    </Dialog>
  );
}
