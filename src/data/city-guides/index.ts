import { bodenGuide } from './boden';
import { oskarshamnGuide } from './oskarshamn';
import { luleaGuide } from './lulea';
import { gavleGuide } from './gavle';
import { monsterasGuide } from './monsteras';
import { horndalGuide } from './horndal';
import { borlangeGuide } from './borlange';
import { kalmarGuide } from './kalmar';
import { karlskogaGuide } from './karlskoga';
import { norrtaljeGuide } from './norrtalje';
import { sandvikenGuide } from './sandviken';
import { vaggerydGuide } from './vaggeryd';
import { vaxjoGuide } from './vaxjo';
import { osthammarGuide } from './osthammar';
import { varbergGuide } from './varberg';
import { smedjebackenGuide } from './smedjebacken';
import type { GuideCityContent } from './common';

export const cityGuideContent = {
  boden: bodenGuide,
  oskarshamn: oskarshamnGuide,
  lulea: luleaGuide,
  gavle: gavleGuide,
  monsteras: monsterasGuide,
  horndal: horndalGuide,
  borlange: borlangeGuide,
  kalmar: kalmarGuide,
  karlskoga: karlskogaGuide,
  norrtalje: norrtaljeGuide,
  sandviken: sandvikenGuide,
  vaggeryd: vaggerydGuide,
  vaxjo: vaxjoGuide,
  osthammar: osthammarGuide,
  varberg: varbergGuide,
  smedjebacken: smedjebackenGuide,
} satisfies Record<string, GuideCityContent>;
