import { initDecor } from './decor.js';
import { renderPage } from './render.js';
import { runLoader } from './loader.js';
import { initMenu } from './menu.js';
import { initLanguageSwitch } from './language-switch.js';
import { initAnimations } from './animations.js';
import { initScene } from './three/scene.js';

initDecor();
renderPage();
const ready = runLoader();
initMenu();
initLanguageSwitch();
initAnimations({ page: document.body.dataset.page, ready });
initScene();
