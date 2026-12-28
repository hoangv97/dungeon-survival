/** The 7 bosses of RULE.md section 11, one for each element. They fill the box from 1 to 63. How to change one: docs/DESIGNS.md. */
import type { BossId } from '../../engine/types.ts';
import { circle, curve, duo, duoCurve, duoOval, duoRibbon, flame, form, oval, ribbon, star, sym } from './shapes.ts';
import type { Parts } from './types.ts';

/** A thin ring seen from the side. */
const halo = (y: number, rx: number, ry: number, width: number) =>
  ribbon(`32,${y - ry} ${32 + rx * 0.72},${y - ry * 0.7} ${32 + rx},${y} ${32 + rx * 0.72},${y + ry * 0.7} 32,${y + ry} ${32 - rx * 0.72},${y + ry * 0.7} ${32 - rx},${y} ${32 - rx * 0.72},${y - ry * 0.7} 32,${y - ry}`, width, width * 0.8, width * 0.6, width, width * 1.3, width, width * 0.6, width * 0.8, width);

/** Curved flames around a circle. */
const corona = (x: number, y: number, from: number, to: number, count: number, width: number, turn: number) => Array.from({ length: count }, (_, i) => {
  const at = (r: number, more: number) => {
    const angle = (i / count) * Math.PI * 2 + turn + more;
    return `${(x + Math.sin(angle) * r).toFixed(2)},${(y - Math.cos(angle) * r).toFixed(2)}`;
  };
  return ribbon(`${at(from, 0)} ${at((from + to) / 2, 0.1)} ${at(to, 0.42)}`, width, width * 0.62, 0.2);
}).join('');

