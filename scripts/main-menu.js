import { BindRoomMenu, MountOnlineArena as MountOnlineOverlay, RoomMenuStyles } from "./multiplayer-ui.js";

const Headlines = [
	"ARENA 07 CLOSED AFTER BLACK FOG", "TRACKSIDE DRONES REPORT SIGNAL LOSS",
	"CHROME DISTRICT IMPOSES NIGHT CURFEW", "HUNTER CONVOY ENTERS SECTOR 09",
	"UNLICENSED BROADCAST OVERRIDES CITY FEED", "SYNTH FUEL RATIONING BEGINS AT DAWN",
	"TRACK WALLS RECONFIGURED FOR NEXT ROUND", "REPAIR CREWS RECALLED TO THE PIT",
	"ORBITAL RELAY DROPS BELOW THE HORIZON", "SURVIVOR SIGNAL DETECTED IN SECTOR 03",
	"BLACK MARKET SHIELDS RECALLED", "NEON GRID RUNNING ON RESERVE POWER",
	"VIEWERS TUNE IN FROM THE DEAD ZONE", "PIT GATES SEALED UNTIL THE FINAL LAP",
	"CONTRABAND TIRES SEIZED AT CHECKPOINT 12", "MONSTER CLASS CLEARED FOR TONIGHT",
	"CHARGE SURGE REPORTED UNDER THE TRACK", "CITY FEED DENIES ARENA POWER CUT",
	"DRONE MARSHALS LOSE SIGHT OF LEAD CAR", "BETTING TERMINALS LOCK BEFORE START",
	"UNREGISTERED ENGINE HEARD IN THE TUNNEL", "BROADCAST TOWER SWITCHES TO BACKUP",
	"MEDICAL DRONES ON STANDBY AT GATE 04", "SPARE PARTS DROP EXPECTED AFTER MIDNIGHT",
	"TRACK SENSORS FLAG A SECOND HEAT SIGNATURE", "FLOODLIGHTS FAIL IN THE EAST STAND",
	"FREIGHT LINE DIVERTED AROUND THE ARENA", "PIT RADIO PICKS UP A GHOST SIGNAL",
	"ARENA COMMISSION ERASES LAST ROUND", "SIGNAL PIRATES CLAIM THE UPLINK",
	"COOLANT SHORTAGE HITS LOWER DISTRICTS", "HUNTER TEAMS RUN SILENT BEFORE ENTRY",
	"RELAY CREW REQUESTS A NEW FREQUENCY", "THERMAL CAMERAS SWITCH TO NIGHT MODE",
	"EMERGENCY TRANSMITTER FOUND UNDER GRANDSTAND", "CHANNEL ZERO HOLDS THE FREQUENCY",
];

