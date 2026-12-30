import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '..');
const srcDir = path.join(repoRoot, 'vendor', 'yolahboy-debugger', 'wasm', 'web');
const dstDir = path.join(repoRoot, 'public', 'yolahboy');

if (!fs.existsSync(path.join(srcDir, 'dist', 'yolahboy.wasm'))) {
	throw new Error(
		`Missing yolahboy-debugger WASM assets at ${srcDir}. Run "git submodule update --init" first.`
	);
}

fs.mkdirSync(path.join(dstDir, 'dist'), { recursive: true });

// Copy untouched runtime assets directly from the submodule
for (const rel of [
	'dist/yolahboy.js',
	'dist/yolahboy.wasm',
	'audio-worklet.js',
]) {
	fs.copyFileSync(path.join(srcDir, rel), path.join(dstDir, rel));
}

// Layer mobile/iOS layout improvements onto debugger.css:
// place SCREEN first and CONTROLS (tabs) directly beneath it with Game Boy touch ergonomics.
let debuggerCss = fs
	.readFileSync(path.join(srcDir, 'debugger.css'), 'utf8')
	.replace(/\r\n/g, '\n');

debuggerCss += `
/* Portfolio mobile / iOS layout: screen on top, touch controls directly beneath */
@media (max-width: 980px) {
	.window-chrome {
		height: auto;
		min-height: 30px;
		padding: 6px 8px;
		flex-wrap: wrap;
		gap: 6px 10px;
	}
	.window-meta {
		flex-wrap: wrap;
		gap: 6px 8px;
	}
	.panel-screen { order: 1; }
	.panel-tabs { order: 2; min-height: 0; }
	.panel-debugger { order: 3; }
	.panel-tiles { order: 4; }
	.panel-instructions { order: 5; min-height: 320px; }
	.tab-bar {
		overflow-x: auto;
		-webkit-overflow-scrolling: touch;
	}
	#tab-ram.active, #tab-log.active {
		min-height: 260px;
	}

	#gb-screen {
		width: min(320px, 100%);
		height: auto;
		aspect-ratio: 160 / 144;
	}

	.controls-body {
		padding: 14px 16px;
		flex-wrap: wrap;
		justify-content: space-between;
		gap: 14px 12px;
		-webkit-touch-callout: none;
		-webkit-user-select: none;
	}
	.controls-body button {
		-webkit-touch-callout: none;
		-webkit-user-select: none;
		touch-action: manipulation;
	}
	.dpad {
		order: 1;
		grid-template-columns: repeat(3, 44px);
		grid-template-rows: repeat(3, 44px);
		gap: 4px;
	}
	.ab-pad {
		order: 2;
		gap: 14px;
		align-items: center;
	}
	.ab-pad button {
		width: 56px;
		height: 56px;
		font-size: 15px;
	}
	.meta-pad {
		order: 3;
		flex-basis: 100%;
		padding-top: 2px;
	}
	.meta-pad .meta-btns {
		gap: 14px;
	}
	.meta-pad button {
		padding: 8px 18px;
		font-size: 11px;
	}
	.keymap-legend {
		display: none;
	}
}
`;

fs.writeFileSync(path.join(dstDir, 'debugger.css'), debuggerCss, 'utf8');

function replaceOnce(source, target, replacement, label) {
	if (!source.includes(target)) {
		throw new Error(`sync-yolahboy: anchor not found (${label})`);
	}
	return source.replace(target, replacement);
}

// Layer non-blocking Web Audio unlock onto yolahboy-player.js so auto-boot
// runs at ~60 FPS immediately before the first user gesture.
let playerJs = fs
	.readFileSync(path.join(srcDir, 'yolahboy-player.js'), 'utf8')
	.replace(/\r\n/g, '\n');