export const BOSS_DRAWINGS: Record<BossId, Parts> = {
  // Fire. A king who became his own furnace.
  furnaceKing: [
    ['back', sym('32,18 48,20 58,36 62,62! 50,59 32,62')],
    ['light', flame(32, 7, 10) + flame(22.6, 9, 8.6) + flame(41.4, 9, 8.6)],
    ['shape', duoRibbon('49,27 59,38 55.6,51', 11, 9.6, 9)],
    ['shape', sym('32,22 45,23 53.4,33 53,49 46,60.4 32,62.6')],
    ['shade', form('44,22 58,34 54,58 36,64 48,46')],
    ['pale', circle(32, 44, 14)],
    ['inside', circle(32, 44, 11.6)],
    ['light', flame(26, 54, 13) + flame(38.4, 54, 13) + flame(32, 55, 20)],
    ['pale', ribbon('26.6,33.4 26.6,54.6', 1.6, 1.6) + ribbon('37.4,33.4 37.4,54.6', 1.6, 1.6)],
    ['back', duoOval(55, 52.6, 6.4, 6.2)],
    ['pale', duoRibbon('49.6,49.4 55,47.4 60.6,49.4', 1.6, 2.4, 1.6)],
    ['detail', duoCurve('52,57.6 52,53') + duoCurve('55,58.6 55,54') + duoCurve('58,57.6 58,53') + curve('20,28 25,30.4') + curve('44,28 39,30.4')],
    ['back', duo('41,22 48,17 57,19 61,28 53,32 44,29')],
    ['pale', duoRibbon('43,29 52,32 61,28', 1.4, 2.4, 1.2) + duoRibbon('52,18.4 57,13 57.6,7', 5, 3.6, 0.2)],
    ['shape', sym('32,10 40,12 41.4,21 37,28 32,30')],
    ['inside', sym('32,15.4 38.6,15.6 38.6,20.6 34,22 32,21.4')],
    ['light', duo('33.6,19.6 38,16.8 37.6,20.4')],
    ['back', sym('32,22.6 38.6,23 40.6,28.4 37,33.6! 36,31 34.4,37! 33.6,34 32,39.6!')],
    ['pale', sym('32,3.6! 34.4,8 38.4,2.6! 40,7.4 45.4,3! 43,13.6 32,15.4')],
    ['light', circle(32, 11.4, 1.5) + duoOval(38, 10.8, 1.1)],
  ],
  // Ice. She has waited so long that the winter grew around her.
  frostMatriarch: [
    ['back', duo('43,62! 49,42 53,27! 56,44 58,62!') + duo('55,62! 59,48 61.6,39! 63,62!')],
    ['shine', duo('53,30 54,44 52,60 50,46')],
    ['back', sym('32,9 41.6,13 44.6,24 44,36 49,49! 41,45 32,46')],
    ['shape', sym('32,31 37.4,32 38.6,39 42,48 50,57 58,62.4! 45,61.6 32,63')],
    ['pale', sym('32,40 34.8,46 40,62! 32,62.6')],
    ['shade', form('38,38 48,54 60,64 42,64 40,50') + form('25,44 20,56 12,64 6,62 20,52')],
    ['shape', duoRibbon('38.6,33.4 47,40 53.6,32.6', 5.4, 5.6, 5.4)],
    ['pale', duoOval(55, 30, 2.1, 2.4)],
    ['light', star(56, 21.4, 5.6, 1.7, 6) + star(8, 21.4, 5.6, 1.7, 6)],
    ['pale', sym('32,37.4 35,35 37.6,37 40.6,34.4 44,34.6 44.6,30 40,27.6 32,28.4')],
    ['pale', sym('32,12 37.8,14.4 38.8,20.6 35.8,26.6 32,29.4')],
    ['back', form('32,11 38,13 40.4,20 39.6,28 37.4,19.6 32,14.4! 26.6,19.6 24.4,28 23.6,20 26,13')],
    ['inside', duoRibbon('33.4,20.6 35,21.8 37,20.4', 0.2, 1.4, 0.2)],
    ['light', oval(32, 26, 1.3, 0.7)],
    ['pale', ribbon('32,13 32,6 32,-3', 4, 3.2, 0.2) + duoRibbon('35.6,13 37.6,6.4 38.4,0', 3.4, 2.8, 0.2) + duoRibbon('39,15 43.4,9.6 46,4', 3, 2.4, 0.2) + duoRibbon('41,18.4 47,15.6 51.6,12', 2.6, 2, 0.2)],
    ['light', form('32,8.6! 34,12 32,15.6! 30,12') + form('32,34.6! 33.8,38 32,42! 30.2,38')],
  ],
  // Lightning. A priest who sings storms, each verse faster than the last.
  stormCantor: [
    ['back', sym('32,0.6 38,2.4! 44,-0.4 49,5 49,9.4! 55.6,10 57,17 52.6,20.6! 56,26 51,31.4 44,29 32,31')],
    ['shade', form('38,4 58,10 58,30 42,32 48,18')],
    ['shape', sym('32,27 40.6,29 43,41 49,53 54.6,62.4! 44,60 38,63.4 32,60.6')],
    ['shade', form('39,32 48,52 56,64 42,64 40,48')],
    ['shape', duoRibbon('40,32 50,35.4 55,24', 7, 8, 11)],
    ['inside', duoOval(55.4, 19.6, 4.6, 1.8)],
    ['pale', duoOval(55.8, 16.6, 2.3, 2.8)],
    ['light', duo('56,15.4! 50.6,7.4! 54.4,7.4! 53,-1! 62,8.6! 58,8.8!')],
    ['pale', duoRibbon('35.4,30 36.8,44 38.6,59', 3.6, 3.6, 5)],
    ['detail', duoCurve('35,36 38,35.4') + duoCurve('35.6,42 39,41.4') + duoCurve('36.4,48 40,47.4') + duoCurve('37,54 41,53.4')],
    ['shape', sym('32,5.6 40,9 42,18 38.4,27.6 32,30.6')],
    ['inside', sym('32,9.6 38,12.6 39,19.4 36,26.4 32,28.6')],
    ['light', oval(32, 22.6, 3, 4) + duo('33.6,17.4 38,14.8 37.2,17.6')],
    ['light', form('33.6,34! 28.6,42.4! 31.8,42.4! 30,50! 35.6,40.4! 32.2,40.4!')],
  ],
  // Poison. Everything that rots is her child.
  motherBlight: [
    ['back', duoRibbon('55,24 59,36 55,46', 4, 3, 0.2) + duoRibbon('49,26 52.4,38 49,50', 4, 3, 0.2)],
    ['shape', sym('32,33 41,35 50,45 56,55 53,62.4 32,63.4')],
    ['shade', form('44,38 60,58 50,64 36,64 48,52')],
    ['pale', circle(32, 53, 7.6) + duoOval(45, 56, 5)],
    ['light', circle(32, 53, 4.6) + duoOval(45, 56, 2.8)],
    ['inside', form('31.4,50.4 34.4,52 33.4,55.6 30.4,55.4 32,53.4') + duo('44.8,54.6 46.6,55.8 45.6,57.8 44,57.4 45,56.2')],
    ['back', sym('32,24 48,25 44,33 32,36')],
    ['detail', duoCurve('35,28 36,34') + duoCurve('39,28 41,33') + duoCurve('43,27.6 45.4,31.4')],
    ['shape', sym('32,25 38.6,28 39.4,35 35.8,41 32,43')],
    ['inside', sym('32,27.6 36.8,29.6 37.4,35 34.6,39.4 32,41')],
    ['light', duo('33.4,33.6 36.6,32 36.2,35.4') + ribbon('30.6,38 32,38.6 33.4,38', 0.2, 0.9, 0.2)],
    ['shape', duoRibbon('41,38 49,44 42,48.6', 5.4, 5.4, 4)],
    ['pale', duoOval(40, 48.8, 2.3, 1.9)],
    ['shape', sym('32,0.4 46,3.6 57,12.6 61.4,23.4 54,28 43,26.6 32,28')],
    ['shade', form('44,2 64,16 60,30 40,30 52,20')],
    ['pale', oval(26, 9, 5, 3.6) + oval(41, 14.4, 4, 3.4) + oval(15.6, 18.4, 3.2, 3) + oval(52, 21.4, 2.8, 2.4) + oval(29.4, 20.4, 3, 2.2)],
    ['shine', form('18,8 28,3 36,3 24,7 14,16')],
    ['light', circle(6, 36, 1.4) + circle(59.6, 7, 1.3) + circle(4.6, 9, 1.1) + circle(61, 50, 1.2) + circle(9, 50, 0.9)],
  ],
  // Arcane. Someone crossed out its name, and its face with it.
  unwritten: [
    ['back', duo('40,18! 57,9.4 62,11! 62.4,28! 46,33!')],
    ['pale', duo('41,27! 56,25 62,28! 60.4,45! 44,42!') + duo('42,39! 54,43 59,49! 53,61! 41,54!')],
    ['detail', duoCurve('49,29.4 57,29.6') + duoCurve('49,33 58,33.4') + duoCurve('49,36.6 56,37.2') + duoCurve('48,48 54,51') + duoCurve('47,51.6 52,54.4') + duoCurve('49,16.4 58,14') + duoCurve('49,20.4 58,18.4') + duoCurve('50,24.4 56,23.2')],
    ['shape', sym('32,26 41,30 44,43 50,53 52,62.6! 45.6,58 40,63.6! 36,58 32,62.6')],
    ['shade', form('39,32 48,50 52,64 40,64 40,48')],
    ['shape', ribbon('40,34 48,41 52,46', 7, 7, 6) + ribbon('24,34 15,40 13,47', 7, 7, 6)],
    ['shape', ribbon('53,56 57,40 62,18', 0.8, 6.4, 0.2)],
    ['detail', curve('53,58 57,41 61.4,21')],
    ['pale', ribbon('50.4,47 54,48.6 55.6,46.4', 2.4, 2, 1.2) + ribbon('12.6,48 10.6,53', 2, 0.4) + ribbon('14.4,48 14.4,54', 2, 0.4) + ribbon('16,47.6 18,52.4', 2, 0.4)],
    ['shape', sym('32,0.6! 38,4.4 44.6,12 45,22 40,29 32,31.6')],
    ['pale', sym('32,7.6 39.4,10.6 41,18.6 37.4,26.4 32,29')],
    ['inside', ribbon('24.6,14 39.6,12 25,17.4 40,16.2 25.4,21 38.4,20.4', 0.8, 1.7, 1.2, 1.8, 1.3, 0.6) + ribbon('29,20 29.4,26 28.8,33', 1.4, 1, 2) + ribbon('36,20 36.2,25 36,28', 1.2, 0.8, 1.6)],
    ['pale', ribbon('24.6,30.6 32,34.4 39.4,30.6', 1.4, 2.8, 1.4)],
    ['light', star(32, 41, 4.4, 1.5, 4) + star(7, 5, 3, 1, 4) + star(55, 4, 2.4, 0.8, 4) + circle(5, 60, 1) + circle(26, 50, 0.9)],
  ],
  // Light. Six wings, three halos, and a blindfold it tied itself.
  blindSeraph: [
    ['back', duo('38,42 49,46 57,54 58,62! 52,60 49,63! 43,57 37,51')],
    ['pale', duo('38,31 44,18 54,7 62.4,2.6! 63,16 57,28 48,34 40,37')],
    ['pale', duo('39,36 50,32 63,28! 62,38 55,46 46,47 39,43')],
    ['detail', duoCurve('43,32 50,21 60,8') + duoCurve('46,33 54,24 61.6,15') + duoCurve('49.6,33 56,28 60,23') + duoCurve('43,40 53,38 61.6,32') + duoCurve('45,44 53,42.6 60.4,38') + duoCurve('41,48 49,52 55,59')],
    ['light', duoOval(51.4, 18.6, 2.7, 1.9) + duoOval(52, 39.6, 2.3, 1.6)],
    ['inside', duoOval(51.4, 18.6, 1, 1.3) + duoOval(52, 39.6, 0.9, 1.1)],
    ['back', sym('32,11 38.6,14 40.6,22 40,33 32,37')],
    ['shape', sym('32,28 37.4,30 39,42 42,53 45,62.8! 38,60 32,63.6')],
    ['shade', form('36,32 42,50 46,64 37,64 37,48')],
    ['shape', duoRibbon('37.6,32 41.6,39 34.6,42', 5, 5.4, 4)],
    ['pale', sym('32,37.4! 34,40 34.4,44 32,46')],
    ['pale', sym('32,13.4 37.4,15.4 38.4,21 35.6,27 32,29.6')],
    ['back', form('32,12 37,13.4 39.4,19 34,16.4 32,14.4! 30,16.4 24.6,19 27,13.4')],
    ['inside', ribbon('25.4,20.4 32,21.8 38.6,20.4', 3.6, 4.2, 3.6) + ribbon('38,21 43,24.4 42,31', 2.6, 2.4, 0.2)],
    ['light', oval(32, 26.8, 1.2, 0.6) + ribbon('29,24 28.8,27', 0.4, 1.2)],
    ['light', halo(-2.4, 7.4, 1.8, 1.1) + halo(2.4, 11.4, 2.7, 1.2) + halo(7.6, 15.4, 3.6, 1.3)],
  ],
  // Dark. The light went out, but the shape of the sun stayed.
  hollowSun: [
    ['back', corona(32, 26, 14, 28.6, 10, 9, 0.3)],
    ['shape', corona(32, 26, 14, 25.6, 10, 9.6, 0)],
    ['back', sym('32,38 43,42 50,52 53,63! 46,59 41,64! 32,58')],
    ['shape', sym('32,38 39,42 42,52 43,61! 37.6,57.6 32,64!')],
    ['shape', duoRibbon('41,44 52,45 57,55', 5, 4, 3)],
    ['pale', duoRibbon('57,55 60.6,58 61,62.6', 2.4, 1.8, 0.2) + duoRibbon('57,55.6 57.4,59.6 56.6,63.4', 2.4, 1.8, 0.2) + duoRibbon('56.4,55.4 53.8,58.4 52.6,61.8', 2.2, 1.6, 0.2)],
    ['pale', circle(32, 26, 16.6)],
    ['inside', circle(32, 26, 14.8)],
    ['light', ribbon('38.4,13.6 26,12.8 18.6,20 19,32 27,39', 0.2, 1.6, 2.6, 1.6, 0.2)],
    ['back', form('22.6,26.4 32,20.4 41.4,26.4 32,32.4')],
    ['light', form('24.6,26.4 32,22.4 39.4,26.4 32,30.4')],
    ['inside', oval(32, 26.4, 1.7, 4)],
    ['light', circle(40, 17.6, 0.8) + circle(42.6, 32, 0.7) + circle(35, 36, 0.7) + circle(32, 47, 1.6)],
  ],
};

