import { game } from './runtime/browser/run.js';
import { diffRun } from './runtime/game/events.js';
import { notices } from './feedback-notes.js';
import { installFeedback } from './feedback.js';
installFeedback(game,diffRun,notices);
