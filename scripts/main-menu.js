const Headlines = [
	"АРЕНА 07 ЗАКРЫТА ИЗ-ЗА ЧЁРНОГО ТУМАНА", "ДРОНЫ НА ТРАССЕ ПОТЕРЯЛИ СИГНАЛ",
	"В ХРОМОВОМ РАЙОНЕ ВВЕДЁН КОМЕНДАНТСКИЙ ЧАС", "КОЛОННА ОХОТНИКОВ ВОШЛА В СЕКТОР 09",
	"ПИРАТЫ ПЕРЕХВАТИЛИ ГОРОДСКОЙ ЭФИР", "С РАССВЕТА ТОПЛИВО ВЫДАЮТ ПО ТАЛОНАМ",
	"ПЕРЕД СТАРТОМ ИЗМЕНЕНА КОНФИГУРАЦИЯ ТРАССЫ", "РЕМОНТНЫЕ БРИГАДЫ ОТОЗВАНЫ В БОКСЫ",
	"ОРБИТАЛЬНЫЙ РЕТРАНСЛЯТОР СКРЫЛСЯ ЗА ГОРИЗОНТОМ", "В СЕКТОРЕ 03 ОБНАРУЖЕН СИГНАЛ ВЫЖИВШЕГО",
	"ИЗ ПРОДАЖИ ИЗЪЯТЫ НЕЛЕГАЛЬНЫЕ ЩИТЫ", "НЕОНОВАЯ СЕТЬ РАБОТАЕТ ОТ РЕЗЕРВНОГО ПИТАНИЯ",
	"ЗРИТЕЛИ ПОДКЛЮЧАЮТСЯ ИЗ МЁРТВОЙ ЗОНЫ", "ВЪЕЗД В БОКСЫ ЗАКРЫТ ДО ПОСЛЕДНЕГО КРУГА",
	"НА ПОСТУ 12 ИЗЪЯТЫ КОНТРАБАНДНЫЕ ШИНЫ", "МОНСТРЫ ДОПУЩЕНЫ К ВЕЧЕРНЕМУ ЗАЕЗДУ",
	"ПОД ТРАССОЙ ЗАФИКСИРОВАН СКАЧОК НАПРЯЖЕНИЯ", "ГОРОДСКОЙ КАНАЛ ОПРОВЕРГАЕТ ОТКЛЮЧЕНИЕ СВЕТА",
	"СУДЕЙСКИЕ ДРОНЫ ПОТЕРЯЛИ ЛИДЕРА", "ПРИЁМ СТАВОК ПРЕКРАЩАЕТСЯ ПЕРЕД СТАРТОМ",
	"ИЗ ТОННЕЛЯ СЛЫШЕН РЁВ НЕИЗВЕСТНОГО ДВИГАТЕЛЯ", "ТЕЛЕБАШНЯ ПЕРЕШЛА НА РЕЗЕРВНОЕ ПИТАНИЕ",
	"МЕДИЦИНСКИЕ ДРОНЫ ДЕЖУРЯТ У ВОРОТ 04", "СБРОС ЗАПЧАСТЕЙ ОЖИДАЕТСЯ ПОСЛЕ ПОЛУНОЧИ",
	"ДАТЧИКИ ТРАССЫ ОБНАРУЖИЛИ ВТОРОЙ ИСТОЧНИК ТЕПЛА", "НА ВОСТОЧНОЙ ТРИБУНЕ ПОГАСЛИ ПРОЖЕКТОРЫ",
	"ГРУЗОВЫЕ ПОЕЗДА ПУЩЕНЫ В ОБХОД АРЕНЫ", "В БОКСАХ ПОЙМАЛИ ПРИЗРАЧНЫЙ СИГНАЛ",
	"КОМИССИЯ АННУЛИРОВАЛА ИТОГИ РАУНДА", "ПИРАТЫ ЗАХВАТИЛИ КАНАЛ СВЯЗИ",
	"В НИЖНИХ РАЙОНАХ НЕ ХВАТАЕТ ОХЛАЖДАЮЩЕЙ ЖИДКОСТИ", "ОХОТНИКИ СОБЛЮДАЮТ РАДИОМОЛЧАНИЕ",
	"РЕМОНТНИКИ ЗАПРОСИЛИ НОВУЮ ЧАСТОТУ", "ТЕПЛОВИЗОРЫ ПЕРЕШЛИ В НОЧНОЙ РЕЖИМ",
	"ПОД ТРИБУНОЙ НАЙДЕН АВАРИЙНЫЙ ПЕРЕДАТЧИК", "CHANNEL ZERO УДЕРЖИВАЕТ ЧАСТОТУ",
];

