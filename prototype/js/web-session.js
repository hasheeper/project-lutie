import * as catalog from './runtime/game/catalog.js';
import { game, provider } from './runtime/browser/run.js';
import { installWeb } from './web.js';
import { installInspector } from './web-inspector.js';

installWeb(window.Lutie, {catalog, game, provider});
installInspector(game, catalog.NODES);