const Styles = `
:host { position:fixed; inset:0; z-index:1000; display:block; color:#f4f7f8; user-select:none;
	background:#030407; font: 500 .76rem/1.4 Consolas, "Courier New", monospace;
	--cyan:#4fe8ee; --pink:#ff4d9b; --red:#ff626e; --dim:#a1aeb7; }
* { box-sizing:border-box; }
[hidden] { display:none !important; }
.screen { position:relative; min-height:100%; height:100%; isolation:isolate;
	display:grid; grid-template-columns:minmax(0,1fr); grid-template-rows:auto 1fr auto; overflow:auto; }
.backdrop,.scan,.noise { position:absolute; inset:0; width:100%; height:100%; pointer-events:none; }
.backdrop { z-index:-4; background:#000; }
.backdrop video { width:100%; height:100%; object-fit:cover; opacity:.38; }
.scan { z-index:-3; background:radial-gradient(ellipse at 50% 45%,#1d294427,transparent 69%),
	repeating-linear-gradient(0deg,#ffffff07 0 1px,transparent 1px 4px); }
.noise { z-index:-2; opacity:0; image-rendering:pixelated; }
.frame { position:absolute; inset:2.8rem 1.4rem 2.4rem; border:1px solid #2ecdd124;
	z-index:-1; pointer-events:none; }
.frame::before,.frame::after { content:""; position:absolute; width:1rem; height:1rem;
	border:1px solid #42cbd381; }
.frame::before { inset:-1px auto auto -1px; border-width:1px 0 0 1px; }
.frame::after { inset:auto -1px -1px auto; border-width:0 1px 1px 0; }
header { display:flex; align-items:center; gap:1rem; min-height:2.1rem;
	border-bottom:1px solid #25bcc783; background:#080c11; white-space:nowrap; }
.live { padding-inline:1.25rem; border-right:1px solid #2a555c; }
.live::before { content:""; display:inline-block; width:.4rem; height:.4rem; margin-right:.65rem;
	border-radius:50%; background:#ff435b; box-shadow:0 0 .55rem #ff435b; }
.standby .live::before { background:#6d7781; box-shadow:none; }
.ticker { flex:1; min-width:0; overflow:hidden; color:#dce1e6; }
.track { display:flex; width:max-content; }
.track span { padding-inline-end:.55rem; }
button { font:inherit; cursor:pointer; border:1px solid #4a636f; background:#080e15; color:inherit; }
button:focus-visible,input:focus-visible { outline:2px solid white; outline-offset:4px; }
main { position:relative; text-align:center; display:grid; align-content:center; justify-items:center;
	gap:clamp(1rem,5vh,3.6rem); padding:clamp(1.8rem,6vh,4rem) 1.4rem; }
.antenna,.tracking { position:absolute; top:.65rem; color:var(--dim); }
.antenna { left:2.35rem; }
.tracking { right:2.35rem; color:var(--cyan); }
.kicker,.tagline { letter-spacing:.25em; }
.kicker { color:var(--cyan); margin:0; }
h1 { position:relative; width:min(61vw,62rem); margin:.65rem auto 1rem; }
h1::after { content:""; position:absolute; width:13%; left:19%; bottom:0;
	border-bottom:1px solid var(--pink); box-shadow:0 0 .4rem var(--pink); }
h1 canvas { display:block; width:100%; height:auto; image-rendering:pixelated; }
.logo-echo { position:absolute; inset:0; opacity:0; pointer-events:none;
	clip-path:polygon(0 41%,100% 41%,100% 59%,0 59%); background:#080b11; }
.tagline { margin:0; color:#d2dae0; }
.panel { display:grid; gap:.85rem; width:min(100%,20rem); }
.legend { margin:0 0 .18rem; color:var(--dim); }
.action { --accent:var(--cyan); padding:0; border:0; background:none; text-align:initial; }
.action:nth-of-type(2) { --accent:var(--pink); }
.action:nth-of-type(3) { --accent:var(--red); }
[data-panel="home"] [data-action="online"] { --accent:var(--cyan); }
[data-panel="home"] [data-action="options"] { --accent:var(--pink); }
[data-panel="home"] [data-action="exit"] { --accent:var(--red); }
.face { min-height:3.35rem; padding:.65rem .85rem; display:grid;
	grid-template-columns:2.2rem 1fr 2.2rem; align-items:center; text-align:center;
	border:1px solid var(--accent); border-radius:2px; background:#090b12dd;
	box-shadow:inset 0 0 1rem color-mix(in srgb,var(--accent) 10%,transparent);
	font-size:clamp(.88rem,3vw,1.36rem); font-weight:900; letter-spacing:.075em; }
.face small { color:var(--accent); font-size:.63rem; }
.action:hover .face,.action:focus .face {
	background:color-mix(in srgb,var(--accent) 15%,#070a11);
	box-shadow:0 0 .8rem color-mix(in srgb,var(--accent) 36%,transparent); }
[data-panel="options"] { width:min(100%,24rem); }
[data-panel="roles"] { gap:.65rem; }
[data-panel="options"] .action { --accent:var(--pink); }
[data-panel="options"] .legend { color:var(--pink); letter-spacing:.16em; }
.range-field { --range-accent:var(--cyan); display:grid; grid-template-columns:1fr auto;
	align-items:center; gap:.25rem .8rem; padding:.8rem 1rem .45rem; text-align:left;
	border:1px solid #38515c; background:#090b12dd; }
.range-field label { font-size:1rem; font-weight:600; }
[data-panel="options"] .range-field { --range-accent:var(--pink); }
.range-value { min-inline-size:4ch; color:var(--range-accent); font-size:1.2rem;
	text-align:right; font-weight:700; font-variant-numeric:tabular-nums; }
.range-input { --track-size:.375rem; --track-color:#526671; --fill-direction:to right;
	grid-column:1/-1; appearance:none; inline-size:100%; block-size:2.75rem;
	margin:0; padding:0; border:0; background:transparent; cursor:pointer; }
.range-input:dir(rtl) { --fill-direction:to left; }
.range-input::-webkit-slider-runnable-track { block-size:var(--track-size);
	background:linear-gradient(var(--fill-direction),var(--range-accent) var(--range-fill),var(--track-color) var(--range-fill)); }
.range-input::-moz-range-track { block-size:var(--track-size); background:var(--track-color); }
.range-input::-moz-range-progress { block-size:var(--track-size); background:var(--range-accent); }
.range-input::-webkit-slider-thumb { appearance:none; inline-size:.9rem; block-size:1.25rem;
	margin-block-start:calc((var(--track-size) - 1.25rem) / 2);
	border:2px solid var(--range-accent); border-radius:0; background:#f4f7f8; }
.range-input::-moz-range-thumb { box-sizing:border-box; inline-size:.9rem; block-size:1.25rem;
	border:2px solid var(--range-accent); border-radius:0; background:#f4f7f8; }
@media (forced-colors:active) {
	.range-input { appearance:auto; }
}
.hint { margin:0; color:var(--dim); letter-spacing:.07em; }
footer { display:grid; gap:clamp(.45rem,5.5vh,3rem); padding:0 2.35rem .6rem; }
.telemetry { display:flex; justify-content:space-between; gap:.8rem; color:var(--dim); }
.telemetry b { display:block; color:var(--cyan); font-weight:normal; }
.telemetry span:last-child { text-align:right; }
.telemetry span:last-child b { color:var(--pink); }
.wave { display:flex; justify-content:space-between; align-items:center; gap:2px; height:1rem;
	margin-inline:-2.35rem; overflow:hidden; }
.wave i { width:2px; flex-shrink:0; height:var(--height); background:var(--cyan); opacity:.6; }
.wave i:nth-child(5n),.wave i:nth-child(7n) { background:var(--pink); }
.interference .noise { opacity:.12; }
.interference .logo-echo { opacity:.95; transform:translateX(clamp(3px,.35vw,7px)); }
.interference .tagline { transform:translateX(-2px); text-shadow:2px 0 var(--cyan); }
.interference .face { transform:translateX(2px) rotate(-.25deg); }
@media(max-width:35rem) {
	main { padding-inline:1rem; }
	.antenna,.tracking,.frame { display:none; }
	h1 { width:min(90vw,32rem); }
	.kicker,.tagline { letter-spacing:.12em; }
	header { gap:.5rem; }
	.live { padding-inline:.5rem; }
	footer { padding-inline:1rem; }
	.wave { margin-inline:-1rem; }
}
`;