// Ресурсы из файлов Construct общие для меню, HUD и итогов.
export function LoadInterfaceAssets(assets) {
	const images = {
		round: "frame.png", alert: "ui_alert_banner.png",
		victory: "ui_victory_screen.png", defeat: "ui_defeat_screen.png",
		full: "hud_life_full.png", half: "hud_life_half.png", empty: "hud_life_empty.png",
		hunter: "hunter-track.png", strength: "hunter-fill.png",
	};
	for (const action of ["start", "options", "exit"]) {
		images[action] = `btn_${action}.png`;
		images[action + "-hover"] = `btn_${action}_hover.png`;
	}
	for (const [key, file] of Object.entries(images)) {
		assets.getProjectFileUrl(file).then(url => {
			document.documentElement.style.setProperty("--cz-" + key, `url("${url}")`);
		}).catch(error => console.warn(file, error));
	}
	assets.getProjectFileUrl("hud-orbitron.ttf").then(async url => {
		const font = new FontFace("Orbitron", `url("${url}")`, { weight: "400 900" });
		document.fonts.add(await font.load());
	}).catch(error => console.warn("Orbitron", error));
}

const Styles = `
:host { position:fixed; inset:0; z-index:1000; display:block; color:#f4f7f8; user-select:none;
	background:#030407; font: 500 .76rem/1.4 Orbitron, "Bahnschrift", Arial, sans-serif;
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
.track span { white-space:pre; }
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
.face { min-height:3.35rem; padding:.65rem .85rem; display:grid;
	grid-template-columns:2.2rem 1fr 2.2rem; align-items:center; text-align:center;
	border:1px solid var(--accent); border-radius:2px; background:#090b12dd;
	box-shadow:inset 0 0 1rem color-mix(in srgb,var(--accent) 10%,transparent);
	font-size:clamp(.88rem,3vw,1.36rem); font-weight:900; letter-spacing:.075em; }
.face small { color:var(--accent); font-size:.9rem; }
.face small:last-child { font:700 1.65rem/1 Arial, sans-serif; }
.action:hover .face,.action:focus .face {
	background:color-mix(in srgb,var(--accent) 15%,#070a11);
	box-shadow:0 0 .8rem color-mix(in srgb,var(--accent) 36%,transparent); }
[data-panel="home"] [data-action="start"] { --art:var(--cz-start); --hover:var(--cz-start-hover); }
[data-panel="home"] [data-action="options"] { --art:var(--cz-options); --hover:var(--cz-options-hover); }
[data-panel="home"] [data-action="exit"] { --art:var(--cz-exit); --hover:var(--cz-exit-hover); }
[data-panel="home"] .action .face { padding-inline:8%; border:0; box-shadow:none;
	background:var(--art,linear-gradient(#121a26,#121a26)) center 44% / 100% 158% no-repeat; }
[data-panel="home"] .action:is(:hover,:focus-visible) .face { background-image:var(--hover,var(--art)); }
[data-panel="options"] { width:min(100%,24rem); }
[data-panel="roles"] { gap:.65rem; }
[data-panel="maps"] { gap:.65rem; width:min(100%,24rem); }
.map-link,.map-all { display:flex; align-items:center; justify-content:space-between; gap:.75rem;
	min-height:2.75rem; padding:.65rem 1rem; text-align:left; font-size:1rem; font-weight:600;
	border:1px solid #38515c; background:#090b12dd; }
.map-link:hover,.map-all:not(:disabled):hover { border-color:var(--cyan); background:#11232d; }
.map-summary { color:var(--cyan); font-size:.85rem; white-space:nowrap; }
.map-list { display:grid; gap:.5rem; max-height:min(35vh,18rem); overflow:auto; padding:4px; margin:-4px; }
.map-option { display:flex; align-items:center; gap:.75rem; min-height:3rem; padding:.65rem 1rem;
	text-align:left; font-size:1rem; border:1px solid #38515c; background:#090b12dd; cursor:pointer; }
.map-option:has(:checked) { border-color:var(--cyan); background:#0d2129; }
.map-option:has(:focus-visible) { outline:2px solid white; outline-offset:-3px; }
.map-option input { width:1.15rem; height:1.15rem; margin:0; flex:none; accent-color:var(--cyan); cursor:pointer; }
.map-option input:disabled { opacity:1; cursor:default; }
.map-all:disabled { color:var(--dim); cursor:default; }
.map-note { margin:0; color:var(--dim); font-size:.8rem; }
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
@media (max-height:54rem) {
	main:has(.panel:not([data-panel="home"]):not([hidden])) { padding-block:1rem; }
	main:has(.panel:not([data-panel="home"]):not([hidden])) > div:first-of-type { display:none; }
	footer { gap:.6rem; }
}
@media (max-height:40rem) {
	main { padding-block:1.25rem; gap:1rem; }
	.antenna,.tracking,.telemetry,.frame,.wave { display:none; }
	footer { gap:.4rem; }
	h1 { width:min(61vw,46rem); }
	.map-list { max-height:40vh; }
}
@media (max-height:31rem) {
	main,main:has(.panel:not([data-panel="home"]):not([hidden])) { padding-block:.5rem; }
	.kicker,.tagline { display:none; }
	footer { padding-bottom:.35rem; }
	.panel { gap:.45rem; }
	.range-field { padding:.45rem .75rem .25rem; gap:0 .5rem; }
	.range-input { block-size:2rem; }
	.face { min-height:2.75rem; padding-block:.35rem; }
	.map-option,.map-all,.map-link { min-height:2.4rem; padding:.4rem .65rem; }
	.map-list { gap:.25rem; max-height:32vh; }
}
@media (max-height:31rem) and (min-width:36rem) {
	[data-panel="roles"] { width:min(100%,36rem); grid-template-columns:1fr 1fr; gap:.45rem 1rem; }
	[data-panel="roles"] .legend { grid-column:1/-1; }
	[data-panel="roles"] .range-field { grid-column:2; grid-row:2; }
	[data-panel="roles"] .range-field + .range-field { grid-row:3; }
	[data-panel="roles"] .map-link { grid-column:2; grid-row:4; }
	[data-panel="roles"] [data-action="back"] { grid-column:1; grid-row:4; }
	[data-panel="maps"] { width:min(100%,36rem); }
	.map-list { grid-template-columns:1fr 1fr; }
}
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
.round-dialog:not([data-state="pause"]) h2 {
	display:grid; place-items:center; aspect-ratio:3.35; margin:.6rem 0;
	font-size:clamp(.95rem,5vw,1.65rem); color:#fff; text-shadow:0 2px 3px #000;
	background:var(--art,none) center / 100% 158% no-repeat; }
.round-dialog[data-state="victory"] h2 { --art:var(--cz-victory); }
.round-dialog[data-state="defeat"] h2 { --art:var(--cz-defeat); }
.round-dialog p { color:var(--dim); }
.round-actions { display:grid; gap:.75rem; margin:1.5rem auto 0; max-inline-size:20rem; }
.round-actions .action { --accent:var(--round-accent); }
.round-dialog[data-state="pause"] .action[data-action="menu"] { --accent:var(--pink); }
.round-dialog:not([data-state="pause"]) .round-actions { gap:.45rem; margin-top:.8rem; }
.round-dialog:not([data-state="pause"]) .face { min-height:2.6rem; }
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
	width:min(100vw,177.778dvh); height:min(100dvh,56.25vw); container-type:inline-size; }
.arena-hud { position:absolute; inset:0; font-size:clamp(11px,1.12cqw,17px);
	font-weight:600; line-height:1.2; text-shadow:0 1px 3px #000; }
.hud-column { position:absolute; top:2%; width:29%; max-width:16em; display:grid; gap:.3em; }
.hud-left { left:1%; }
.hud-center { left:50%; transform:translateX(-50%); width:35%; max-width:19em; }
.hud-panel { display:grid; gap:.32em; padding:.45em .65em; color:#f4f7f8;
	border:1px solid #4fe8ee80; background:#090e17ed; }
.hud-row { display:flex; align-items:center; justify-content:space-between; gap:.25em; }
.hud-row b { color:var(--cyan); white-space:nowrap; }
.hud-life-count { display:flex; align-items:center; gap:.25em; }
.hud-life-count::before { content:""; width:2em; height:2em; background:var(--cz-full) center/contain no-repeat; }
.hud-life-count[data-empty]::before { background-image:var(--cz-empty); }
.hud-respawn,.hud-ammo[data-empty] b { color:#ffc45b; }
.hud-pause { position:absolute; top:2%; right:1%; width:clamp(34px,3em,52px); aspect-ratio:1;
	display:grid; place-items:center; padding:0; pointer-events:auto; color:var(--cyan); }
.hud-pause::before { content:""; width:13%; height:43%; border-inline:solid currentColor;
	border-inline-width:clamp(4px,.34em,6px); box-sizing:content-box; }
.hud-pause:hover,.hud-pause:focus-visible { background:#164553; }
.hud-round { display:grid; justify-items:center; align-content:center; gap:.2em; min-height:5.5em;
	background:var(--cz-round,linear-gradient(#090e17,#090e17)) 51% 42% / 109% 136% no-repeat; }
.hud-time { color:var(--cyan); font-size:1.58em; font-weight:800; letter-spacing:.04em; }
.hud-roster { display:flex; justify-content:center; width:80%; gap:1%; }
.hud-roster i { flex:0 1 1.9em; aspect-ratio:1; background:center/contain no-repeat; }
.hud-roster [data-state="full"] { background-image:var(--cz-full); }
.hud-roster [data-state="half"] { background-image:var(--cz-half); }
.hud-roster [data-state="empty"] { background-image:var(--cz-empty); }
.hud-event { display:grid; align-items:center; min-height:3.8em; text-align:center;
	background:var(--cz-alert,linear-gradient(#090e17,#090e17)) center/100% 120% no-repeat;
	font-weight:700; color:var(--cyan); }
.hud-event[data-warning] { color:#ffda74; }
.hud-event span { background:#090e17; margin:0 12%; padding:.1em 0; font-size:.92em; }
.hud-meter { height:.75em; display:flex; align-items:center; background:#263745; }
.hud-meter i { display:block; height:100%; background:var(--cyan); }
.hud-player { background:var(--cz-hunter) center/100% 100%; }
.hud-player i { background:var(--cz-strength) center/100% 100%; }
.hud-boost[data-recovering] { --cyan:#ffc45b; }
.hud-boost .hud-meter { height:.4em; margin-top:.25em; }
@container (max-width:620px) {
	.hud-panel { padding:.28em .32em; }
	.hud-round { min-height:4.7em; }
	.hud-time { font-size:1.25em; }
	.hud-row,.hud-respawn { font-size:.9em; }
	.hud-event { min-height:3.6em; }
	.hud-event span { margin:0 7%; }

	.hud-long { display:none; }
}
@container (max-width:380px) {
	.hud-panel { padding:.25em .15em; }

	.hud-row { gap:.1em; flex-wrap:wrap; }
	.hud-lives { justify-content:center; }
	.hud-life-count::before { width:1.45em; height:1.45em; }
	.hud-event span { margin:0 4%; }
}
`;