playerJs = replaceOnce(
	playerJs,
	`\t\tthis._boundKeyDown = this._onKeyDown.bind(this);
\t\tthis._boundKeyUp = this._onKeyUp.bind(this);
\t\tthis._boundBlur = this._onBlur.bind(this);
\t\tthis._boundLoop = this._loop.bind(this);
\t\tthis._boundPageHide = () => this.saveBatteryRam();
\t}

\tasync init() {
\t\tthis.wasm = await createYolahBoy();
\t\tthis.wasm._yb_init(48000);
\t\twindow.addEventListener('keydown', this._boundKeyDown);
\t\twindow.addEventListener('keyup', this._boundKeyUp);
\t\twindow.addEventListener('blur', this._boundBlur);
\t\twindow.addEventListener('pagehide', this._boundPageHide);
\t\tthis.onStatus({ ready: true });
\t}`,
	`\t\tthis._boundKeyDown = this._onKeyDown.bind(this);
\t\tthis._boundKeyUp = this._onKeyUp.bind(this);
\t\tthis._boundBlur = this._onBlur.bind(this);
\t\tthis._boundLoop = this._loop.bind(this);
\t\tthis._boundPageHide = () => this.saveBatteryRam();
\t\tthis._boundUnlockAudio = this._unlockAudio.bind(this);
\t\tthis._lastTilesRender = 0;
\t}

\tasync init() {
\t\tthis.wasm = await createYolahBoy();
\t\tthis.wasm._yb_init(48000);
\t\twindow.addEventListener('keydown', this._boundKeyDown);
\t\twindow.addEventListener('keyup', this._boundKeyUp);
\t\twindow.addEventListener('blur', this._boundBlur);
\t\twindow.addEventListener('pagehide', this._boundPageHide);
\t\twindow.addEventListener('pointerdown', this._boundUnlockAudio, { passive: true });
\t\twindow.addEventListener('keydown', this._boundUnlockAudio, { passive: true });
\t\tthis.onStatus({ ready: true });
\t}

\t_unlockAudio() {
\t\tif (!this.audioCtx) return;
\t\tif (this.audioCtx.state === 'suspended') {
\t\t\tthis.audioCtx.resume().then(() => {
\t\t\t\tif (this.audioNode) {
\t\t\t\t\tthis.audioNode.port.postMessage({ type: 'clear' });
\t\t\t\t}
\t\t\t\tthis.bufferedAudioFrames = 0;
\t\t\t}).catch(() => {});
\t\t}
\t}

\t_isAudioRunning() {
\t\treturn Boolean(this.audioNode && this.audioCtx && this.audioCtx.state === 'running');
\t}`,
	'player init/audio unlock'
);

playerJs = replaceOnce(
	playerJs,
	`\t\tif (this.audioCtx.state === 'suspended') {
\t\t\tawait this.audioCtx.resume();
\t\t}`,
	`\t\tif (this.audioCtx.state === 'suspended') {
\t\t\tthis.audioCtx.resume().catch(() => {});
\t\t}`,
	'non-blocking resume'
);

playerJs = replaceOnce(
	playerJs,
	`\t\tif (numAudioFrames > 0 && this.audioNode) {`,
	`\t\tif (numAudioFrames > 0 && this._isAudioRunning()) {`,
	'audio submit guard'
);

playerJs = replaceOnce(
	playerJs,
	`\t\tlet framesRun = 0;
\t\twhile (this.accumulatorMs >= frameMs && framesRun < 3) {
\t\t\tif (this.audioNode && this.bufferedAudioFrames > highWaterFrames) {
\t\t\t\tthis.accumulatorMs -= frameMs;
\t\t\t\tbreak;
\t\t\t}
\t\t\tif (!this._stepAndSubmitFrame()) return;
\t\t\tthis.accumulatorMs -= frameMs;
\t\t\tframesRun++;
\t\t}

\t\tif (framesRun === 0 && this.audioNode && this.bufferedAudioFrames < lowWaterFrames) {`,
	`\t\tconst audioActive = this._isAudioRunning();
\t\tlet framesRun = 0;
\t\twhile (this.accumulatorMs >= frameMs && framesRun < 3) {
\t\t\tif (audioActive && this.bufferedAudioFrames > highWaterFrames) {
\t\t\t\tthis.accumulatorMs -= frameMs;
\t\t\t\tbreak;
\t\t\t}
\t\t\tif (!this._stepAndSubmitFrame()) return;
\t\t\tthis.accumulatorMs -= frameMs;
\t\t\tframesRun++;
\t\t}

\t\tif (framesRun === 0 && audioActive && this.bufferedAudioFrames < lowWaterFrames) {`,
	'audio pacing guard'
);