const RoundDialogStyles = `
:host { display:contents; }
.round-dialog { --round-accent:var(--cyan); inline-size:min(30rem,calc(100% - 2rem));
	max-block-size:calc(100% - 2rem); padding:clamp(1.2rem,5vw,2.4rem);
	color:inherit; text-align:center; border:1px solid var(--round-accent);
	background:repeating-linear-gradient(0deg,#ffffff08 0 1px,transparent 1px 4px),#090d15;
	box-shadow:0 0 2rem color-mix(in srgb,var(--round-accent) 20%,transparent); }
.round-dialog::backdrop { background:#020407c9; }
.round-dialog[data-state="victory"] { --round-accent:var(--pink); }
.round-dialog[data-state="defeat"] { --round-accent:var(--red); }
.round-dialog:not([data-state="pause"]) { inset:auto 0 clamp(.6rem,4dvh,2rem); margin:0 auto;
	inline-size:min(25rem,calc(100% - 1.2rem)); padding:.95rem 1.2rem;
	background:#090d15ed; }
.round-dialog:not([data-state="pause"])::backdrop {
	background:linear-gradient(#02040718 35%,#02040799 100%); }
.round-dialog .kicker { color:var(--round-accent); font-size:.75rem; }
.round-dialog h2 { margin:.4rem 0; font-size:clamp(1.65rem,7vw,2.8rem);
	line-height:1.05; text-shadow:-2px 0 color-mix(in srgb,var(--round-accent) 55%,transparent); }
.round-dialog p { color:var(--dim); }
.round-actions { display:grid; gap:.75rem; margin:1.5rem auto 0; max-inline-size:20rem; }
.round-actions .action { --accent:var(--round-accent); }
.round-dialog[data-state="pause"] .action[data-action="menu"] { --accent:var(--pink); }
.round-dialog:not([data-state="pause"]) .round-actions { gap:.45rem; margin-top:.8rem; }
.round-dialog:not([data-state="pause"]) .face { min-height:2.6rem; }
.round-background { justify-self:center; border-color:transparent; min-height:2rem;
	padding:.25rem .5rem; color:var(--dim); background:transparent; }
.round-background:hover { color:#f4f7f8; }
@media (prefers-reduced-motion:no-preference) {
	.round-dialog:not([data-state="pause"]) { animation:result-in .55s ease-out both; }
	.round-dialog:not([data-state="pause"])::backdrop { animation:result-backdrop .55s ease-out both; }
}
@keyframes result-in { from { opacity:0; transform:translateY(.55rem); } }
@keyframes result-backdrop { from { opacity:0; } }
`;

const RoundDialogText = {
	pause: ["ЭФИР ПРИОСТАНОВЛЕН", "ПАУЗА", "Раунд продолжится с текущего момента."],
	victory: ["РЕЗУЛЬТАТ РАУНДА", "ПОБЕДА", "Раунд завершён."],
	defeat: ["РЕЗУЛЬТАТ РАУНДА", "ПОРАЖЕНИЕ", "Раунд завершён."],
};

