/** The 4 elites of RULE.md section 11. Their faces are dark, with glowing eyes. How to change one: docs/DESIGNS.md. */
import type { ELITES } from '../../engine/ids.ts';
import { circle, curve, duo, duoCurve, duoOval, duoRibbon, form, oval, ribbon, sym } from './shapes.ts';
import type { Parts } from './types.ts';

export const ELITE_DRAWINGS: Record<(typeof ELITES)[number], Parts> = {
  // A walking bell. Its clapper is the weak point.
  bellGolem: [
    ['back', duoRibbon('40,46 41.6,55 42.6,59.4', 12, 10, 12)],
    ['inside', sym('32,42 48,42 46,51 32,53.6')],
    ['light', circle(32, 52, 4.8)],
    ['back', duoRibbon('45,18 57,27 57.4,43', 12, 10, 11)],
    ['back', duoOval(56.6, 47, 6.6, 7)],
    ['detail', duoCurve('53.6,53 53.4,48') + duoCurve('56.8,54 56.8,49') + duoCurve('60,53 60.2,48.4') + duoCurve('51.4,36 56,38 62,36')],
    ['pale', ribbon('27,9 27.4,2.4 36.6,2.4 37,9', 2.8, 2.8, 2.8, 2.8)],
    ['shape', sym('32,6.4 41.4,8.6 46.4,19 47.6,33 54,45.4! 44,48.6 32,49.6')],
    ['shade', form('40,8 48,20 50,36 56,48 38,52 43,34')],
    ['shine', ribbon('22,13 19.4,22 18.6,33', 0.4, 3, 0.4)],
    ['pale', ribbon('14,40 32,45 50,40', 2.6, 3.2, 2.6) + ribbon('20,14.4 32,17.6 44,14.4', 1.4, 2, 1.4)],
    ['inside', sym('32,25 40,22.4 43.6,24.6 41.4,30 32,31')],
    ['light', duo('34.4,28.6 40.6,25 39.6,28.8')],
    ['detail', curve('41,33 38.4,36 41,38.4 39.6,41.6')],
  ],
  // Two sisters in one gown, sewn together.
  twinSeamstress: [
    ['pale', duoRibbon('59,3 46,26 24,59', 0.2, 2.8, 3)],
    ['back', duoOval(47, 6, 4.6) + duo('37,11 44,6.4 51,12 51,22 46,27 38,25')],
    ['shape', sym('32,40 37,35 45,38 49,48 56,61.5! 45,59 38,62.6 32,60')],
    ['shape', duo('38.6,24 46.4,23.4 49,32 46,42 36,44 34.4,33')],
    ['shade', form('44,24 52,34 58,62 42,62 45,44') + form('24,30 27,44 22,62 14,62 21,46')],
    ['pale', duoOval(42.4, 16.8, 5, 6.6)],
    ['shape', duo('38,13.4 41.4,8.6 47.6,11 48,16.4! 43.6,12.6')],
    ['inside', duoOval(40.4, 17.4, 1.2, 1.9) + duoOval(44.6, 17.4, 1.2, 1.9)],
    ['light', duoOval(42.4, 21.4, 1.1, 0.7)],
    ['shape', duoRibbon('47,28 55.4,34 51,42.4', 5, 4.6, 3.6)],
    ['pale', duoOval(50, 43.6, 2)],
    ['light', ribbon('14,43.6 24,50 32,46.6 40,50 50,43.6', 0.7, 0.7, 0.7, 0.7, 0.7)],
    ['detail', curve('32,41 32,59') + curve('30,45 34,46') + curve('30,50 34,51') + curve('30,55 34,56')],
  ],
  // Where its face should be, you see yourself.
  mirrorAcolyte: [
    ['back', sym('32,28 44,34 50,48 54,61.5! 44,59 32,62')],
    ['shape', sym('32,28 38.4,31 41,44 45,62! 38,60 32,63')],
    ['shade', form('36,32 44,46 47,63 38,63 38,46')],
    ['shape', duoRibbon('39,33.4 50,37 55,29', 6, 9, 8)],
    ['pale', duoOval(56, 25.4, 2.4)],
    ['light', duo('56,6! 60.6,12 58,20! 53.6,13')],
    ['pale', oval(32, 16.4, 12.4, 15) + circle(32, 1.4, 2.4) + duoOval(43, 7.6, 2) + duoOval(43, 25.4, 2)],
    ['inside', oval(32, 16.4, 9.4, 12)],
    ['back', sym('32,9 37,12 38,18 35.6,23.4 32,25.4')],
    ['light', duoOval(35.2, 17, 1.2, 1.8)],
    ['shine', form('25,12 30,5.4 33,5 25.6,19.6') + form('28.6,24 38.6,8.4 40,11 30.6,26.6')],
    ['pale', ribbon('25,34 32,37.4 39,34', 1.2, 2.4, 1.2)],
  ],
  // Tall and patient. Once it has marked you, it does not miss.
  paleHuntsman: [
    ['pale', duoRibbon('35,13 43,10 47,0', 3.4, 3.2, 0.2) + duoRibbon('42,10.6 51,9.6 56,2.4', 2.6, 2.4, 0.2) + duoRibbon('49,9.8 56,13 62,9.6', 2, 1.8, 0.2)],
    ['back', sym('32,24 44,29 49,42 53,61.5! 45,57 39,62! 32,57')],
    ['pale', ribbon('55.6,20 54.6,62', 1.8, 1.8) + form('55.8,3! 59,14 55.6,22 52.6,14')],
    ['shape', sym('32,28 38.6,31 40.6,46 43,62! 32,61')],
    ['shade', form('36,34 46,48 48,62 37,62 38,48')],
    ['shape', ribbon('41,36 49,43 54,38', 7, 6, 4.4)],
    ['pale', circle(55, 37.4, 2.4)],
    ['shape', sym('32,41! 35,37.4 38,40.4! 40.6,35 45.4,36.6! 44.6,29 38.6,24.6 32,24')],
    ['pale', sym('32,8 38.2,11 39.6,18 36.6,25 35,32.4 32,34.6')],
    ['inside', duo('33.8,19.6 38,16.6 38,21.6 35,23') + duoOval(33.4, 30.4, 0.8, 1.7)],
    ['light', duoOval(36.3, 20, 1.2)],
    ['detail', curve('32,11 32,18') + duoCurve('33.6,12 34.2,15.4')],
    ['light', circle(32, 48, 2)],
  ],
};