playerJs = replaceOnce(
	playerJs,
	`\t\twindow.removeEventListener('pagehide', this._boundPageHide);`,
	`\t\twindow.removeEventListener('pagehide', this._boundPageHide);
\t\twindow.removeEventListener('pointerdown', this._boundUnlockAudio);
\t\twindow.removeEventListener('keydown', this._boundUnlockAudio);`,
	'destroy listeners'
);

playerJs = replaceOnce(
	playerJs,
	`\t\tif (framesRun > 0) {
\t\t\tthis._renderFrame();
\t\t\tthis.renderTiles();
\t\t\tthis.fpsFrames += framesRun;
\t\t\tthis.onFrame();
\t\t}`,
	`\t\tif (framesRun > 0) {
\t\t\tthis._renderFrame();
\t\t\tif (now - this._lastTilesRender >= 100) {
\t\t\t\tthis._lastTilesRender = now;
\t\t\t\tthis.renderTiles();
\t\t\t}
\t\t\tthis.fpsFrames += framesRun;
\t\t\tthis.onFrame();
\t\t}`,
	'throttle tiles render'
);

fs.writeFileSync(path.join(dstDir, 'yolahboy-player.js'), playerJs, 'utf8');

// Layer bundled Bootix bootrom auto-boot + homebrew ROM switcher onto index.html
let indexHtml = fs
	.readFileSync(path.join(srcDir, 'index.html'), 'utf8')
	.replace(/\r\n/g, '\n');

indexHtml = replaceOnce(
	indexHtml,
	`\t\t\t<div class="window-meta">
\t\t\t\t<span id="top-status">WASM Initializing…</span>
\t\t\t\t<label class="imgui-btn" for="rom-input">Open ROM…</label>
\t\t\t\t<input id="rom-input" type="file" accept=".gb,.gbc,.bin" />
\t\t\t</div>`,
	`\t\t\t<div class="window-meta">
\t\t\t\t<span id="top-status">WASM Initializing…</span>
\t\t\t\t<select id="demo-rom-select" title="Switch bundled open-source Game Boy ROM">
\t\t\t\t\t<option value="./roms/tobu.gb">Tobu Tobu Girl (MIT)</option>
\t\t\t\t\t<option value="./roms/porklike.gb">Porklike GB (MIT)</option>
\t\t\t\t\t<option value="./roms/2048.gb">2048gb (Zlib)</option>
\t\t\t\t\t<option value="./roms/snake.gb">Snake (WTFPL)</option>
\t\t\t\t</select>
\t\t\t\t<label class="imgui-btn" for="rom-input">Open ROM…</label>
\t\t\t\t<input id="rom-input" type="file" accept=".gb,.gbc,.bin" />
\t\t\t</div>`,
	'chrome rom selector'
);

indexHtml = replaceOnce(
	indexHtml,
	`\t\tconst romInput = document.getElementById('rom-input');`,
	`\t\tconst romInput = document.getElementById('rom-input');
\t\tconst demoRomSelect = document.getElementById('demo-rom-select');`,
	'rom select ref'
);