const ArenaHudStyles = `
:host { z-index:10; pointer-events:none; margin:auto; background:transparent;
	width:min(100vw,177.778dvh); height:min(100dvh,56.25vw);
	--hud-inset:clamp(.4rem,2vmin,1.25rem); }
.arena-hud { position:absolute; inset:0; }
.hud-panel { background:#090e17ed; border:1px solid #4fe8ee66; border-radius:2px;
	box-shadow:inset 0 0 1rem #4fe8ee0d; }
.hud-round { position:absolute; inset:var(--hud-inset) auto auto var(--hud-inset); display:grid;
	grid-template-columns:auto auto; gap:.25rem .8rem; align-items:center; padding:.5rem .65rem; }
.hud-label { color:var(--dim); margin:0; font-size:.75rem; letter-spacing:.08em; }
.hud-time { display:block; color:var(--cyan); font-size:clamp(.9rem,2.6vmin,1.55rem);
	font-weight:700; font-variant-numeric:tabular-nums; }
.hud-hunters { grid-column:1/-1; color:var(--dim); }
.hud-hunters b { color:#f4f7f8; }
.hud-lives { grid-column:1/-1; display:flex; align-items:center; justify-content:space-between;
	gap:.45rem; border-top:1px solid #4fe8ee33; padding-top:.25rem; }
.hud-life-count { display:flex; align-items:center; gap:.2rem; color:var(--cyan);
	font-variant-numeric:tabular-nums; white-space:nowrap; }
.hud-life-count img { width:1.25rem; height:1.25rem; object-fit:contain; }
.hud-respawn { grid-column:1/-1; color:#ffc45b; font-variant-numeric:tabular-nums; margin:0; }
.hud-ammo { grid-column:1/-1; display:flex; align-items:baseline; justify-content:space-between;
	gap:.4rem; padding-top:.25rem; border-top:1px solid #4fe8ee33; }
.hud-ammo b { color:var(--cyan); font-variant-numeric:tabular-nums; white-space:nowrap; }
.hud-ammo[data-empty] b { color:#ffc45b; }
.hud-pause { min-height:2rem; padding:.25rem .55rem; pointer-events:auto;
	border-color:var(--cyan); color:#f4f7f8; background:#0c1a24; }
.hud-pause:hover,.hud-pause:focus-visible { background:#102b34; box-shadow:0 0 .65rem #4fe8ee55; }
.hud-pause:active { background:var(--cyan); color:#090e17; }
.hud-event { position:absolute; top:var(--hud-inset); left:50%; transform:translateX(-50%);
	width:min(32%,21rem); padding:.45rem .75rem; text-align:center; }
.hud-event p { margin:.12rem 0; }
.hud-event[data-warning] { border-color:#ffc45b; }
.hud-event[data-warning] .hud-label { color:#ffc45b; }
.hud-event-current { color:var(--cyan); font-weight:700; }
.hud-boost { position:absolute; inset:auto auto var(--hud-inset) 50%; width:min(48%,18rem);
	transform:translateX(-50%); padding:.4rem .65rem .5rem; }
.hud-boost-row { display:flex; justify-content:space-between; gap:.4rem; }
.hud-boost progress { appearance:none; display:block; width:100%; height:.42rem; margin-top:.3rem;
	border:0; border-radius:0; background:#263745; accent-color:var(--cyan); }
.hud-boost progress::-webkit-progress-bar { background:#263745; }
.hud-boost progress::-webkit-progress-value { background:var(--cyan); }
.hud-boost progress::-moz-progress-bar { background:var(--cyan); }
.hud-boost[data-recovering] { --cyan:#ffc45b; }
.hud-boost-track { position:relative; }
.hud-boost-track::after { content:""; position:absolute; inset:0; pointer-events:none;
	background:repeating-linear-gradient(90deg,transparent 0 calc(20% - 2px),#090e17 calc(20% - 2px) 20%); }
@media (max-width:40rem) {
	.hud-event { left:auto; right:var(--hud-inset); transform:none; width:min(47%,17rem); }
	.hud-round,.hud-event { padding:.25rem .4rem; }
	.hud-round { gap:.15rem .45rem; }
	.hud-pause { min-height:1.65rem; padding:.15rem .35rem; }
	.hud-label { font-size:.62rem; }
}
`;

export function MountArenaHud(onPause, lifeIcons, online = false) {
	const host = document.createElement("div");
	const root = host.attachShadow({ mode: "open" });
	root.innerHTML = `
		<style>${Styles}${ArenaHudStyles}</style>
		<div class="arena-hud" aria-label="Информация о раунде">
			<div class="hud-panel hud-round">
				<div><p class="hud-label">РАУНД</p><time class="hud-time"></time></div>
				<button type="button" class="hud-pause" title="${online ? "Меню матча" : "Пауза"} (Esc)">${online ? "МЕНЮ" : "Ⅱ ПАУЗА"}</button>
				<div class="hud-hunters">Охотники <b></b></div>
				<div class="hud-lives">
					<span class="hud-label"></span>
					<div class="hud-life-count"><img alt=""><img alt="" hidden><b></b></div>
				</div>
				<p class="hud-label hud-respawn" hidden></p>
				<div class="hud-ammo" hidden><span class="hud-label">БОЕЗАПАС</span><b></b></div>
			</div>
			<div class="hud-panel hud-event">
				<p class="hud-event-current" hidden></p>
				<p class="hud-label hud-event-countdown"></p>
				<p class="hud-event-next"></p>
			</div>
			<div class="hud-panel hud-boost">
				<div class="hud-boost-row"><span class="hud-label">ФОРСАЖ</span><span class="hud-boost-status"></span></div>
				<div class="hud-boost-track"><progress aria-label="Запас форсажа" max="100"></progress></div>
			</div>
		</div>`;
	const find = selector => root.querySelector(selector);
	const clock = find(".hud-time");
	const hunterCount = find(".hud-hunters b");
	const livesLabel = find(".hud-lives .hud-label");
	const livesCount = find(".hud-life-count b");
	const [fullLife, emptyLife] = root.querySelectorAll(".hud-life-count img");
	Promise.all([lifeIcons.full, lifeIcons.empty]).then(([full, empty]) => {
		fullLife.src = full;
		emptyLife.src = empty;
	}).catch(error => console.warn("Life icons unavailable", error));
	const respawn = find(".hud-respawn");
	const ammoRow = find(".hud-ammo");
	const ammoCount = find(".hud-ammo b");
	const event = find(".hud-event");
	const activeEvent = find(".hud-event-current");
	const countdown = find(".hud-event-countdown");
	const upcoming = find(".hud-event-next");
	const boost = find(".hud-boost");
	const boostStatus = find(".hud-boost-status");
	const boostBar = find("progress");
	find(".hud-pause").addEventListener("click", onPause);
	document.body.append(host);

	function SetText(element, value) {
		if (element.textContent !== value) element.textContent = value;
	}

	return {
		update({ timeLeft, hunters, hunterTotal, lives, livesTotal, teamLives, respawnStatus, currentEvent, nextEvent,
			eventTimeLeft, warning, boostCharge, recovering, ammo, ammoCapacity }) {
			const minutes = String(Math.floor(timeLeft / 60)).padStart(2, "0");
			const seconds = String(timeLeft % 60).padStart(2, "0");
			SetText(clock, `${minutes}:${seconds}`);
			SetText(hunterCount, hunters + " / " + hunterTotal);
			SetText(livesLabel, teamLives ? "ЖИЗНИ ОХОТНИКОВ" : "ЖИЗНИ");
			SetText(livesCount, lives + " / " + livesTotal);
			fullLife.hidden = lives === 0;
			emptyLife.hidden = lives > 0;
			respawn.hidden = !respawnStatus;
			SetText(respawn, respawnStatus);
			ammoRow.hidden = ammo === null;
			ammoRow.toggleAttribute("data-empty", ammo === 0);
			if (ammo !== null) SetText(ammoCount, ammo + " / " + ammoCapacity);
			event.hidden = !currentEvent && !nextEvent;
			activeEvent.hidden = !currentEvent;
			SetText(activeEvent, currentEvent);
			event.toggleAttribute("data-warning", warning);
			SetText(countdown, `СБОЙ СИГНАЛА ЧЕРЕЗ ${String(eventTimeLeft).padStart(2, "0")} С`);
			SetText(upcoming, nextEvent);
			boost.hidden = boostCharge === null;
			boost.toggleAttribute("data-recovering", recovering);
			SetText(boostStatus, recovering ? "Восстановление" : "");
			if (boostCharge !== null && boostBar.value !== boostCharge) boostBar.value = boostCharge;
		},
		remove: () => host.remove(),
	};
}