export function MountArenaHud(onPause) {
	const host = document.createElement("div");
	const root = host.attachShadow({ mode: "open" });
	root.innerHTML = `
		<style>${Styles}${ArenaHudStyles}</style>
		<div class="arena-hud" aria-label="Информация о раунде">
			<div class="hud-column hud-left">
				<div class="hud-panel">
					<div class="hud-personal">
						<div class="hud-row">Охотник <b></b></div>
						<div class="hud-meter hud-player"><i></i></div>
					</div>
					<div class="hud-row hud-lives">
						<span>Жизни<span class="hud-long"> команды</span></span>
						<b class="hud-life-count"></b>
					</div>
					<div class="hud-respawn" hidden></div>
					<div class="hud-row hud-ammo" hidden><span>Патроны</span><b></b></div>
					<div class="hud-boost" hidden>
						<div class="hud-row"><span>Форсаж</span><b></b></div>
						<div class="hud-meter"><i></i></div>
					</div>
				</div>
			</div>
			<div class="hud-column hud-center">
				<div class="hud-round">
					<time class="hud-time" aria-label="Время матча"></time>
					<div class="hud-roster" role="group" aria-label="Состояние охотников"></div>
				</div>
				<div class="hud-event" role="status" hidden><span></span></div>
			</div>
			<button type="button" class="hud-pause" aria-label="Пауза" title="Пауза"></button>
		</div>`;
	const find = selector => root.querySelector(selector);
	const roster = find(".hud-roster");
	const descriptions = { full: "в бою", half: "ожидает возрождения", empty: "выбыл" };
	function UpdateRoster(states) {
		while (roster.childElementCount < states.length) roster.append(document.createElement("i"));
		while (roster.childElementCount > states.length) roster.lastElementChild.remove();
		states.forEach((state, index) => {
			const icon = roster.children[index];
			if (icon.dataset.state === state) return;
			icon.dataset.state = state;
			icon.setAttribute("role", "img");
			icon.title = `Охотник ${index + 1} — ${descriptions[state]}`;
			icon.setAttribute("aria-label", icon.title);
		});
	}

	const clock = find(".hud-time");
	const team = find(".hud-lives .hud-long");
	const livesCount = find(".hud-life-count");
	const respawn = find(".hud-respawn");
	const ammoRow = find(".hud-ammo");
	const ammoCount = find(".hud-ammo b");
	const event = find(".hud-event");
	const message = find(".hud-event span");
	const personal = find(".hud-personal");
	const boost = find(".hud-boost");
	const pause = find(".hud-pause");
	pause.addEventListener("pointerdown", event => {
		// Не отдаём нажатие игровому полю и не оставляем фокус на кнопке после паузы.
		event.preventDefault();
		event.stopPropagation();
	});
	pause.addEventListener("click", () => {
		pause.blur();
		onPause();
	});
	document.body.append(host);

	function SetText(element, value) {
		if (element.textContent !== value) element.textContent = value;
	}

	function Meter(selector) {
		const fill = find(selector + " i");
		const label = find(selector + " b");
		return (fraction, recovering = false) => {
			const percent = Math.min(100, Math.max(0, Math.ceil(fraction * 100 - 1e-8))) + "%";
			if (fill.style.width !== percent) fill.style.width = percent;
			SetText(label, recovering ? "↻ " + percent : percent);
		};
	}
	const hunterHealth = Meter(".hud-personal");
	const charge = Meter(".hud-boost");

	return {
		contains(target) {
			return host.contains(target);
		},
		update({ timeLeft, hunterStates, lives, livesTotal, teamLives, respawnStatus, currentEvent, nextEvent,
			eventTimeLeft, warning, boostCharge, recovering, ammo, ammoCapacity, playerHp }) {
			const minutes = String(Math.floor(timeLeft / 60)).padStart(2, "0");
			const seconds = String(timeLeft % 60).padStart(2, "0");
			SetText(clock, `${minutes}:${seconds}`);
			UpdateRoster(hunterStates);
			personal.hidden = playerHp === null;
			if (playerHp !== null) hunterHealth(playerHp);
			team.hidden = !teamLives;
			SetText(livesCount, lives + " / " + livesTotal);
			livesCount.toggleAttribute("data-empty", lives === 0);
			respawn.hidden = !respawnStatus;
			SetText(respawn, respawnStatus);
			ammoRow.hidden = ammo === null;
			ammoRow.toggleAttribute("data-empty", ammo === 0);
			if (ammo !== null) SetText(ammoCount, ammo + " / " + ammoCapacity);
			const pending = warning && nextEvent;
			event.hidden = !currentEvent && !pending;
			event.toggleAttribute("data-warning", !!pending);
			SetText(message, pending ? `${nextEvent} через ${eventTimeLeft} с` : currentEvent);
			boost.hidden = boostCharge === null;
			boost.toggleAttribute("data-recovering", recovering);
			if (boostCharge !== null) charge(boostCharge / 100, recovering);
		},
		remove() {
			host.remove();
		},
	};
}