indexHtml = replaceOnce(
	indexHtml,
	`\t\tawait player.init();`,
	`\t\tawait player.init();

\t\tconst BUNDLED_BOOTROM_URL = './bootrom/bootix_dmg.bin';

\t\tasync function loadBundledRom(url, label) {
\t\t\ttry {
\t\t\t\tconst res = await fetch(url);
\t\t\t\tif (!res.ok) throw new Error(\`HTTP \${res.status}\`);
\t\t\t\tconst buf = new Uint8Array(await res.arrayBuffer());
\t\t\t\tsettingsRomName.textContent = label || url.split('/').pop();
\t\t\t\tawait player.loadRom(buf, true);
\t\t\t} catch (err) {
\t\t\t\taddLog(\`Failed to load bundled ROM (\${url}): \${err.message}\`);
\t\t\t}
\t\t}

\t\ttry {
\t\t\tconst bootRes = await fetch(BUNDLED_BOOTROM_URL);
\t\t\tif (bootRes.ok) {
\t\t\t\tconst bootBytes = new Uint8Array(await bootRes.arrayBuffer());
\t\t\t\tif (player.loadBootrom(bootBytes)) {
\t\t\t\t\tsettingsBootromName.textContent = 'bootix_dmg.bin (Bootix CC0)';
\t\t\t\t\taddLog('Loaded open-source DMG bootrom "bootix_dmg.bin" (Bootix CC0-1.0).');
\t\t\t\t}
\t\t\t}
\t\t} catch (err) {
\t\t\taddLog(\`Bootrom load skipped: \${err.message}\`);
\t\t}

\t\tdemoRomSelect.addEventListener('change', () => {
\t\t\tconst opt = demoRomSelect.options[demoRomSelect.selectedIndex];
\t\t\tloadBundledRom(demoRomSelect.value, opt ? opt.textContent : '');
\t\t\tdemoRomSelect.blur();
\t\t});

\t\tconst initialOption = demoRomSelect.options[demoRomSelect.selectedIndex];
\t\tawait loadBundledRom(demoRomSelect.value, initialOption ? initialOption.textContent : 'tobu.gb');`,
	'auto-boot hook'
);

indexHtml = replaceOnce(
	indexHtml,
	`\t\t\tif (activeTab === 'ram') {
\t\t\t\tconst snap = player.snapshotMemory();
\t\t\t\tif (snap) cachedMem.set(snap);
\t\t\t\trenderRamViewport();
\t\t\t}`,
	`\t\t\tif (activeTab === 'ram') {
\t\t\t\tif (!player.running) {
\t\t\t\t\tconst snap = player.snapshotMemory();
\t\t\t\t\tif (snap) cachedMem.set(snap);
\t\t\t\t\trenderRamViewport();
\t\t\t\t} else if (force) {
\t\t\t\t\trenderRamViewport();
\t\t\t\t}
\t\t\t}`,
	'ram refresh only when paused'
);

indexHtml = replaceOnce(
	indexHtml,
	`\t\tconst initialOption = demoRomSelect.options[demoRomSelect.selectedIndex];
\t\tawait loadBundledRom(demoRomSelect.value, initialOption ? initialOption.textContent : 'tobu.gb');`,
	`\t\tif (window.matchMedia && window.matchMedia('(max-width: 980px)').matches) {
\t\t\tactiveTab = 'controls';
\t\t\tfor (const b of document.querySelectorAll('.tab-btn')) b.classList.toggle('active', b.dataset.tab === 'controls');
\t\t\tfor (const p of document.querySelectorAll('.tab-pane')) p.classList.toggle('active', p.id === 'tab-controls');
\t\t}

\t\tconst initialOption = demoRomSelect.options[demoRomSelect.selectedIndex];
\t\tawait loadBundledRom(demoRomSelect.value, initialOption ? initialOption.textContent : 'tobu.gb');`,
	'mobile default controls tab'
);

fs.writeFileSync(path.join(dstDir, 'index.html'), indexHtml, 'utf8');
console.log('Synced YolahBoy WASM debugger from vendor/yolahboy-debugger/wasm/web');