export function MountChannelTransition(switchLayout) {
	const host = document.createElement("div");
	const root = host.attachShadow({ mode: "open" });
	root.innerHTML = `
		<style>
			:host { display:contents; }
			dialog { position:fixed; inset:0; margin:0; padding:0; border:0;
				width:100%; height:100%; max-width:none; max-height:none; overflow:hidden;
				background:#404348; }
			canvas { display:block; width:100%; height:100%; image-rendering:pixelated; }
			dialog::after { content:""; position:absolute; inset:0; pointer-events:none;
				background:radial-gradient(ellipse at center,transparent 30%,#02030750),
					repeating-linear-gradient(0deg,#02030735 0 1px,transparent 1px 4px); }
		</style>
		<dialog aria-label="Переключение канала">
			<canvas width="240" height="135" aria-hidden="true"></canvas>
		</dialog>`;
	const dialog = root.querySelector("dialog");
	const noise = root.querySelector("canvas");
	const preference = matchMedia("(prefers-reduced-motion: reduce)");
	dialog.addEventListener("cancel", event => event.preventDefault());
	dialog.addEventListener("keydown", event => event.stopPropagation());

	DrawNoise(noise);
	document.body.append(host);
	dialog.showModal();

	let noiseTimer;
	function SyncMotion() {
		clearInterval(noiseTimer);
		if (!preference.matches) noiseTimer = setInterval(() => DrawNoise(noise), 80);
	}
	SyncMotion();
	preference.addEventListener("change", SyncMotion);
	const switchTimer = setTimeout(switchLayout, 1400);

	return () => {
		clearTimeout(switchTimer);
		clearInterval(noiseTimer);
		preference.removeEventListener("change", SyncMotion);
		dialog.close();
		host.remove();
	};
}

export function MountRoundDialog({ state, result = null, onResume, onMenu, backgroundPaused, onToggleBackground }) {
	const host = document.createElement("div");
	const root = host.attachShadow({ mode: "open" });
	const [caption, title, message] = RoundDialogText[state];
	const canResume = state === "pause";
	const winner = result?.winner === "monster" ? "Победил Монстр." : "Победили Охотники.";
	const summary = result ? (result.timedOut ? "Время раунда вышло. " : "") + winner : message;
	root.innerHTML = `
		<style>${Styles}${RoundDialogStyles}</style>
		<dialog class="round-dialog" data-state="${state}" aria-labelledby="round-title" aria-describedby="round-message">
			<div class="kicker">${caption}</div>
			<h2 id="round-title">${title}</h2>
			<p id="round-message">${summary}</p>
			<div class="round-actions">
				${canResume ? Action("resume", "ПРОДОЛЖИТЬ", "", "››") : ""}
				${Action("menu", "В ГЛАВНОЕ МЕНЮ", "", "‹")}
				${canResume ? "" : '<button class="round-background" type="button" data-action="background"></button>'}
			</div>
		</dialog>`;
	const dialog = root.querySelector("dialog");
	const buttons = [...dialog.querySelectorAll("button")];
	buttons[0].autofocus = true;
	const background = dialog.querySelector(".round-background");
	function UpdateBackgroundLabel(paused) {
		if (background) background.textContent = paused ? "ОЖИВИТЬ ФОН" : "ПРИОСТАНОВИТЬ ФОН";
	}
	UpdateBackgroundLabel(backgroundPaused);
	dialog.addEventListener("cancel", event => {
		event.preventDefault();
		if (canResume) onResume();
	});
	dialog.addEventListener("click", event => {
		const action = event.target.closest("button")?.dataset.action;
		if (action === "resume") onResume();
		if (action === "menu") onMenu();
		if (action === "background") UpdateBackgroundLabel(onToggleBackground());
	});
	dialog.addEventListener("keydown", event => {
		if (event.key !== "ArrowUp" && event.key !== "ArrowDown") return;
		event.preventDefault();
		const index = buttons.indexOf(root.activeElement);
		const step = event.key === "ArrowDown" ? 1 : -1;
		buttons[(index + step + buttons.length) % buttons.length].focus();
	});
	document.body.append(host);
	dialog.showModal();
	return () => {
		dialog.close();
		host.remove();
	};
}

