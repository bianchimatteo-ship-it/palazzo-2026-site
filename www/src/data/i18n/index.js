// The English dictionaries, loaded only when English is on. Each file is a list of [Italian, English] pairs: `#` stands for a number, `{}` for a free part (a name, a label).
import { KEYS } from './keys.js?v=20261228-2';
import { PHRASES as ui1 } from './en-ui-1.js?v=20261228-2';
import { PHRASES as ui2 } from './en-ui-2.js?v=20261228-2';
import { PHRASES as ui3 } from './en-ui-3.js?v=20261228-2';
import { PHRASES as ui4 } from './en-ui-4.js?v=20261228-2';
import { PHRASES as ui5 } from './en-ui-5.js?v=20261228-2';
import { PHRASES as ui6 } from './en-ui-6.js?v=20261228-2';
import { PHRASES as ui7 } from './en-ui-7.js?v=20261228-2';
import { PHRASES as ui8 } from './en-ui-8.js?v=20261228-2';
import { PHRASES as uiAccount } from './en-ui-account.js?v=20261228-2';
import { PHRASES as uiPass } from './en-ui-pass.js?v=20261228-2';
import { PHRASES as uiShop } from './en-ui-shop.js?v=20261228-2';
import { PHRASES as uiLife } from './en-ui-life.js?v=20261228-2';
import { PHRASES as uiRound } from './en-ui-round.js?v=20261228-2';
import { PHRASES as uiEvolution } from './en-ui-evolution.js?v=20261228-2';
import { PHRASES as uiPaths } from './en-ui-paths.js?v=20261228-2';
import { PHRASES as uiRegime } from './en-ui-regime.js?v=20261228-2';
import { PHRASES as uiBriefs } from './en-ui-briefs.js?v=20261228-2';
import { PHRASES as uiCivic } from './en-ui-civic.js?v=20261228-2';
import { PHRASES as uiMaster } from './en-ui-master.js?v=20261228-2';
import { PHRASES as uiConsolidation } from './en-ui-consolidation.js?v=20261228-2';
import { PHRASES as uiDashboards } from './en-ui-dashboards.js?v=20261228-2';
import { PHRASES as uiMultiplayer } from './en-ui-multiplayer.js?v=20261228-2';
import { PHRASES as uiMultiplayerV2 } from './en-ui-multiplayer-v2.js?v=20261228-2';
import { PHRASES as uiPrompt12 } from './en-ui-prompt12.js?v=20261228-2';
import { PHRASES as uiPrompt5 } from './en-ui-prompt5.js?v=20261228-2';
import { PHRASES as uiZip54 } from './en-ui-zip54.js?v=20261228-2';
import { PHRASES as uiModes } from './en-ui-modes.js?v=20261228-2';
import { PHRASES as uiZip55 } from './en-ui-zip55.js?v=20261228-2';
import { PHRASES as uiFolds } from './en-ui-folds.js?v=20261228-2';
import { PHRASES as uiOrganization } from './en-ui-organization.js?v=20261228-2';
import { PHRASES as uiGameplay } from './en-ui-gameplay.js?v=20261228-2';
import { PHRASES as uiGuide } from './en-ui-guide.js?v=20261228-2';

export function install(installBook) {
  installBook([...ui1, ...ui2, ...ui3, ...ui4, ...ui5, ...ui6, ...ui7, ...ui8, ...uiShop, ...uiAccount, ...uiPass, ...uiLife, ...uiRound, ...uiEvolution, ...uiRegime, ...uiPaths, ...uiBriefs, ...uiCivic, ...uiMaster, ...uiConsolidation, ...uiDashboards, ...uiMultiplayer, ...uiMultiplayerV2, ...uiPrompt12, ...uiPrompt5, ...uiZip54, ...uiZip55, ...uiFolds, ...uiOrganization, ...uiGameplay, ...uiGuide, ...uiModes], KEYS);
}