/** From half HP on, a boss shows its other face: these parts are added behind and in front of its drawing. */
export const SECOND_LOOK: Record<BossId, { behind: Parts; front: Parts }> = {
  // The furnace bursts: fire on his shoulders, cracks in the iron.
  furnaceKing: {
    behind: [['light', flame(12, 28, 25) + flame(52, 28, 25) + flame(32, 14, 19)], ['inside', flame(12, 27, 12) + flame(52, 27, 12)]],
    front: [['light', duoRibbon('46,37! 50,42! 47,46! 51,53', 0.4, 1.6, 1.3, 0.3) + duoRibbon('48,24! 52,27! 57,25', 0.3, 1.3, 0.3) + ribbon('32,23.6 31,27 33,31', 0.3, 1.3, 0.3)]],
  },
  // The winter around her breaks out in spikes, and her face cracks.
  frostMatriarch: {
    behind: [['pale', duo('40,30! 57,3! 47,33!') + duo('43,36! 63.4,15! 50,42!')], ['light', duo('43,27! 55,7! 47,29!')]],
    front: [
      ['inside', ribbon('36.4,13 34.6,17! 36.2,20! 33.6,25', 0.3, 1.1, 0.9, 0.2) + ribbon('27.4,18 29.4,21! 28,25', 0.3, 0.9, 0.2)],
      ['light', duo('33.4,21.6 37.4,19.4 36.4,22.6') + star(47, 53, 3.4, 1, 6) + star(16, 47, 3, 0.9, 6)],
    ],
  },
  // The storm no longer needs his hands.
  stormCantor: {
    behind: [['light', duo('44,24! 63.4,33! 55,34! 63.4,47! 50,37! 55,35.6!') + duo('38,4! 43,-3.6! 42.4,1! 47,-2.6! 42,8!')]],
    front: [
      ['light', duo('33.2,17.8 39.4,13.2 38.2,18.6') + duoRibbon('40,34! 44,40! 41.6,44! 47,53', 0.3, 1.5, 1.2, 0.3)],
      ['inside', oval(32, 23.4, 3.6, 4.6)], ['light', oval(32, 23.8, 2, 3)],
    ],
  },
  // Her cap tears open, and all of it is teeth.
  motherBlight: {
    behind: [['back', duoRibbon('46,30 62,38 60,50 63,59', 4, 3.4, 2.6, 0.3)], ['light', circle(61, 16, 1.8) + circle(2.6, 24, 1.8) + circle(62, 40, 1.4) + circle(2.4, 44, 1.5)]],
    front: [
      ['inside', form('10,21! 20,15 32,14 44,15 54,21! 44,24.6 32,25.6 20,24.6')],
      ['pale', [14, 20, 26, 32, 38, 44].map((x) => form(`${x},${17.4 - Math.sin(((x - 8) / 48) * 3.14) * 2.6}! ${x + 5},${17.2 - Math.sin(((x - 3) / 48) * 3.14) * 2.6}! ${x + 2.6},22!`)).join('')],
      ['light', duoOval(42, 8.6, 2.3, 2.8)], ['inside', duoOval(42, 8.6, 0.8, 2)],
    ],
  },
  // Behind the crossed-out face something reads back.
  unwritten: {
    behind: [['pale', duo('47,3! 58,0! 60,8! 49,10!') + duo('53,50! 63.6,47! 63,58! 55,60!')], ['detail', duoCurve('50,5 57,3.4') + duoCurve('57,52 62,51')]],
    front: [
      ['light', form('24.4,18.4! 32,13.4 39.6,18.4! 32,23.4')], ['inside', oval(32, 18.4, 1.6, 4.4)],
      ['inside', ribbon('24,38 40,36 25,44 42,43 26,50 43,50', 0.4, 1.3, 1, 1.4, 1, 0.3)], ['light', star(50, 40, 3.4, 1.1, 4) + star(13, 58, 3, 1, 4)],
    ],
  },
  // The blindfold burns away. It should not have been able to see.
  blindSeraph: {
    behind: [['light', duoRibbon('38,30 52,30 63.4,20', 5, 2.6, 0.2) + duoRibbon('37,26 48,14 53,0', 5, 2.6, 0.2) + duoRibbon('38,40 52,50 63,50', 5, 2.6, 0.2)]],
    front: [
      ['light', duo('33.4,20.6 37.8,17.8 37.4,22.4')], ['inside', duoOval(35.8, 20.4, 0.7, 1)],
      ['light', duoRibbon('35.4,22.4 35,26 35.6,30', 0.9, 0.7, 0.2) + duoOval(45, 27, 1.7, 1.3) + duoOval(58, 10, 1.7, 1.3)], ['inside', duoOval(45, 27, 0.7, 0.9) + duoOval(58, 10, 0.7, 0.9)],
    ],
  },
  // The eye opens fully, and the rim of the sun breaks.
  hollowSun: {
    behind: [['light', corona(32, 26, 15, 31.4, 10, 4.6, 0.15)]],
    front: [
      ['inside', form('19.6,26.4 25,18 32,15.4 39,18 44.4,26.4 39,34.8 32,37.4 25,34.8')], ['light', circle(32, 26.4, 7.6)], ['inside', oval(32, 26.4, 1.9, 6.4)],
      ['light', ribbon('44,14 41,18! 44,20! 40,23', 0.3, 1.2, 1, 0.2) + ribbon('20,38 23,35! 20.6,33! 24,31', 0.3, 1.2, 1, 0.2) + duoOval(37, 44, 1.2)],
    ],
  },
};