export function MountOnlineArena(options) {
	return MountOnlineOverlay(options, Styles + RoundDialogStyles, Action);
}

export function MountMainMenu({ count, minCount, maxCount, lives, minLives, maxLives, musicVolume, effectsVolume,
	onCount, onLives, onMusicVolume, onEffectsVolume, onPlay, onInteract, onStandby, footage, online }) {
	const host = document.createElement("div");
	const root = host.attachShadow({ mode: "open" });
	root.innerHTML = `
		<style>${Styles}${RoomMenuStyles}</style>
		<div class="screen">
			<div class="backdrop" aria-hidden="true"></div>
			<div class="scan" aria-hidden="true"></div>
			<canvas class="noise" width="240" height="135" aria-hidden="true"></canvas>
			<div class="frame" aria-hidden="true"></div>
			<header>
				<span class="live">CH-00 LIVE</span>
				<div class="ticker" aria-label="Новости арены"><div class="track"></div></div>
			</header>
			<main>
				<span class="antenna" aria-hidden="true">[ ANTENNA 00 ]</span>
				<span class="tracking" aria-hidden="true">VHS-TRACKING</span>
				<div>
					<p class="kicker">PIRATE FREQUENCY // VEHICULAR COMBAT NETWORK</p>
					<h1 aria-label="CHANNEL ZERO"><canvas aria-hidden="true"></canvas><canvas class="logo-echo" aria-hidden="true"></canvas></h1>
					<p class="tagline">NO RULES. NO RE-RUNS. JUST SURVIVE.</p>
				</div>
				<div class="panel" data-panel="home">
					<p class="legend">SELECT TRANSMISSION</p>
					${Action("start", "START", "01", "››", "Начать")}
					${Action("online", "СЕТЕВАЯ ИГРА", "02", "››")}
					${Action("options", "OPTIONS", "03", "+", "Настройки")}
					${Action("exit", "EXIT", "04", "×", "Выход")}
				</div>
				<div class="panel" data-panel="roles" hidden>
					<p class="legend">ВЫБЕРИТЕ РОЛЬ</p>
					${Action("monster", "МОНСТР", "", "›")}
					${Action("hunter", "ОХОТНИК", "", "›")}
					${Range("hunter-count", "Охотников", minCount, maxCount)}
					${Range("hunter-lives", "Жизней на охотника", minLives, maxLives)}
					${Action("back", "НАЗАД", "", "‹")}
				</div>
				<div class="panel" data-panel="options" hidden>
					<h2 class="legend">НАСТРОЙКИ</h2>
					<label class="online-field" for="player-name">Имя для сетевой игры
						<input id="player-name" type="text" maxlength="24" autocomplete="nickname">
					</label>
					${Range("music-volume", "Музыка", 0, 100)}
					${Range("effects-volume", "Звуковые эффекты", 0, 100)}
					${Action("back", "НАЗАД", "", "‹")}
				</div>
				<div class="panel" data-panel="online" hidden>
					<h2 class="legend">СЕТЕВАЯ ИГРА</h2>
					<form class="online-form">
						<label class="online-field" for="online-code">Код комнаты
							<input id="online-code" type="text" maxlength="6" required
								autocomplete="off" autocapitalize="characters" spellcheck="false">
						</label>
						${Action("join-online", "ВОЙТИ ПО КОДУ", "", "›", "Войти по коду", "submit")}
						${Action("create-online", "СОЗДАТЬ КОМНАТУ", "", "›", "Создать комнату")}
					</form>
					<div class="online-lobby" hidden>
						<label class="online-field" for="room-share-code">Код для приглашения</label>
						<div class="online-share">
							<input id="room-share-code" readonly>
							<button type="button" class="online-copy">Скопировать</button>
						</div>
						<p class="online-copy-status" role="status"></p>
						<div class="online-roster-heading"><span>Игроки</span><span class="online-room-count"></span></div>
						<ul aria-label="Игроки в комнате"></ul>
						${Action("start-online", "Начать раунд", "", "›")}
					</div>
					<p class="online-status" role="status"></p>
					${Action("leave-online", "Покинуть комнату", "", "×")}
					${Action("back", "НАЗАД", "", "‹")}
				</div>
				<div class="panel" data-panel="exit" hidden>
					<p class="legend">SIGNAL LOST · ЭФИР ОСТАНОВЛЕН</p>
					${Action("back", "ВЕРНУТЬСЯ В ЭФИР", "", "›")}
				</div>
				<p class="hint">[ ↑ ↓ ] ВЫБОР &nbsp; [ ENTER ] ПОДТВЕРДИТЬ</p>
			</main>
			<footer aria-hidden="true">
				<div class="telemetry">
					<span><b>ARENA_07</b>BLACK FOG // STANDBY</span>
					<span><b>CH-00 // LIVE</b>UNLICENSED BROADCAST</span>
				</div>
				<div class="wave"></div>
			</footer>
		</div>`;
	const find = selector => root.querySelector(selector);
	const name = find("#player-name");
	name.value = online.name;
	name.addEventListener("input", () => online.onName(name.value));
	const updateRoom = BindRoomMenu(root, online);
	const screen = find(".screen");
	const track = find(".track");
	const preference = matchMedia("(prefers-reduced-motion: reduce)");
	let video;
	let activePanel = "home";
	let offset = 0;
	let previousTime = null;
	let interferenceAt = 0;
	let frame = 0;
	let queue = [];
	let lastHeadline;

	for (let index = 0; index < 700; index++) {
		const bar = document.createElement("i");
		const envelope = Math.abs(Math.sin(index * .075) * Math.cos(index * .024));
		bar.style.setProperty("--height", `${2 + envelope * Math.random() * 14}px`);
		find(".wave").append(bar);
	}
	for (const logo of root.querySelectorAll("h1 canvas")) DrawLogo(logo);
	DrawNoise(find(".noise"));

	function FillTicker() {
		const width = find(".ticker").clientWidth;
		while (width && track.scrollWidth - offset < width + 600) {
			if (!queue.length) {
				queue = [...Headlines];
				for (let index = queue.length - 1; index > 0; index--) {
					const swap = Math.floor(Math.random() * (index + 1));
					[queue[index], queue[swap]] = [queue[swap], queue[index]];
				}
				if (queue.at(-1) === lastHeadline) queue.unshift(queue.pop());
			}
			lastHeadline = queue.pop();
			const item = document.createElement("span");
			item.textContent = `${lastHeadline} •`;
			track.append(item);
		}
	}

	function Animate(time) {
		if (!interferenceAt) interferenceAt = time + 3500 + Math.random() * 4000;
		if (previousTime !== null) offset += Math.min(time - previousTime, 50) * .066;
		previousTime = time;
		while (track.firstElementChild && offset >= track.firstElementChild.offsetWidth) {
			offset -= track.firstElementChild.offsetWidth;
			track.firstElementChild.remove();
		}
		FillTicker();
		track.style.transform = `translateX(${-offset}px)`;
		screen.classList.toggle("interference", time >= interferenceAt && time < interferenceAt + 155);
		if (time >= interferenceAt + 155) interferenceAt = time + 3500 + Math.random() * 6000;
		frame = requestAnimationFrame(Animate);
	}

	function SyncMotion() {
		const running = !preference.matches && activePanel !== "exit";
		cancelAnimationFrame(frame);
		frame = 0;
		previousTime = null;
		interferenceAt = 0;
		screen.classList.remove("interference");
		if (running) {
			frame = requestAnimationFrame(Animate);
			video?.play().catch(() => {});
		} else {
			video?.pause();
		}
	}

	function ShowPanel(name, focusAction) {
		if ((activePanel === "exit") !== (name === "exit")) onStandby(name === "exit");
		activePanel = name;
		screen.classList.toggle("standby", name === "exit");
		find(".live").textContent = name === "exit" ? "CH-00 OFFLINE" : "CH-00 LIVE";
		for (const panel of root.querySelectorAll(".panel")) panel.hidden = panel.dataset.panel !== name;
		const panel = find(`[data-panel="${name}"]`);
		const firstControl = panel.querySelector("button, input");
		(panel.querySelector(`[data-action="${focusAction}"]`) ?? firstControl).focus();
		find(".hint").textContent = name === "options"
			? "[ TAB ] ВЫБОР   [ ← → ] ГРОМКОСТЬ   [ ESC ] НАЗАД"
			: name === "roles" ? "[ ↑ ↓ ] РОЛЬ   [ TAB ] ПАРАМЕТРЫ   [ ESC ] НАЗАД"
				: "[ ↑ ↓ ] ВЫБОР   [ ENTER ] ПОДТВЕРДИТЬ";
		SyncMotion();
	}

	BindRange(find("#hunter-count"), count, onCount);
	BindRange(find("#hunter-lives"), lives, onLives);
	BindRange(find("#music-volume"), musicVolume, onMusicVolume, "%");
	BindRange(find("#effects-volume"), effectsVolume, onEffectsVolume, "%");
	let previousAction = "start";
	let joining = false;
	root.addEventListener("click", event => {
		const button = event.target.closest("button");
		if (!button) return;
		onInteract();
		const action = button.dataset.action;
		if (action === "back") {
			if (activePanel === "online") online.onLeave();
			ShowPanel("home", previousAction);
		}
		if (action === "start" || action === "options" || action === "exit" || action === "online") {
			previousAction = action;
			ShowPanel(action === "start" ? "roles" : action);
		}
		if (!joining && (action === "monster" || action === "hunter")) {
			joining = true;
			onPlay(action);
		}
	});
	function OnMenuKeydown(event) {
		if (event.key === "Escape" && activePanel !== "home") {
			event.preventDefault();
			if (activePanel === "online") online.onLeave();
			ShowPanel("home", previousAction);
		}
		if (root.activeElement?.matches("input") || !["ArrowUp", "ArrowDown"].includes(event.key)) return;
		const buttons = [...find(`[data-panel="${activePanel}"]`).querySelectorAll("button")]
			.filter(button => !button.disabled && button.getClientRects().length && !button.closest("[inert]"));
		if (!buttons.length) return;
		const index = buttons.indexOf(root.activeElement);
		event.preventDefault();
		const step = event.key === "ArrowDown" ? 1 : -1;
		const next = index < 0
			? (step > 0 ? buttons[0] : buttons.at(-1))
			: buttons[(index + step + buttons.length) % buttons.length];
		next.focus();
	}

	document.body.append(host);
	FillTicker();
	const resize = new ResizeObserver(FillTicker);
	resize.observe(find(".ticker"));
	document.addEventListener("keydown", OnMenuKeydown);
	preference.addEventListener("change", SyncMotion);
	updateRoom(online.state);
	ShowPanel(online.state.message ? "online" : "home", online.state.message ? "create-online" : "start");
	footage?.then(url => {
		if (!host.isConnected) return;
		video = CreateFootage(find(".backdrop"), url);
		SyncMotion();
	}).catch(error => console.warn("Menu footage unavailable", error));

	const remove = () => {
		cancelAnimationFrame(frame);
		document.removeEventListener("keydown", OnMenuKeydown);
		preference.removeEventListener("change", SyncMotion);
		resize.disconnect();
		video?.pause();
		host.remove();
	};
	return { remove, updateRoom };
}