export function MountStudioIntro(assets, onComplete) {
	const host = document.createElement("div");
	const root = host.attachShadow({ mode: "open" });
	root.innerHTML = `
		<style>
			:host { position:fixed; inset:0; z-index:1000; display:grid; place-items:center; background:#080808; }
			video { width:min(88vw, 76dvh, 72rem); height:auto; }
		</style>
		<video aria-label="Cashgrab Studios"></video>`;
	const video = root.querySelector("video");
	video.muted = true;
	video.playsInline = true;
	const preference = matchMedia("(prefers-reduced-motion: reduce)");
	let timeout;

	function remove() {
		clearTimeout(timeout);
		document.removeEventListener("keydown", onKeydown);
		preference.removeEventListener("change", finish);
		video.pause();
		host.remove();
	}

	function finish() {
		if (!host.isConnected) return;
		remove();
		onComplete();
	}

	function onKeydown(event) {
		if (event.key === "Enter" || event.key === " " || event.key === "Escape") {
			event.preventDefault();
			finish();
		}
	}

	function waitForPlayback() {
		clearTimeout(timeout);
		timeout = setTimeout(finish, 5000);
	}

	document.addEventListener("keydown", onKeydown);
	preference.addEventListener("change", finish);
	video.addEventListener("ended", finish);
	video.addEventListener("error", finish);
	video.addEventListener("waiting", waitForPlayback);
	video.addEventListener("playing", () => clearTimeout(timeout));
	document.body.append(host);
	waitForPlayback();
	assets.getProjectFileUrl("studio-intro.webm").then(url => {
		if (!host.isConnected) return;
		video.src = url;
		return video.play();
	}).catch(finish);
	return { remove };
}

