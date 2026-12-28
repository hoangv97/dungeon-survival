/** The 3 minibosses of RULE.md section 11. Their faces are dark, with glowing eyes. How to change one: docs/DESIGNS.md. */
import type { MINIBOSSES } from '../../engine/ids.ts';
import { circle, duo, duoOval, duoRibbon, form, oval, ribbon, star, sym } from './shapes.ts';
import type { Parts } from './types.ts';

export const MINIBOSS_DRAWINGS: Record<(typeof MINIBOSSES)[number], Parts> = {
  // The gate is his body, and something looks out of it.
  gatekeeper: [
    ['back', duoRibbon('41,52 42,56.4', 13, 13)],
    ['pale', ribbon('57,14 57,62', 2.4, 2.4) + ribbon('57,14 52.4,10 53,3.4 57,1.4 61,3.4 61.6,10 57,14', 2.4, 2.4, 2.4, 2.4, 2.4, 2.4, 2.4) + ribbon('57,56.6 63,56.6', 3, 3) + ribbon('57,61 62,61', 3, 3)],
    ['shape', ribbon('14,26 7,36 8,48', 11, 9, 9) + ribbon('50,26 57.4,33 57,41', 11, 9, 8)],
    ['shape', sym('32,14 43,17 50,27 48,44 50,61! 32,62')],
    ['inside', sym('32,26 39,29 43,37 43,60! 32,60')],
    ['light', duoOval(36, 41, 2.4, 3)],
    ['pale', ribbon('26.4,29.6 26.4,60', 1.8, 1.8) + ribbon('32,26.6 32,60', 1.8, 1.8) + ribbon('37.6,29.6 37.6,60', 1.8, 1.8) + ribbon('21.4,35.4 42.6,35.4', 1.8, 1.8) + ribbon('21.4,47 42.6,47', 1.8, 1.8) + ribbon('21.4,56 42.6,56', 1.8, 1.8)],
    ['back', duo('41,17 50,14.6 58,21 57.4,30 48,29')],
    ['pale', duoRibbon('43,26.6 50,30.6 58,29', 1.4, 2, 1.4)],
    ['shade', form('46,14 64,20 62,52 48,62 50,36')],
    ['shape', sym('32,1.4 40,4.4 42,14 38,21 32,23')],
    ['inside', ribbon('24.6,12.6 32,14 39.4,12.6', 2.6, 3.6, 2.6) + ribbon('32,13 32,21', 1.6, 0.8)],
    ['light', duoOval(35.6, 13.2, 1.5, 1.1)],
    ['pale', ribbon('32,8.6 32,1 35,-1', 1.6, 2.4, 0.2)],
    ['pale', circle(8, 51.4, 3.2) + circle(57, 43, 3)],
  ],
  // Three voices under one wave.
  drownedChoir: [
    ['back', duo('46,9 54,13 57,23 55,33 59,46 57,56 38,57 38,34 38,18')],
    ['inside', duo('46,14 51.6,17.4 52.4,24.4 47.6,30.4 42.4,27 42,18.4')],
    ['light', duoOval(47.2, 26, 1.9, 2.8) + duoRibbon('43.8,20 45.2,21 46.6,20', 0.2, 1.1, 0.2) + duoRibbon('48.4,20 49.8,21 51.2,20', 0.2, 1.1, 0.2)],
    ['shape', sym('32,2 41,6 45,17 42.6,28 47,42 47,57 32,58')],
    ['shade', form('38,28 48,44 48,62 38,62')],
    ['inside', sym('32,7.6 38.6,11 40,19 36.6,27 32,29.4')],
    ['light', oval(32, 22.6, 2.8, 4.2) + duoRibbon('33.8,15 36,16.6 38.2,15', 0.2, 1.4, 0.2)],
    ['back', ribbon('24,31 21,41 25,52', 0.4, 3, 2) + ribbon('41,30 44,40 40,50', 0.4, 3, 2)],
    ['shape', form('1.6,49 8,43.4 15,47 20,51 27,45.4 34,48 39,52 46,45.6 54,46.6 62.4,42.6 62.6,62! 1.4,62!')],
    ['pale', ribbon('1.6,49 8,43.4 15,47 20,51 27,45.4 34,48 39,52 46,45.6 54,46.6 62,42.8', 0.4, 2.4, 1, 0.8, 2.4, 1.4, 0.8, 2.4, 1.4, 0.4)],
    ['shade', form('0,56 14,53 28,57 44,53.4 64,56 64,64 0,64')],
    ['light', circle(12, 38, 1.4) + circle(53, 39, 1.2) + circle(32, 40, 1.6) + circle(8, 33.6, 0.9)],
  ],
  // They burned together, and will not go alone.
  ashenTwins: [
    ['pale', duoRibbon('55,46 59.6,28 61,8', 2.4, 2.8, 0.2)],
    ['back', duoRibbon('44,18 40,10 43,2', 8, 5.4, 0.2)],
    ['shape', duoRibbon('46,16 51.4,8 49,0', 9, 6, 0.2) + duoRibbon('49,19 56.6,14 58.4,6', 7, 5, 0.2)],
    ['shape', duo('41,28 49,28.6 53,41 58,55 58,62! 51,57.6 45,62.6! 40,57 35.6,61! 37,42')],
    ['shape', duoOval(45.4, 21, 7, 7.8)],
    ['inside', duo('45,16.4 50,19 49.4,25 45,27.4 40.6,25 40.4,19')],
    ['light', duo('41,22.4 44.4,21 44,23.4') + duo('46.6,21 49.6,21.6 47.4,23.6')],
    ['shape', duoRibbon('50,33 57,39 55,46', 5.4, 4.6, 4)],
    ['shape', duoRibbon('41,33 37,39.4 32,39.4', 5, 4, 3.6)],
    ['shade', form('0,0! 32,0! 32,64! 0,64!')],
    ['light', star(32, 39.4, 6.4, 2.2, 4) + duoOval(47, 41, 1) + duoOval(50, 49, 1.3) + duoOval(43, 53, 1)],
  ],
};