function Range(id, label, min, max) {
	return `<div class="range-field">
		<label for="${id}">${label}</label>
		<output class="range-value" for="${id}" aria-hidden="true"></output>
		<input class="range-input" id="${id}" type="range" min="${min}" max="${max}" step="1">
	</div>`;
}

function BindRange(input, value, update, unit = "") {
	const output = input.parentElement.querySelector("output");
	const min = Number(input.min);
	const max = Number(input.max);

	function RenderValue() {
		const displayValue = input.value + unit;
		const progress = (input.valueAsNumber - min) / (max - min);
		output.value = displayValue;
		input.style.setProperty("--range-fill", `${progress * 100}%`);
		if (unit) input.setAttribute("aria-valuetext", displayValue);
	}

	input.value = String(value);
	RenderValue();
	input.addEventListener("input", () => {
		RenderValue();
		update(input.valueAsNumber);
	});
}

function Action(action, text, number, arrow, label = text, type = "button") {
	return `<button class="action" type="${type}" data-action="${action}" aria-label="${label}">
		<span class="face"><small aria-hidden="true">${number}</small>${text}<small aria-hidden="true">${arrow}</small></span>
	</button>`;
}

function DrawLogo(canvas) {
	const glyphs = {
		C: [14, 17, 16, 16, 16, 17, 14],
		H: [17, 17, 17, 31, 17, 17, 17],
		A: [14, 17, 17, 31, 17, 17, 17],
		N: [17, 25, 25, 21, 19, 19, 17],
		E: [31, 16, 16, 30, 16, 16, 31],
		L: [16, 16, 16, 16, 16, 16, 31],
		Z: [31, 1, 2, 4, 8, 16, 31],
		R: [30, 17, 17, 30, 20, 18, 17],
		O: [14, 17, 17, 17, 17, 17, 14],
	};
	const title = "CHANNEL ZERO";
	canvas.width = (title.length * 8 - 2) * 4;
	canvas.height = 40;
	const context = canvas.getContext("2d");
	for (const [color, offset] of [["#00dce9", 0], ["#ff3188", 2], ["#f9fdff", 1]]) {
		context.fillStyle = color;
		for (const [index, character] of [...title].entries()) {
			glyphs[character]?.forEach((row, y) => {
				for (let x = 0; x < 5; x++) {
					if (row & (16 >> x)) context.fillRect((index * 8 + x) * 4 + offset, (y + 1) * 4, 8, 8);
				}
			});
		}
	}
}
function DrawNoise(canvas) {
	const context = canvas.getContext("2d");
	const pixels = context.createImageData(canvas.width, canvas.height);
	for (let index = 0; index < pixels.data.length; index += 4) {
		const value = Math.random() * 255;
		pixels.data[index] = value;
		pixels.data[index + 1] = value;
		pixels.data[index + 2] = value;
		pixels.data[index + 3] = 255;
	}
	context.putImageData(pixels, 0, 0);
}

function CreateFootage(container, url) {
	const video = document.createElement("video");
	video.muted = true;
	video.playsInline = true;
	video.loop = true;
	video.src = url;
	container.append(video);
	return video;
}