export function MountChannelTransition(switchLayout) {
	const host = document.createElement("div");
	const root = host.attachShadow({ mode: "open" });
	root.innerHTML = `
		<style>
			:host { display:contents; }
			dialog { position:fixed; inset:0; margin:0; padding:0; border:0;
				width:100%; height:100%; max-width:none; max-height:none; overflow:hidden;
				background:#030407; }
			dialog::backdrop { background:#030407; }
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

	const startedAt = performance.now();
	const minimumDuration = 1400;
	let noiseTimer;
	let revealTimer;
	let revealFrame;
	function SyncMotion() {
		clearInterval(noiseTimer);
		if (!preference.matches) noiseTimer = setInterval(() => DrawNoise(noise), 80);
	}
	SyncMotion();
	preference.addEventListener("change", SyncMotion);
	// Начинаем загрузку, когда шум уже появился, и продолжаем показывать его до готовности сцены.
	const switchTimer = setTimeout(switchLayout, 240);

	return {
		reveal(onReveal) {
			// Даём браузеру вывести отрисованную под шумом сцену перед закрытием диалога.
			revealFrame = requestAnimationFrame(() => {
				revealFrame = requestAnimationFrame(() => {
					const remaining = Math.max(0, minimumDuration - (performance.now() - startedAt));
					revealTimer = setTimeout(onReveal, remaining);
				});
			});
		},
		close() {
			clearTimeout(switchTimer);
			clearTimeout(revealTimer);
			cancelAnimationFrame(revealFrame);
			clearInterval(noiseTimer);
			preference.removeEventListener("change", SyncMotion);
			dialog.close();
			host.remove();
		},
	};
}

export function MountRoundDialog({ state, result = null, onResume, onMenu }) {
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
			</div>
		</dialog>`;
	const dialog = root.querySelector("dialog");
	const buttons = [...dialog.querySelectorAll("button")];
	buttons[0].autofocus = true;
	dialog.addEventListener("cancel", event => {
		event.preventDefault();
		if (canResume) onResume();
	});
	dialog.addEventListener("click", event => {
		const action = event.target.closest("button")?.dataset.action;
		if (action === "resume") onResume();
		if (action === "menu") onMenu();
	});
	dialog.addEventListener("keydown", event => {
		if (event.repeat && (event.key === "Enter" || event.key === " ")) event.preventDefault();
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

// Склейки menu-background в секундах. На границе цикла погоня продолжается без склейки.
const MenuCuts = [3.5, 8.1, 11.617, 15.3, 19.367, 23.383, 27.017, 31.417, 36.233, 39.417, 43.8];
const InterferenceDuration = 0.155;

export function MountMainMenu({ count, minCount, maxCount, lives, minLives, maxLives, musicVolume, effectsVolume,
	arenas, selectedArenaIds, onArenas, onCount, onLives, onMusicVolume, onEffectsVolume, onPlay, onInteract, onStandby, footage }) {
	const host = document.createElement("div");
	const root = host.attachShadow({ mode: "open" });
	root.innerHTML = `
		<style>${Styles}</style>
		<div class="screen">
			<div class="backdrop" aria-hidden="true"></div>
			<div class="scan" aria-hidden="true"></div>
			<canvas class="noise" width="240" height="135" aria-hidden="true"></canvas>
			<div class="frame" aria-hidden="true"></div>
			<header>
				<span class="live">КАНАЛ 00 • ЭФИР</span>
				<div class="ticker" aria-label="Новости арены"><div class="track"></div></div>
			</header>
			<main>
				<span class="antenna" aria-hidden="true">[ АНТЕННА 00 ]</span>
				<span class="tracking" aria-hidden="true">ТРЕКИНГ</span>
				<div>
					<p class="kicker">ПИРАТСКАЯ ЧАСТОТА // АВТОБОИ</p>
					<h1 aria-label="CHANNEL ZERO"><canvas aria-hidden="true"></canvas><canvas class="logo-echo" aria-hidden="true"></canvas></h1>
					<p class="tagline">БЕЗ ПРАВИЛ. БЕЗ ПОВТОРОВ. ВЫЖИВИ.</p>
				</div>
				<div class="panel" data-panel="home">
					<p class="legend">ВЫБЕРИТЕ ПЕРЕДАЧУ</p>
					${Action("start", "НАЧАТЬ", "01", "››", "Начать")}
					${Action("options", "НАСТРОЙКИ", "02", "+", "Настройки")}
					${Action("exit", "ВЫХОД", "03", "×", "Выход")}
				</div>
				<div class="panel" data-panel="roles" hidden>
					<p class="legend">ВЫБЕРИТЕ РОЛЬ</p>
					${Action("monster", "МОНСТР", "", "›")}
					${Action("hunter", "ОХОТНИК", "", "›")}
					${Range("hunter-count", "Охотников", minCount, maxCount)}
					${Range("hunter-lives", "Жизней на охотника", minLives, maxLives)}
					<button class="map-link" type="button" data-action="maps"><span>Карты</span><span class="map-summary"></span></button>
					${Action("back", "НАЗАД", "", "‹")}
				</div>
				<div class="panel" data-panel="maps" hidden>
					<p class="legend">ВЫБЕРИТЕ КАРТЫ</p>
					<button class="map-all" type="button" data-action="select-all">Выбрать все <span class="map-summary"></span></button>
					<div class="map-list" role="group" aria-label="Карты"></div>
					<p class="map-note">Перед раундом случайно выбирается одна из отмеченных карт.</p>
					${Action("back", "НАЗАД", "", "‹")}
				</div>
				<div class="panel" data-panel="options" hidden>
					<h2 class="legend">НАСТРОЙКИ</h2>
					${Range("music-volume", "Музыка", 0, 100)}
					${Range("effects-volume", "Звуковые эффекты", 0, 100)}
					${Action("back", "НАЗАД", "", "‹")}
				</div>
				<div class="panel" data-panel="exit" hidden>
					<p class="legend">СИГНАЛ ПОТЕРЯН · ЭФИР ОСТАНОВЛЕН</p>
					${Action("back", "ВЕРНУТЬСЯ В ЭФИР", "", "›")}
				</div>
				<p class="hint">[ ↑ ↓ ] ВЫБОР &nbsp; [ ВВОД ] ПОДТВЕРДИТЬ</p>
			</main>
			<footer aria-hidden="true">
				<div class="telemetry">
					<span><b>АРЕНА 07</b>ЧЁРНЫЙ ТУМАН // ОЖИДАНИЕ</span>
					<span><b>КАНАЛ 00 // ЭФИР</b>ПИРАТСКАЯ ТРАНСЛЯЦИЯ</span>
				</div>
				<div class="wave"></div>
			</footer>
		</div>`;
	const find = selector => root.querySelector(selector);
	const screen = find(".screen");
	const track = find(".track");
	const preference = matchMedia("(prefers-reduced-motion: reduce)");
	let video;
	let activePanel = "home";
	let offset = 0;
	let previousTime = null;
	let frame = 0;
	let queue = [];
	let lastHeadline;
	const selected = new Set(selectedArenaIds);
	const mapInputs = arenas.map(arena => {
		const label = document.createElement("label");
		label.className = "map-option";
		const input = document.createElement("input");
		input.type = "checkbox";
		input.value = arena.id;
		const name = document.createElement("span");
		name.textContent = arena.name;
		label.append(input, name);
		find(".map-list").append(label);
		input.addEventListener("change", () => {
			onInteract();
			if (input.checked) selected.add(arena.id);
			else if (selected.size > 1) selected.delete(arena.id);
			SyncMaps();
			onArenas([...selected]);
		});
		return input;
	});

	function SyncMaps() {
		for (const input of mapInputs) {
			input.checked = selected.has(input.value);
			input.disabled = input.checked && selected.size === 1;
		}
		const allSelected = selected.size === arenas.length;
		find(".map-link .map-summary").textContent = allSelected ? "Все ›" : `${selected.size} из ${arenas.length} ›`;
		find(".map-all .map-summary").textContent = `${selected.size} / ${arenas.length}`;
		find(".map-all").disabled = allSelected;
	}
	SyncMaps();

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
			item.textContent = `${lastHeadline} • `;
			track.append(item);
		}
	}

	function Animate(time) {
		if (previousTime !== null) offset += Math.min(time - previousTime, 50) * .066;
		previousTime = time;
		while (track.firstElementChild && offset >= track.firstElementChild.offsetWidth) {
			offset -= track.firstElementChild.offsetWidth;
			track.firstElementChild.remove();
		}
		FillTicker();
		track.style.transform = `translateX(${-offset}px)`;
		const position = video?.currentTime;
		const atCut = video && !video.paused && !video.seeking && video.readyState >= 3
			&& MenuCuts.some(cut => Math.abs(position - cut) < InterferenceDuration / 2);
		screen.classList.toggle("interference", Boolean(atCut));
		frame = requestAnimationFrame(Animate);
	}

	function SyncMotion() {
		const running = !preference.matches && activePanel !== "exit";
		cancelAnimationFrame(frame);
		frame = 0;
		previousTime = null;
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
		find(".live").textContent = name === "exit" ? "КАНАЛ 00 • НЕТ СВЯЗИ" : "КАНАЛ 00 • ЭФИР";
		for (const panel of root.querySelectorAll(".panel")) panel.hidden = panel.dataset.panel !== name;
		const panel = find(`[data-panel="${name}"]`);
		const firstControl = panel.querySelector("button:not(:disabled), input:not(:disabled)");
		(panel.querySelector(`[data-action="${focusAction}"]`) ?? firstControl).focus();
		find(".hint").textContent = name === "options"
			? "[ ТАБ ] ВЫБОР   [ ← → ] ГРОМКОСТЬ   [ ОТМЕНА ] НАЗАД"
			: name === "roles" ? "[ ↑ ↓ ] РОЛЬ   [ ТАБ ] ПАРАМЕТРЫ   [ ОТМЕНА ] НАЗАД"
			: name === "maps" ? "[ ТАБ ] ВЫБОР   [ ПРОБЕЛ ] ОТМЕТИТЬ   [ ОТМЕНА ] НАЗАД"
				: "[ ↑ ↓ ] ВЫБОР   [ ВВОД ] ПОДТВЕРДИТЬ";
		SyncMotion();
	}

	function ExitGame() {
		// Если браузер оставит вкладку открытой, эфир уже остановлен.
		previousAction = "exit";
		ShowPanel("exit");
		if (typeof globalThis.nw?.App?.quit === "function") {
			globalThis.nw.App.quit();
			return;
		}
		window.close();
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
		const action = button.dataset.action;
		if (action === "exit") return ExitGame();
		onInteract();
		if (action === "back") {
			if (activePanel === "maps") ShowPanel("roles", "maps");
			else ShowPanel("home", previousAction);
		}
		if (action === "maps") ShowPanel("maps");
		if (action === "select-all") {
			for (const arena of arenas) selected.add(arena.id);
			SyncMaps();
			onArenas([...selected]);
			mapInputs[0]?.focus();
		}
		if (action === "start" || action === "options") {
			previousAction = action;
			ShowPanel(action === "start" ? "roles" : action);
		}
		if (!joining && (action === "monster" || action === "hunter")) {
			joining = true;
			onPlay(action);
		}
	});
	function OnMenuKeydown(event) {
		if (event.repeat && event.key === "Enter") {
			event.preventDefault();
			return;
		}
		if (event.key === "Escape" && activePanel !== "home") {
			event.preventDefault();
			if (activePanel === "maps") ShowPanel("roles", "maps");
			else ShowPanel("home", previousAction);
		}
		if (root.activeElement?.matches("input") || !["ArrowUp", "ArrowDown"].includes(event.key)) return;
		const buttons = [...find(`[data-panel="${activePanel}"]`).querySelectorAll("button:not(:disabled)")];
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
	ShowPanel("home", "start");
	Promise.allSettled(footage).then(results => {
		if (!host.isConnected) return;
		const sources = results.filter(result => result.status === "fulfilled").map(result => result.value);
		if (!sources.length) return;
		video = CreateFootage(find(".backdrop"), sources);
		SyncMotion();
	}).catch(error => console.warn("Menu footage unavailable", error));

	return {
		focus() {
			find(`[data-panel="${activePanel}"] button:not(:disabled), [data-panel="${activePanel}"] input:not(:disabled)`)?.focus();
		},
		remove() {
			cancelAnimationFrame(frame);
			document.removeEventListener("keydown", OnMenuKeydown);
			preference.removeEventListener("change", SyncMotion);
			resize.disconnect();
			video?.pause();
			host.remove();
		},
	};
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

function Action(action, text, number, arrow, label = text) {
	return `<button class="action" type="button" data-action="${action}" aria-label="${label}">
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

function CreateFootage(container, sources) {
	const video = document.createElement("video");
	video.muted = true;
	video.playsInline = true;
	video.loop = true;
	for (const source of sources)
		video.append(Object.assign(document.createElement("source"), source));
	container.append(video);
	return video;
}
