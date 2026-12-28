import { LoadInterfaceAssets, MountArenaHud, MountChannelTransition, MountMainMenu, MountRoundDialog, MountStudioIntro } from "./main-menu.js";

// ===== Переменные игры =====
const HPMax = 4;     // жизни монстра
const LaserHitInterval = 0.45;
let LaserHitCooldown = 0;
let HP = HPMax;      // сколько жизней осталось
let RoundResult = null;
let RoundScene = null;
const RoundOverviewTime = 1.8;
const RoundDialogDelay = 1.15;
let Invuln = 0;     // секунд неуязвимости после удара
const ZoomStart = 1.45;
const ZoomMin = 0.78;
let CamZoom = ZoomStart;  // текущий масштаб камеры
const SpeedMax = 600;     // скорость, при которой отдаление максимальное
const ZoomSmooth = 4;     // плавность: больше = резче реакция
let Player = null;
let Minutes = 5;		//Общее количество минут, лимит на игру
let GameTimeLeft = Minutes * 60;	// сколько секунд осталось до конца игры

const BoostMax = 5;       // запас ускорения, секунд
const BoostFactor = 1.45; // множитель предельной скорости на Shift
let BoostLeft = BoostMax; // сколько осталось
let BoostLocked = false;  // true — запас кончился, ждём полного восстановления

let PlayerIsMonster = true;

const HunterSpeed = 400;
const HunterReverseSpeed = 125;
const HunterAcceleration = 580;
const HunterTurnRate = 170;
const HunterCoastDeceleration = 145;
const HunterBrakeDeceleration = 880;
const HunterSteeringResponse = 9;
const HunterLateralGrip = 8;
const HunterFleeSpeed = 300;
const HunterApproachSpeed = 285;
const HunterFleeTurnRate = 145;
const HunterApproachTurnRate = 110;

const WheelMaxTurn = 30;  // на сколько градусов поворачиваются колёса
let WheelTurn = 0;        // текущий поворот колёс

// ===== Таран =====
const EnemyMaxHp = 100;   // здоровье охотника
const RamMinSpeed = 140;
const RamMinClosingSpeed = 85;
const RamDamage = 0.30;
const RamPush = 0.65;
const RamRecoveryDistance = 120;
const RamRecoveryTimeout = 1.5;
const LightImpactSpeedRetained = 0.82;
const WallGlanceRetention = 0.95;
const WallGlanceMinTangent = 0.4;
const MaxHunterPushSpeed = 210;

// ===== Полоски здоровья над машинами =====
const MonsterBarWidth = 88;
const HunterBarWidth = 58;

// ===== Имена макетов =====
const MENU_LAYOUT = "Меню";
const GAME_LAYOUT = "Макет 1";
// Арены: x, y, ширина, высота.
const ArenaLayouts = [{
	id: "field",
	name: "Базовая",
	cover: [
		["wall", 1001, 207, 1070, 62],
		["wall", 741, 549, 63, 880], ["wall", 2268, 549, 63, 880],
		["BarrierIntact", 1485, 48, 97, 159],
		["BlockIntact", 191, 819, 141, 90], ["BlockIntact", 486, 819, 141, 90],
		["BlockIntact", 2445, 819, 141, 90], ["BlockIntact", 2737, 819, 141, 90],
		["Container", 48, 1540, 143, 140], ["Container", 2878, 1540, 143, 140],
		["BarrelIntact", 683, 209, 126, 78], ["BarrelIntact", 2299, 354, 126, 78],
		["BarrelIntact", 1478, 444, 126, 78], ["BarrelIntact", 1774, 617, 126, 78],
		["BarrelIntact", 1317, 1066, 126, 78], ["BarrelIntact", 1874, 1279, 126, 78],
		["BarrelIntact", 554, 1426, 126, 78],
	],
	pickups: [{ x: 1346, y: 131 }, { x: 1721, y: 131 }, { x: 1534, y: 852 }],
	spawns: { monster: [1536, 1050], hunters: [[2670, 300], [2670, 1430], [400, 300], [400, 1430]] },
}, {
	id: "maze",
	name: "Лабиринт",
	cover: [
		["wall", 301, 48, 63, 265], ["wall", 1047, 48, 66, 265],
		["wall", 1796, 48, 66, 416], ["wall", 1862, 403, 255, 61],
		["wall", 599, 400, 66, 193], ["wall", 48, 593, 1065, 61],
		["wall", 536, 654, 63, 593], ["wall", 235, 847, 66, 579],
		["wall", 1388, 400, 63, 581], ["wall", 834, 917, 554, 64],
		["wall", 1110, 981, 66, 182],
		["wall", 1796, 925, 66, 244], ["wall", 1862, 925, 255, 65],
		["wall", 2358, 925, 322, 65], ["wall", 2616, 990, 64, 179],
		["wall", 2642, 311, 63, 413], ["wall", 2705, 660, 319, 64],
		["wall", 834, 1247, 66, 179], ["wall", 1110, 1364, 752, 62],
		["wall", 2616, 1389, 64, 291],
		["BlockIntact", 2312, 389, 141, 89], ["BlockIntact", 820, 1484, 95, 140],
		["block", 1629, 612, 167, 163], ["BarrierIntact", 217, 1473, 98, 159],
		["Container", 2169, 1188, 143, 140],
	],
	pickups: [
		{ x: 140, y: 171 }, { x: 2852, y: 548 }, { x: 2080, y: 682 },
		{ x: 140, y: 1543 }, { x: 2852, y: 1543 },
	],
	spawns: { monster: [1552, 1088], hunters: [[2470, 221], [2370, 1507], [461, 403], [404, 1353]] },
}, {
	id: "half",
	name: "Половинная",
	cover: [
		["wall", 350, 244, 65, 418],
		["wall", 695, 417, 65, 481], ["wall", 48, 832, 647, 66],
		["wall", 1052, 183, 65, 453], ["wall", 1117, 183, 357, 63],
		["wall", 1052, 832, 422, 64],
		["wall", 403, 1096, 714, 66], ["wall", 1052, 1162, 65, 315],
		["Barrier", 117, 1101, 160, 56],
		["BarrierIntact", 1486, 153, 98, 160], ["BarrierIntact", 1486, 363, 98, 160],
		["BarrierIntact", 1486, 574, 98, 160], ["BarrierIntact", 1486, 784, 98, 160],
		["BarrierIntact", 1486, 994, 98, 160], ["BarrierIntact", 1486, 1205, 98, 160],
		["BarrierIntact", 1486, 1415, 98, 160],
		["BlockIntact", 1038, 1514, 93, 140],
	],
	pickups: [
		{ x: 221, y: 204 }, { x: 221, y: 1313 }, { x: 479, y: 1412 },
		{ x: 221, y: 1519 }, { x: 2851, y: 853 },
	],
	spawns: { monster: [2070, 853], hunters: [[2621, 305], [2621, 1472], [561, 258], [752, 1426]] },
}, {
	id: "destructible",
	name: "Разрушаемая",
	cover: [
		["wall", 1617, 48, 63, 817],
		["wall", 48, 833, 420, 62], ["wall", 405, 895, 63, 220],
		["wall", 405, 1300, 63, 380], ["wall", 1504, 1344, 64, 336],
		["block", 386, 327, 167, 160],
		["BlockIntact", 898, 89, 94, 138], ["BlockIntact", 898, 256, 94, 140],
		["BlockIntact", 898, 426, 94, 139], ["BlockIntact", 898, 595, 94, 137],
		["BlockIntact", 898, 762, 94, 140],
		["BlockIntact", 1049, 810, 141, 92], ["BlockIntact", 1246, 810, 143, 92],
		["BlockIntact", 1431, 810, 144, 92],
		["BlockIntact", 2185, 153, 94, 111], ["BlockIntact", 2185, 270, 94, 111],
		["BlockIntact", 2185, 387, 94, 111],
		["BlockIntact", 2604, 785, 143, 92], ["BlockIntact", 2776, 785, 141, 92],
		["BlockIntact", 391, 1138, 92, 139],
		["BlockIntact", 898, 1204, 94, 140], ["BlockIntact", 898, 1373, 94, 140],
		["BlockIntact", 898, 1540, 94, 140],
		["BlockIntact", 1995, 1206, 97, 138], ["BlockIntact", 1995, 1362, 97, 137],
		["BlockIntact", 1995, 1517, 97, 140],
		["BarrierIntact", 1998, 517, 94, 158], ["BarrierIntact", 1998, 705, 94, 158],
		["BarrierIntact", 1998, 904, 94, 160],
		["BarrierIntact", 2153, 517, 164, 94], ["BarrierIntact", 2376, 517, 164, 94],
		["BarrierIntact", 2441, 645, 99, 158], ["BarrierIntact", 2441, 838, 99, 158],
		["BarrierIntact", 2441, 1032, 99, 160],
		["BarrierIntact", 1998, 1099, 162, 93], ["BarrierIntact", 2218, 1099, 165, 93],
		["BarrierIntact", 1037, 1204, 164, 96], ["BarrierIntact", 1246, 1204, 164, 96],
		["BarrierIntact", 1455, 1204, 162, 96],
		["BarrelIntact", 628, 664, 127, 78], ["BarrelIntact", 1241, 586, 127, 78],
		["BarrelIntact", 2444, 217, 127, 78], ["BarrelIntact", 2754, 1220, 127, 78],
		["BarrelIntact", 2441, 1421, 127, 78],
	],
	pickups: [
		{ x: 205, y: 1009 }, { x: 205, y: 1556 }, { x: 2193, y: 712 },
		{ x: 2355, y: 851 }, { x: 2244, y: 1021 },
	],
	spawns: { monster: [1727, 1032], hunters: [[2796, 483], [2808, 1490], [295, 597], [650, 1450]] },
	// Закрытые секции предназначены для прорыва, а не для возрождения машин.
	spawnExclusions: [
		[992, 48, 1617, 810], [982, 1300, 1504, 1680],
		[48, 895, 405, 1680], [2092, 611, 2441, 1099],
	],
}, {
	id: "checkerboard",
	name: "Шахматная",
	cover: [
		["wall", 462, 309, 64, 315], ["wall", 984, 309, 64, 315],
		["wall", 1504, 309, 64, 315], ["wall", 2024, 309, 64, 315],
		["wall", 2546, 309, 64, 315],
		["wall", 214, 706, 64, 318], ["wall", 724, 706, 64, 318],
		["wall", 1244, 706, 64, 318], ["wall", 1764, 706, 64, 318],
		["wall", 2284, 706, 64, 318], ["wall", 2794, 706, 64, 318],
		["wall", 462, 1143, 64, 318], ["wall", 984, 1143, 64, 318],
		["wall", 1504, 1143, 64, 318], ["wall", 2024, 1143, 64, 318],
		["wall", 2546, 1143, 64, 318],
		["BlockIntact", 969, 795, 94, 140], ["BlockIntact", 1489, 795, 94, 140],
		["BlockIntact", 2009, 795, 94, 140],
		["BarrierIntact", 1488, 101, 96, 160], ["BarrierIntact", 1488, 1504, 96, 160],
		["BarrierIntact", 708, 1221, 96, 160], ["BarrierIntact", 2268, 1221, 96, 160],
		["BarrelIntact", 1212, 1259, 128, 78], ["BarrelIntact", 1732, 1259, 128, 78],
		["Container", 189, 112, 146, 142], ["Container", 2737, 112, 146, 142],
		["Container", 683, 1538, 146, 142], ["Container", 2243, 1538, 146, 142],
	],
	pickups: [
		{ x: 744, y: 443 }, { x: 2328, y: 443 },
		{ x: 1036, y: 1571 }, { x: 1276, y: 1571 },
		{ x: 1796, y: 1571 }, { x: 2036, y: 1571 },
	],
	spawns: { monster: [1536, 1065], hunters: [[2578, 220], [2578, 1540], [494, 220], [494, 1540]] },
}];
let SelectedArenaIds = ArenaLayouts.map(arena => arena.id);
let CurrentArenaLayout;
let ArenaViewBounds;

// ===== Запуск =====
runOnStartup(async runtime =>
{
	LoadInterfaceAssets(runtime.assets);
	// --- Макеты ---
	// У кнопок Construct шрифт задаётся через CSS.
	runtime.addEventListener("instancecreate", ({ instance }) =>
	{
		if (instance.objectType.name.startsWith("Кнопка"))
			instance.setCssStyle("font-family", 'Orbitron, "Bahnschrift", Arial, sans-serif');
	});
	runtime.getLayout(MENU_LAYOUT).addEventListener("afterlayoutstart", () => StartMenu(runtime));
	runtime.getLayout(GAME_LAYOUT).addEventListener("afterlayoutstart", () => StartGame(runtime));

	// встроенного isDestroyed у объектов нет — помечаем уничтоженные сами
	runtime.addEventListener("instancedestroy", e => { e.instance.dead = true; });

	// каждый кадр — игра, но только на игровом макете
	runtime.addEventListener("tick", () =>
	{
		if (runtime.layout.name === GAME_LAYOUT) Tick(runtime);
	});
});

// ===== Меню: кнопки выбора роли =====
let ChannelTransition;

function SwitchChannel(runtime, layout)
{
	if (ChannelTransition) return;
	ChannelTransition = MountChannelTransition(() => {
		try
		{
			runtime.goToLayout(layout);
		}
		catch (error)
		{
			FinishChannelTransition();
			throw error;
		}
	});
}

function FinishChannelTransition()
{
	ChannelTransition?.close();
	ChannelTransition = undefined;
}

function RevealChannelTransition(runtime, waitForDraw = false)
{
	const transition = ChannelTransition;
	if (!transition) return;

	const reveal = () => transition.reveal(() => {
		if (ChannelTransition !== transition) return;
		FinishChannelTransition();
		if (waitForDraw) runtime.timeScale = 1;
		else MainMenu?.focus();
	});
	if (!waitForDraw)
	{
		reveal();
		return;
	}

	// Раунд начинается после первого отрисованного кадра и снятия помех.
	runtime.timeScale = 0;
	const layer = runtime.layout.getLayer("HUD");
	const onDraw = () => {
		layer.removeEventListener("afterdraw", onDraw);
		reveal();
	};
	layer.addEventListener("afterdraw", onDraw);
}

const MenuTheme = "main_menu_theme.opus";
const MenuFootage = ["webm", "mp4"];
let MainMenu;
let ShowStudioIntro = true;
let StudioIntro;

function StartMenu(runtime)
{
	const playIntro = ShowStudioIntro && !matchMedia("(prefers-reduced-motion: reduce)").matches;
	ShowStudioIntro = false;
	if (playIntro)
	{
		StudioIntro = MountStudioIntro(runtime.assets, () => {
			StudioIntro = undefined;
			OpenMenu(runtime);
		});
		return;
	}
	OpenMenu(runtime);
}

function OpenMenu(runtime)
{
	RoundScene = null;
	runtime.mouse?.setCursorStyle("default");
	ClearRoundMenu();
	ArenaHud?.remove();
	ArenaHud = undefined;
	MainMenu?.remove();
	StartAudioScene(runtime, MenuTheme);
	runtime.timeScale = 1;
	MainMenu = MountMainMenu({
		count: HunterCount,
		minCount: HunterCountMin,
		maxCount: HunterCountMax,
		lives: HunterLives,
		minLives: HunterLivesMin,
		maxLives: HunterLivesMax,
		musicVolume: AudioChannels.music.volume,
		effectsVolume: AudioChannels.effects.volume,
		arenas: ArenaLayouts.map(({ id, name }) => ({ id, name })),
		selectedArenaIds: SelectedArenaIds,
		onArenas: ids => { SelectedArenaIds = ids; },
		onCount: count => { HunterCount = count; },
		onLives: lives => { HunterLives = lives; },
		onMusicVolume: value => SetChannelVolume(AudioChannels.music, value),
		onEffectsVolume: value => SetChannelVolume(AudioChannels.effects, value),
		onInteract: EnableSound,
		onStandby: standby => {
			if (standby) StopSceneSounds();
			else StartAudioScene(runtime, MenuTheme);
		},
		onPlay: role => {
			PlayerIsMonster = role === "monster";
			SwitchChannel(runtime, GAME_LAYOUT);
		},
		footage: MenuFootage.map(async format => ({
			type: "video/" + format,
			src: await runtime.assets.getProjectFileUrl("menu-background." + format),
		})),
	});
	RevealChannelTransition(runtime);
}

// ===== Начало игры =====
function StartGame(runtime)
{
	StudioIntro?.remove();
	StudioIntro = undefined;
	MainMenu?.remove();
	MainMenu = undefined;
	StartAudioScene(runtime, PlayerIsMonster ? "monsters_theme.mp3" : "hunters_theme.mp3");
	if (AudioCtx)
		for (const cue of ["success.mp3", "failure.mp3"]) LoadClip(cue).catch(() => {});
	PlayClip("background_noise.mp3", 0.03, true);   // непрерывный фон арены
	runtime.timeScale = 1;   // новый раунд всегда без паузы
	HP = HPMax;
	LaserHitCooldown = 0;
	RoundResult = null;
	RoundScene = null;
	GameTimeLeft = Minutes * 60;
	Invuln = 0;

	ResetHunters(runtime);   // обнуляет выстрелы, HP монстров и летящие лучи
	ResetDeathFx(runtime);
	BoostLeft = BoostMax;
	BoostLocked = false;

	ResetEvents();
	BuildArenaCover(runtime);
	PositionArenaVehicles(runtime);
	ArenaViewBounds = runtime.objects.ArenaExterior.getFirstInstance().getBoundingBox();
	NavigationGrids.clear();
	HunterFormationAt = 0;
	GunLocal = LearnGunPlacement(runtime);
	StartHunterPool(runtime);   // набираем стаю охотников (4–8) и выдаём им жизни

	for (const enemy of runtime.objects.enemy.instances())
	{
		enemy.hp = EnemyMaxHp;
		enemy.ramContact = false;
		enemy.ramCooldown = 0;
		enemy.pushX = 0;
		enemy.pushY = 0;
	}

	CreateGuns(runtime);          // прикрепляем рельсотрон к каждому охотнику
	CreateHealthBars(runtime);
	CreateEnemyWheels(runtime);

	ResetPickups(runtime);         // пикапы — с начала (таймер, образцы с макета)
	CreateDarkness(runtime);     // темнота и фары для ивента «Отключение света»

	// выбираем, кем управляет игрок
	const enemies = runtime.objects.enemy.getAllInstances();

	Player = PlayerIsMonster
		? runtime.objects.car.getFirstInstance()
		: enemies[Math.floor(Math.random() * enemies.length)] ?? null;

	TrimHunterPool(runtime);     // убираем лишних охотников с макета (если их больше, чем в настройках)

	// сразу приближаемся к игроку, без «наезда» камеры
	ResetCamera(runtime, Player);

	SetupPopup(runtime);
	runtime.mouse?.setCursorStyle(PlayerIsMonster ? "default" : "crosshair");
	UpdateHealthBars(runtime);
	UpdateArenaHud(runtime);
	RevealChannelTransition(runtime, true);
}

function BuildArenaCover(runtime)
{
	const candidates = ArenaLayouts.filter(arena => SelectedArenaIds.includes(arena.id));
	const pool = candidates.length ? candidates : ArenaLayouts;
	CurrentArenaLayout = pool[RandInt(0, pool.length - 1)];

	for (const [model, x, y, width, height] of CurrentArenaLayout.cover)
	{
		const destructible = ObstacleTypes.find(type => type.name + "Intact" === model);
		if (destructible)
		{
			const rotated = (width > height) !== (destructible.intact[0] > destructible.intact[1]);
			CreateArenaObstacle(runtime, destructible, { x: x + width / 2, y: y + height / 2,
				bounds: { left: x, right: x + width, top: y, bottom: y + height } },
				rotated, rotated ? height : width, rotated ? width : height, true);
			continue;
		}
		const verticalWall = model === "wall" && height > width;
		const solid = runtime.objects.wall.createInstance("Слой 0", verticalWall ? x + width : x, y);
		solid.width = verticalWall ? height : width;
		solid.height = verticalWall ? width : height;
		solid.angle = verticalWall ? Math.PI / 2 : 0;
		solid.isVisible = model === "wall";
		if (model === "wall") continue;

		if (model === "block")
		{
			const block = runtime.objects.ArenaCover.createInstance("Декорации арены", x, y);
			block.width = width;
			block.height = height;
			// Укладываем три целые плитки по каждой оси без обрезки рамок.
			block.imageScaleX = width / (3 * block.imageWidth);
			block.imageScaleY = height / (3 * block.imageHeight);
			block.isVisible = true;
			continue;
		}

		const vertical = height > width;
		const prop = runtime.objects.ArenaProp.createInstance("Декорации арены", x + width / 2, y + height / 2);
		prop.setAnimation(model);
		prop.width = vertical ? height : width;
		prop.height = vertical ? width : height;
		prop.angle = vertical ? Math.PI / 2 : 0;
		prop.isVisible = true;
	}
}

function PositionArenaVehicles(runtime)
{
	const { monster, hunters } = CurrentArenaLayout.spawns;
	const car = runtime.objects.car.getFirstInstance();
	[car.x, car.y] = monster;
	for (const [index, hunter] of runtime.objects.enemy.getAllInstances().entries())
		[hunter.x, hunter.y] = hunters[index];
}

let ArenaHud;
let CloseRoundDialog;
let RemovePauseControls;
let FireHeld = false;

function ClearRoundMenu()
{
	CloseRoundDialog?.();
	CloseRoundDialog = undefined;
	RemovePauseControls?.();
	RemovePauseControls = undefined;
}

function SetupPopup(runtime)
{
	ClearRoundMenu();
	FireHeld = false;

	ArenaHud?.remove();
	const openPause = () => ShowPopup(runtime, "pause");
	ArenaHud = MountArenaHud(openPause);
	function OnPauseShortcut(event)
	{
		if (event.key !== "Escape" || event.repeat || CloseRoundDialog || RoundResult) return;
		event.preventDefault();
		openPause();
	}
	// Construct принимает ввод и на холсте, и на прозрачном слое поверх него.
	const onPointerDown = event => {
		if (event.button === 0)
			FireHeld = !CloseRoundDialog && !RoundResult && !ArenaHud.contains(event.target);
	};
	const releaseFire = () => { FireHeld = false; };
	document.addEventListener("keydown", OnPauseShortcut, true);
	window.addEventListener("pointerdown", onPointerDown, true);
	window.addEventListener("pointerup", releaseFire, true);
	window.addEventListener("pointercancel", releaseFire, true);
	window.addEventListener("blur", releaseFire);
	RemovePauseControls = () => {
		document.removeEventListener("keydown", OnPauseShortcut, true);
		window.removeEventListener("pointerdown", onPointerDown, true);
		window.removeEventListener("pointerup", releaseFire, true);
		window.removeEventListener("pointercancel", releaseFire, true);
		window.removeEventListener("blur", releaseFire);
	};
}

function ShowPopup(runtime, state, result = null)
{
	if (CloseRoundDialog) return;

	const pause = state === "pause";
	FireHeld = false;
	runtime.mouse?.setCursorStyle("default");
	if (pause || RoundScene.reducedMotion) runtime.timeScale = 0;
	CloseRoundDialog = MountRoundDialog({
		state,
		result,
		onResume: () => {
			CloseRoundDialog?.();
			CloseRoundDialog = undefined;
			runtime.timeScale = 1;
			runtime.mouse?.setCursorStyle(PlayerIsMonster ? "default" : "crosshair");
			if (AudioCtx) EnableSound();
		},
		onMenu: () => SwitchChannel(runtime, MENU_LAYOUT),
	});

	if (pause) AudioCtx?.suspend().catch(() => {});
}

function ArenaFitScale(runtime)
{
	const { left, top, right, bottom } = ArenaViewBounds;
	return Math.max(runtime.viewportWidth / (right - left), runtime.viewportHeight / (bottom - top));
}

function SetArenaView(runtime, x, y, scale)
{
	const { left, top, right, bottom } = ArenaViewBounds;
	const halfW = runtime.viewportWidth / scale / 2;
	const halfH = runtime.viewportHeight / scale / 2;
	runtime.layout.scale = scale;
	runtime.layout.scrollTo(
		Math.min(Math.max(x, left + halfW), right - halfW),
		Math.min(Math.max(y, top + halfH), bottom - halfH)
	);
}

// ===== Камера: следим за машиной, на скорости отдаляемся =====
function UpdateCamera(runtime, car)
{
	const speed = Math.abs(car.wallSlide?.speed ?? car.behaviors.Машина?.speed ?? car.hunterSpeed ?? 0);
	const t = Math.min(speed / SpeedMax, 1);                  // 0..1
	let target = ZoomStart + (ZoomMin - ZoomStart) * t;       // целевой масштаб

	// Камера видит декорации за стенами, но останавливается до края изображения.
	const fitScale = ArenaFitScale(runtime);
	target = Math.max(target, fitScale);

	// плавно тянем текущий масштаб к целевому
	CamZoom += (target - CamZoom) * (1 - Math.exp(-ZoomSmooth * runtime.dt));
	CamZoom = Math.max(CamZoom, fitScale);

	SetArenaView(runtime, car.x, car.y, CamZoom);
}

// мгновенно поставить камеру на машину (без плавного наезда)
function ResetCamera(runtime, car)
{
	CamZoom = ZoomStart;
	if (car) UpdateCamera(runtime, car);
}
// ===== Каждый кадр =====
function Tick(runtime)
{
	if (runtime.dt <= 0) return;
	UpdateEffects(runtime);
	if (RoundResult)
	{
		UpdateRoundScene(runtime);
		return;
	}
	if (CloseRoundDialog) return;

	const car = runtime.objects.car.getFirstInstance();
	if (!car) return;

	UpdateRespawns(runtime);
	CheckMonsterWallContact(runtime, car);
	if (Player && !Player.dead) Controls(runtime, Player);
	if (!PlayerIsMonster) MoveMonster(runtime, car);
	MoveEnemies(runtime, car);
	UpdateEnemyWheels(runtime);
	ApplyPush(runtime);
	CheckHits(runtime, car);
	TickHunters(runtime);
	UpdateGuns(runtime);
	UpdateInvuln(runtime, car);
	UpdateArenaEffects(runtime, car);
	GameTimeLeft = Math.max(0, GameTimeLeft - runtime.dt);

	const winner = GetRoundWinner(runtime);
	if (winner)
	{
		FinishRound(runtime, winner);
		return;
	}

	UpdateCamera(runtime, Player && !Player.dead ? Player : car);
	UpdateEvents(runtime);
	UpdatePickups(runtime, car);
	UpdateHealthBars(runtime);
	UpdateArenaHud(runtime);
}

// Полоски рисуем на HUD выше темноты. Позиция зависит от камеры, угол всегда нулевой.
function CreateHealthBars(runtime)
{
	const Bar = runtime.objects.ПолоскаЗдоровья;
	Bar.getFirstInstance()?.destroy();   // убираем образец с арены
	const monster = runtime.objects.car.getFirstInstance();
	for (const car of [monster, ...PoolKeep])
	{
		function MakeLayer(animation)
		{
			const sprite = Bar.createInstance("HUD", 0, 0);
			sprite.setAnimation(animation);
			sprite.angle = 0;
			return sprite;
		}

		const frame = MakeLayer(car === monster ? "Рамка" : "Основа");
		const track = car === monster ? MakeLayer("Пусто") : null;
		const bar = MakeLayer(car === monster ? "Заполнение" : "Прочность");
		bar.owner = car;
		bar.frame = frame;
		bar.track = track;
		car.healthBar = bar;
	}
}

function UpdateHealthBars(runtime)
{
	const monster = runtime.objects.car.getFirstInstance();
	for (const bar of runtime.objects.ПолоскаЗдоровья.instances())
	{
		const car = bar.owner;
		if (!car) continue;
		if (car.dead)
		{
			bar.frame.destroy();
			bar.track?.destroy();
			bar.destroy();
			continue;
		}

		const isMonster = car === monster;
		const point = WorldToScreen(runtime, car.x, car.y);
		const frame = bar.frame;
		const radius = Math.abs(car.width) * runtime.layout.scale / 2;
		const visible = !RoundResult && car.isVisible &&
			point.x >= -radius && point.x <= runtime.viewportWidth + radius &&
			point.y >= -radius && point.y <= runtime.viewportHeight + radius;
		bar.isVisible = frame.isVisible = visible;
		if (bar.track) bar.track.isVisible = visible;
		if (!visible) continue;

		frame.width = isMonster ? MonsterBarWidth : HunterBarWidth;
		frame.height = isMonster ? 16 : 7;
		frame.x = Math.max(frame.width / 2, Math.min(point.x, runtime.viewportWidth - frame.width / 2));
		const offset = radius + 14;
		frame.y = point.y < offset + 8 ? point.y + offset : point.y - offset;
		const width = isMonster ? frame.width * 0.88 : frame.width;
		bar.height = isMonster ? 9 : frame.height;
		if (bar.track)
		{
			bar.track.x = frame.x;
			bar.track.y = frame.y;
			bar.track.width = width;
			bar.track.height = bar.height;
		}
		const part = isMonster ? HP / HPMax : car.hp / EnemyMaxHp;
		bar.width = width * Math.max(0, Math.min(1, part));
		bar.x = frame.x - (width - bar.width) / 2;
		bar.y = frame.y;
	}
}

// ===== Таран: охотника отбрасывает =====
function ApplyPush(runtime)
{
	for (const hunter of runtime.objects.enemy.instances())
	{
		if (hunter.downed || hunter.dead || (!hunter.pushX && !hunter.pushY)) continue;
		if (MoveVehicleInSteps(hunter, hunter.pushX * runtime.dt, hunter.pushY * runtime.dt))
		{
			hunter.pushX = hunter.pushY = 0;
			continue;
		}
		const fade = Math.exp(-5 * runtime.dt);
		hunter.pushX *= fade;
		hunter.pushY *= fade;
		if (Math.hypot(hunter.pushX, hunter.pushY) < 5) hunter.pushX = hunter.pushY = 0;
	}
}

function DamageHunter(runtime, hunter, damage)
{
	if (hunter.downed || hunter.dead || hunter.respawnProtection > 0 || hunter.shieldLeft > 0) return;
	hunter.hp = Math.max(0, hunter.hp - damage);
	if (hunter.hp <= 0) KillHunter(runtime, hunter);
}

function UpdateArenaHud(runtime)
{
	if (!ArenaHud) return;
	const hunters = RemainingHunters(runtime);
	const waiting = hunters.filter(hunter => !hunter.dead && hunter.downed && hunter.lives > 0);
	let respawnStatus = "";
	if (PlayerIsMonster && waiting.length)
		respawnStatus = `ВОЗВРАЩЕНИЕ ×${waiting.length} · ${Math.ceil(Math.min(...waiting.map(hunter => hunter.respawnIn)))} С`;
	else if (!PlayerIsMonster && Player)
	{
		if (Player.lives === 0) respawnStatus = "ВЫ ВЫБЫЛИ";
		else if (Player.downed) respawnStatus = `ВОЗВРАЩЕНИЕ ЧЕРЕЗ ${Math.ceil(Player.respawnIn)} С`;
		else if (Player.respawnProtection > 0) respawnStatus = `ЗАЩИТА · ${Math.ceil(Player.respawnProtection)} С`;
	}
	ArenaHud.update({
		timeLeft: Math.ceil(GameTimeLeft),
		// Порядок значков сохраняется даже после окончательного выбытия.
		hunterStates: PoolKeep.map(hunter => {
			if (hunter.dead || hunter.lives <= 0) return "empty";
			return hunter.downed ? "half" : "full";
		}),
		playerHp: PlayerIsMonster ? null : (Player && !Player.dead ? Player.hp / EnemyMaxHp : 0),
		lives: PlayerIsMonster ? hunters.reduce((total, hunter) => total + hunter.lives, 0) : Player?.lives ?? 0,
		livesTotal: HunterLives * (PlayerIsMonster ? PoolKeep.length : 1),
		teamLives: PlayerIsMonster,
		respawnStatus,
		currentEvent: CurrentEvent,
		nextEvent: EventTimeLeft + 0.001 < GameTimeLeft ? NextEvent : "",
		eventTimeLeft: Math.ceil(EventTimeLeft),
		warning: EventTimeLeft <= EventWarning,
		boostCharge: PlayerIsMonster ? Math.round(BoostLeft / BoostMax * 100) : null,
		recovering: BoostLocked,
		ammo: !PlayerIsMonster && Player && !Player.downed && !Player.dead ? HunterData(Player).ammo : null,
		ammoCapacity: CFG.AmmoCapacity,
	});
}

// ===== Управление: WASD или стрелки =====
function Controls(runtime, car)	
{
	if (car.downed) return;   // взорванной машиной не управляем

	const key = runtime.keyboard;
	const up    = key.isKeyDown("KeyW") || key.isKeyDown("ArrowUp");
	const down  = key.isKeyDown("KeyS") || key.isKeyDown("ArrowDown");
	const left  = key.isKeyDown("KeyA") || key.isKeyDown("ArrowLeft");
	const right = key.isKeyDown("KeyD") || key.isKeyDown("ArrowRight");
	const shift = key.isKeyDown("ShiftLeft") || key.isKeyDown("ShiftRight");
	const brake = key.isKeyDown("Space");

	if (runtime.dt > 0) UpdateEngine(up, down, car.wallSlide?.speed ?? car.behaviors.Машина?.speed ?? Math.abs(car.hunterSpeed ?? 0));

	// машина — через поведение «Машина»
	const drive = car.behaviors.Машина;
	if (drive)
	{
		car.normalMaxSpeed ??= drive.maxSpeed;
		const boost = shift && up && !down && !brake && !BoostLocked;
		BoostLeft = Math.max(0, Math.min(BoostMax, BoostLeft + (boost ? -runtime.dt : runtime.dt)));
		if (BoostLeft === 0) BoostLocked = true;
		if (BoostLeft === BoostMax) BoostLocked = false;
		drive.maxSpeed = car.normalMaxSpeed * (boost ? BoostFactor : 1);

		if (car.wallSlide)
		{
			const slide = car.wallSlide;
			const pressing = slide.speed > 0 ? up && !down : down && !up;
			slide.speed = Math.sign(slide.speed) * Math.min(Math.abs(slide.speed), drive.maxSpeed);
			if (brake || !pressing)
				slide.speed = Math.sign(slide.speed) * Math.max(0, Math.abs(slide.speed) - drive.deceleration * runtime.dt);
		}
		if (brake)
			drive.speed = Math.sign(drive.speed) * Math.max(0, Math.abs(drive.speed) - drive.deceleration * runtime.dt);
		else
		{
			if (up && !(car.wallSlide?.speed > 0)) drive.simulateControl("up");
			if (down && !(car.wallSlide?.speed < 0)) drive.simulateControl("down");
		}
		if (left)  drive.simulateControl("left");
		if (right) drive.simulateControl("right");
		UpdateWheels(runtime, car, left, right);
		return;
	}

	DrivePlayerHunter(runtime, car, Number(up) - Number(down), Number(right) - Number(left), brake);
}

function DrivePlayerHunter(runtime, hunter, throttle, steering, braking)
{
	const dt = runtime.dt;
	const current = hunter.hunterSpeed ?? 0;
	const target = braking ? 0 : throttle > 0 ? HunterSpeed : throttle < 0 ? -HunterReverseSpeed : 0;
	const changingDirection = current * target < 0;
	const rate = braking || changingDirection ? HunterBrakeDeceleration : throttle ? HunterAcceleration : HunterCoastDeceleration;
	const speed = ApproachSpeed(current, changingDirection ? 0 : target, rate * dt);

	hunter.steering = (hunter.steering ?? 0) + (steering - (hunter.steering ?? 0)) * (1 - Math.exp(-HunterSteeringResponse * dt));
	const turnSpeed = HunterTurnRate * Math.min(Math.abs(speed) / 130, 1) * (1 - 0.24 * Math.abs(speed) / HunterSpeed);
	TurnHunter(hunter, hunter.angle + hunter.steering * turnSpeed * Math.sign(speed) * Math.PI / 180 * dt);

	const forwardX = Math.cos(hunter.angle);
	const forwardY = Math.sin(hunter.angle);
	const lateral = ((hunter.hunterMotionY ?? 0) * forwardX - (hunter.hunterMotionX ?? 0) * forwardY) *
		Math.exp(-HunterLateralGrip * dt);
	MoveHunterWithVelocity(runtime, hunter, speed, forwardX * speed - forwardY * lateral, forwardY * speed + forwardX * lateral);
}

function ApproachSpeed(current, target, step)
{
	return current + Math.max(-step, Math.min(step, target - current));
}

function TurnHunter(hunter, angle)
{
	const previous = hunter.angle;
	hunter.angle = angle;
	if (hunter.testOverlapSolid()) hunter.angle = previous;
}

// Проверяем коллайдер между кадрами, не позволяя машине проскакивать сквозь стену.
function MoveVehicleInSteps(hunter, dx, dy)
{
	const steps = Math.max(1, Math.ceil(Math.hypot(dx, dy) / 6));
	for (let step = 0; step < steps; step++)
	{
		const x = hunter.x;
		const y = hunter.y;
		hunter.x = x + dx / steps;
		hunter.y = y + dy / steps;
		const wall = hunter.testOverlapSolid();
		if (!wall) continue;
		hunter.x = x;
		hunter.y = y;
		return wall;
	}
	return null;
}

function ProbeSolid(vehicle, dx, dy)
{
	const x = vehicle.x;
	const y = vehicle.y;
	vehicle.x = x + dx;
	vehicle.y = y + dy;
	const wall = vehicle.testOverlapSolid();
	vehicle.x = x;
	vehicle.y = y;
	return wall;
}

// Отбрасываем движение поперёк грани, оставляя составляющую вдоль стены.
function WallTangent(vehicle, dx, dy)
{
	const freeX = !ProbeSolid(vehicle, dx, 0);
	const freeY = !ProbeSolid(vehicle, 0, dy);
	if (!freeX && !freeY) return null;
	const alongX = freeX && (!freeY || Math.abs(dx) >= Math.abs(dy));
	const x = alongX ? dx : 0;
	const y = alongX ? 0 : dy;
	return Math.hypot(x, y) > Math.hypot(dx, dy) * WallGlanceMinTangent ? { x, y } : null;
}

function DriveHunter(runtime, hunter, targetSpeed)
{
	const speed = ApproachSpeed(hunter.hunterSpeed ?? 0, targetSpeed, HunterAcceleration * runtime.dt);
	MoveHunterWithVelocity(runtime, hunter, speed, Math.cos(hunter.angle) * speed, Math.sin(hunter.angle) * speed);
}

function MoveHunterWithVelocity(runtime, hunter, speed, vx, vy)
{
	const dx = vx * runtime.dt;
	const dy = vy * runtime.dt;
	const startX = hunter.x;
	const startY = hunter.y;
	const wall = MoveVehicleInSteps(hunter, dx, dy);
	if (!wall)
	{
		hunter.hunterSpeed = speed;
		hunter.hunterMotionX = vx;
		hunter.hunterMotionY = vy;
		hunter.slidingWall = null;
		return;
	}

	const slide = WallTangent(hunter, dx, dy);
	const obstacle = ObstacleSolids.get(wall);
	const impactSpeed = slide ? Math.abs(slide.x ? vy : vx) : Math.abs(speed);
	if (obstacle && DamageArenaObstacle(runtime, obstacle, hunter, impactSpeed))
	{
		hunter.hunterSpeed = speed * (slide ? WallGlanceRetention : LightImpactSpeedRetained);
		hunter.hunterMotionX = vx * LightImpactSpeedRetained;
		hunter.hunterMotionY = vy * LightImpactSpeedRetained;
		hunter.slidingWall = null;
		return;
	}
	// До удара часть пути уже пройдена. Вдоль стены доезжаем только остаток.
	if (slide && !MoveVehicleInSteps(hunter, slide.x ? startX + dx - hunter.x : 0,
		slide.y ? startY + dy - hunter.y : 0))
	{
		const factor = hunter.slidingWall === wall ? 1 : WallGlanceRetention;
		hunter.hunterMotionX = slide.x / runtime.dt * factor;
		hunter.hunterMotionY = slide.y / runtime.dt * factor;
		hunter.hunterSpeed = hunter.hunterMotionX * Math.cos(hunter.angle) + hunter.hunterMotionY * Math.sin(hunter.angle);
		hunter.slidingWall = wall;
		return;
	}

	hunter.hunterSpeed = 0;
	hunter.hunterMotionX = hunter.hunterMotionY = 0;
	hunter.slidingWall = null;
	RecordWallBlock(runtime, hunter, speed);
}

const HuntersCombatDistance = 440;
let HunterFormationAt = 0;

function PlanHunterFormation(runtime, monster, hunters)
{
	const grid = NavigationGrid(runtime, 28);
	const occupied = [];
	const slots = [];
	for (const radius of [340, HuntersCombatDistance, 520])
		for (let index = 0; index < 16; index++)
		{
			const angle = index * Math.PI / 8;
			const x = monster.x + Math.cos(angle) * radius;
			const y = monster.y + Math.sin(angle) * radius;
			const point = { x, y };
			if (x < 50 || y < 50 || x > runtime.layout.width - 50 || y > runtime.layout.height - 50) continue;
			if (!NavigationClear(grid, point, point) || !HasLineOfSight(runtime, x, y, monster.x, monster.y)) continue;
			slots.push({ angle, radius, point });
		}

	for (const hunter of hunters)
	{
		const state = NavigationState(hunter);
		let best;
		let cost = Infinity;
		for (const slot of slots)
		{
			if (occupied.some(other => other.angle === slot.angle)) continue;
			const crowding = occupied.some(other => AngleDiff(other.angle, slot.angle) < 0.75) ? 240 : 0;
			const switching = state.hunterSlot === undefined ? 0 : 45 * AngleDiff(state.hunterSlot.angle, slot.angle);
			const score = Distance(hunter, slot.point) + switching + crowding + Math.abs(slot.radius - HuntersCombatDistance) * 0.3;
			if (score < cost)
			{
				best = slot;
				cost = score;
			}
		}
		state.hunterSlot = best;
		if (best) occupied.push(best);
	}
}

function RecordWallBlock(runtime, vehicle, speed)
{
	const state = NavigationState(vehicle);
	state.blockedAt = runtime.gameTime;
	state.blockedDirection = Math.sign(speed) || 1;
}

function WallRecovery(runtime, vehicle)
{
	const state = NavigationState(vehicle);
	const now = runtime.gameTime;
	if (now < (state.reverseUntil ?? 0)) return state.recoverDirection ?? -1;
	if (now - (state.blockedAt ?? -Infinity) < 0.14 && now >= (state.recoverAgainAt ?? 0))
	{
		state.recoverDirection = -state.blockedDirection;
		state.reverseUntil = now + 0.55;
		state.escapeStraightUntil = now + 0.22;
		state.recoverAgainAt = now + 0.82;
		state.planAt = 0;
		return state.recoverDirection;
	}
	return 0;
}

function MoveEnemies(runtime, monster)
{
	if (monster.downed || monster.dead) return;
	const hunters = runtime.objects.enemy.getAllInstances().filter(hunter => hunter !== Player && !hunter.downed && !hunter.dead);
	if (runtime.gameTime >= HunterFormationAt)
	{
		HunterFormationAt = runtime.gameTime + 0.8;
		PlanHunterFormation(runtime, monster, hunters);
	}
	for (const hunter of hunters)
	{
		const escape = WallRecovery(runtime, hunter);
		if (escape)
		{
			DriveHunter(runtime, hunter, escape * HunterReverseSpeed);
			continue;
		}
		const distance = Distance(hunter, monster);
		const visible = HasLineOfSight(runtime, hunter.x, hunter.y, monster.x, monster.y);
		const retreating = visible && distance < 300;
		const slot = NavigationState(hunter).hunterSlot;
		const bearing = AngleFromTo(monster, hunter);
		const direction = retreating ? bearing : (slot?.angle ?? bearing);
		const radius = retreating ? HuntersCombatDistance : (slot?.radius ?? HuntersCombatDistance);
		const goal = slot !== undefined || retreating ? {
			x: monster.x + Math.cos(direction) * radius,
			y: monster.y + Math.sin(direction) * radius,
		} : monster;
		const next = Navigate(runtime, hunter, goal, 28);
		const desired = AngleFromTo(hunter, next);
		const turn = AngleDiff(hunter.angle, desired);
		const step = (retreating ? HunterFleeTurnRate : HunterApproachTurnRate) * Math.PI / 180 * runtime.dt;
		const offset = Math.atan2(Math.sin(desired - hunter.angle), Math.cos(desired - hunter.angle));
		TurnHunter(hunter, hunter.angle + Math.max(-step, Math.min(step, offset)));

		const topSpeed = retreating ? HunterFleeSpeed : HunterApproachSpeed;
		const cruising = visible && !retreating && distance < 565 ? topSpeed * 0.78 : topSpeed;
		const targetSpeed = Distance(hunter, goal) < 22 ? 0 : turn > 1.3 ? 35 : cruising;
		DriveHunter(runtime, hunter, targetSpeed);
	}
}

function MoveMonster(runtime, monster)
{
	const drive = monster.behaviors.Машина;
	if (!drive?.isEnabled) return;
	drive.turnWhileStopped = true;

	const state = NavigationState(monster);
	const now = runtime.gameTime;
	if (state.ramRecovery)
	{
		const recovery = state.ramRecovery;
		if (Distance(monster, recovery) < RamRecoveryDistance && now < recovery.until)
		{
			// Сначала освобождаем переднюю часть машины, затем уходим в сторону.
			const turning = now >= recovery.turnAt && now < recovery.turnAt + 0.3;
			if (!monster.wallSlide) drive.simulateControl("down");
			if (turning) drive.simulateControl(recovery.steer);
			UpdateWheels(runtime, monster, turning && recovery.steer === "left", turning && recovery.steer === "right");
			return;
		}
		drive.stop();
		monster.wallSlide = null;
		state.ramRecovery = null;
		state.target = null;
		state.planAt = 0;
	}
	if (!state.target || state.target.dead || state.target.downed || now >= state.targetUntil)
	{
		let target;
		let best = Infinity;
		for (const hunter of runtime.objects.enemy.instances())
		{
			if (hunter.downed || hunter.dead) continue;
			const turnCost = 190 * AngleDiff(monster.angle, AngleFromTo(monster, hunter));
			const continuity = hunter === state.target ? 150 : 0;
			const score = Distance(monster, hunter) + turnCost - continuity - (1 - hunter.hp / EnemyMaxHp) * 180 +
				(HasLineOfSight(runtime, monster.x, monster.y, hunter.x, hunter.y) ? 0 : 420);
			if (score >= best) continue;
			target = hunter;
			best = score;
		}
		if (target !== state.target) state.planAt = 0;
		state.target = target;
		state.targetUntil = now + 2.5;
	}
	if (!state.target) return;

	const next = Navigate(runtime, monster, state.target, 40);
	DriveMonsterToward(runtime, monster, next, next === state.target, state.topSpeed ?? drive.maxSpeed);
}

function DriveMonsterToward(runtime, monster, next, finalPoint, topSpeed)
{
	const drive = monster.behaviors.Машина;
	const state = NavigationState(monster);
	const now = runtime.gameTime;
	drive.turnWhileStopped = true;
	const angle = AngleFromTo(monster, next) - monster.angle;
	const turn = Math.atan2(Math.sin(angle), Math.cos(angle));
	const aligned = Math.abs(turn) < 0.85;
	const escape = WallRecovery(runtime, monster);
	if (aligned && Math.abs(drive.speed) < 18 && now >= (state.reverseUntil ?? 0))
	{
		state.stuckFor = (state.stuckFor ?? 0) + runtime.dt;
		if (state.stuckFor > 0.45)
		{
			state.reverseUntil = now + 0.65;
			state.recoverDirection = -1;
			state.planAt = 0;
			state.stuckFor = 0;
		}
	}
	else state.stuckFor = 0;

	const recovery = escape || (now < (state.reverseUntil ?? 0) ? state.recoverDirection : 0);
	const reversing = recovery < 0;
	state.topSpeed = topSpeed;
	// На узлах маршрута снижаем скорость, чтобы машина не срезала угол по инерции.
	const routeSpeed = finalPoint ? topSpeed : Math.max(85, Distance(monster, next) * 2.6);
	const attacking = finalPoint && !RoundResult && Math.abs(turn) < 1.1;
	drive.maxSpeed = Math.min(topSpeed, recovery ? 130 : aligned || attacking ? routeSpeed : 110);
	const steer = recovery && now < (state.escapeStraightUntil ?? 0) ? 0 : reversing || drive.speed < -12 ? -turn : turn;
	const left = steer < -0.08;
	const right = steer > 0.08;
	if (recovery) drive.simulateControl(reversing ? "down" : "up");
	else if (!monster.wallSlide) drive.simulateControl("up");
	if (left) drive.simulateControl("left");
	if (right) drive.simulateControl("right");
	UpdateWheels(runtime, monster, left, right);
}

const NavigationCellSize = 24;
const NavigationGrids = new Map();
const VehicleNavigation = new WeakMap();
const GridSteps = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];

function NavigationState(vehicle)
{
	if (!VehicleNavigation.has(vehicle)) VehicleNavigation.set(vehicle, { path: [], planAt: 0 });
	return VehicleNavigation.get(vehicle);
}

function NavigationGrid(runtime, clearance)
{
	const walls = Instances(runtime, CFG.WallType);
	const cached = NavigationGrids.get(clearance);
	if (cached && cached.walls.length === walls.length && cached.walls.every((wall, index) => wall === walls[index]))
		return cached;

	const cols = Math.ceil(runtime.layout.width / NavigationCellSize);
	const rows = Math.ceil(runtime.layout.height / NavigationCellSize);
	const bounds = walls.map(wall => wall.getBoundingBox());
	const cells = new Uint8Array(cols * rows);
	const grid = { walls: [...walls], bounds, cols, rows, cells, clearance };
	for (let index = 0; index < cells.length; index++)
	{
		const point = GridPoint(grid, index);
		cells[index] = bounds.some(rect => point.x >= rect.left - clearance && point.x <= rect.right + clearance &&
			point.y >= rect.top - clearance && point.y <= rect.bottom + clearance) ? 1 : 0;
	}
	NavigationGrids.set(clearance, grid);
	return grid;
}

function GridPoint(grid, index)
{
	return {
		x: (index % grid.cols + 0.5) * NavigationCellSize,
		y: (Math.floor(index / grid.cols) + 0.5) * NavigationCellSize,
	};
}

function NavigationClear(grid, from, to, clearance = grid.clearance)
{
	for (const rect of grid.bounds)
	{
		const left = rect.left - clearance;
		const right = rect.right + clearance;
		const top = rect.top - clearance;
		const bottom = rect.bottom + clearance;
		if (Math.max(from.x, to.x) < left || Math.min(from.x, to.x) > right ||
			Math.max(from.y, to.y) < top || Math.min(from.y, to.y) > bottom) continue;
		if (from.x >= left && from.x <= right && from.y >= top && from.y <= bottom) return false;
		if (to.x >= left && to.x <= right && to.y >= top && to.y <= bottom) return false;
		if (SegmentSegment(from.x, from.y, to.x, to.y, left, top, right, top) !== null ||
			SegmentSegment(from.x, from.y, to.x, to.y, right, top, right, bottom) !== null ||
			SegmentSegment(from.x, from.y, to.x, to.y, right, bottom, left, bottom) !== null ||
			SegmentSegment(from.x, from.y, to.x, to.y, left, bottom, left, top) !== null) return false;
	}
	return true;
}

function Navigate(runtime, vehicle, goal, clearance)
{
	const grid = NavigationGrid(runtime, clearance);
	if (NavigationClear(grid, vehicle, goal)) return goal;

	const state = NavigationState(vehicle);
	const now = runtime.gameTime;
	if (state.grid !== grid || now >= state.planAt)
	{
		state.grid = grid;
		state.planAt = now + 0.45 + (vehicle.uid % 5) * 0.05;
		state.path = FindNavigationPath(grid, vehicle, goal);
	}
	while (state.path.length > 1 && (Distance(vehicle, state.path[0]) < 15 || NavigationClear(grid, vehicle, state.path[1])))
		state.path.shift();
	return state.path[0] ?? goal;
}

function FindNavigationPath(grid, from, goal)
{
	const { cols, rows, cells } = grid;
	let start = -1;
	let startDistance = Infinity;
	for (let index = 0; index < cells.length; index++)
	{
		if (cells[index]) continue;
		const point = GridPoint(grid, index);
		const distance = Distance(from, point);
		if (distance >= startDistance || !NavigationClear(grid, from, point, 5)) continue;
		start = index;
		startDistance = distance;
	}
	if (start < 0) return [];

	const visited = new Int32Array(cells.length).fill(-1);
	const queue = [start];
	visited[start] = start;
	let end = start;
	let goalDistance = Infinity;

	for (let cursor = 0; cursor < queue.length; cursor++)
	{
		const index = queue[cursor];
		const point = GridPoint(grid, index);
		const distance = Distance(point, goal);
		if (distance < goalDistance)
		{
			end = index;
			goalDistance = distance;
		}
		if (distance < NavigationCellSize * 0.75 && NavigationClear(grid, point, goal, 5)) break;

		const x = index % cols;
		const y = Math.floor(index / cols);
		for (const [dx, dy] of GridSteps)
		{
			if (x + dx < 0 || x + dx >= cols || y + dy < 0 || y + dy >= rows) continue;
			const next = index + dx + dy * cols;
			if (cells[next] || visited[next] >= 0) continue;
			if (dx && dy && (cells[index + dx] || cells[index + dy * cols])) continue;
			visited[next] = index;
			queue.push(next);
		}
	}

	const path = [GridPoint(grid, end)];
	while (end !== start)
	{
		end = visited[end];
		path.push(GridPoint(grid, end));
	}
	return path.reverse();
}

// ===== Колёса: поворачиваются, когда рулим =====
function UpdateWheels(runtime, car, left, right)
{
	let target = 0;
	if (left)  target = -WheelMaxTurn;
	if (right) target =  WheelMaxTurn;

	// плавно доворачиваем колёса к нужному углу
	WheelTurn += (target - WheelTurn) * Math.min(1, runtime.dt * 10);

	for (const wheel of runtime.objects.Колесо?.instances() ?? [])
		wheel.angle = car.angle + WheelTurn * Math.PI / 180;
}

// ===== Колёса охотников =====
// На макете ставишь колёса «КолесоВрага» на ОДНОГО охотника (как на машине).
// В начале раунда код запоминает, где они стоят, и даёт такие же колёса каждому охотнику.

function CreateEnemyWheels(runtime)
{
	const Wheel = runtime.objects.КолесоВрага;
	if (!Wheel) return;

	// запоминаем положение образцов относительно ближайшего охотника и убираем их
	const places = [];
	for (const sample of Wheel.getAllInstances())
	{
		let owner = null, best = Infinity;
		for (const e of runtime.objects.enemy.instances())
		{
			const d = Distance(sample, e);
			if (d < best) { best = d; owner = e; }
		}
		if (owner)
		{
			// сдвиг колеса переводим в систему координат машины: x — вперёд, y — вбок
			const dx = sample.x - owner.x, dy = sample.y - owner.y;
			const c = Math.cos(owner.angle), s = Math.sin(owner.angle);
			places.push({ x: dx * c + dy * s, y: -dx * s + dy * c, w: sample.width, h: sample.height });
		}
		sample.destroy();
	}

	// каждому охотнику — такие же колёса, прикреплённые к нему
	for (const enemy of runtime.objects.enemy.instances())
	{
		enemy.wheels = [];
		enemy.wheelTurn = 0;
		enemy.prevAngle = enemy.angle;

		const c = Math.cos(enemy.angle), s = Math.sin(enemy.angle);
		for (const p of places)
		{
			const wheel = Wheel.createInstance(enemy.layer.name,
				enemy.x + p.x * c - p.y * s,
				enemy.y + p.x * s + p.y * c);
			wheel.width = p.w;
			wheel.height = p.h;
			wheel.angle = enemy.angle;
			wheel.moveAdjacentToInstance?.(enemy, false);   // под кузов

			enemy.addChild(wheel, { transformX: true, transformY: true, transformAngle: true, destroyWithParent: true });
			enemy.wheels.push(wheel);
		}
	}
}

// колёса охотника поворачиваются в ту сторону, куда он сейчас разворачивается
function UpdateEnemyWheels(runtime)
{
	if (runtime.dt <= 0) return;   // пауза

	for (const enemy of runtime.objects.enemy.instances())
	{
		if (!enemy.wheels) continue;

		// Нормируем поворот колёс на угловую скорость охотника.
		const diff = Math.atan2(Math.sin(enemy.angle - enemy.prevAngle), Math.cos(enemy.angle - enemy.prevAngle));
		enemy.prevAngle = enemy.angle;
		const steer = Math.max(-1, Math.min(1, diff / (HunterFleeTurnRate * Math.PI / 180 * runtime.dt)));   // -1 влево … 1 вправо

		// плавно доворачиваем колёса, как у машины
		enemy.wheelTurn += (steer * WheelMaxTurn - enemy.wheelTurn) * Math.min(1, runtime.dt * 10);

		for (const wheel of enemy.wheels)
			wheel.angle = enemy.angle + enemy.wheelTurn * Math.PI / 180;
	}
}

// ===== Столкновения =====
function StartRamRecovery(runtime, car, contactAngle)
{
	const state = NavigationState(car);
	if (state.ramRecovery) return;

	const drive = car.behaviors.Машина;
	const now = runtime.gameTime;
	const side = Math.sin(contactAngle - car.angle);
	const rearBlocked = ProbeSolid(car, -Math.cos(car.angle) * 32, -Math.sin(car.angle) * 32);
	state.ramRecovery = {
		x: car.x, y: car.y,
		until: now + RamRecoveryTimeout,
		turnAt: rearBlocked ? now : now + 0.2,
		steer: side < 0 ? "left" : "right",
	};
	state.stuckFor = 0;
	state.reverseUntil = 0;
	state.topSpeed ??= drive.maxSpeed;
	drive.stop();
	drive.maxSpeed = 130;
	car.wallSlide = null;
}

// Раздвигаем корпуса по линии контакта. У стены уступает место Монстр.
function SeparateVehicles(car, hunter, nx, ny)
{
	const limit = Math.ceil((Math.hypot(car.width, car.height) + Math.hypot(hunter.width, hunter.height)) / 2);
	for (let i = 0; i < limit && car.testOverlap(hunter); i += 2)
	{
		if (!ProbeSolid(hunter, nx * 2, ny * 2))
		{
			hunter.x += nx * 2;
			hunter.y += ny * 2;
		}
		else if (!ProbeSolid(car, -nx * 2, -ny * 2))
		{
			car.x -= nx * 2;
			car.y -= ny * 2;
		}
		else
		{
			// В углу оба направления могут быть перекрыты. Возвращаемся к последней свободной позиции.
			for (const vehicle of [car, hunter])
			{
				const previous = vehicle.clearPosition;
				if (!previous || ProbeSolid(vehicle, previous.x - vehicle.x, previous.y - vehicle.y)) continue;
				vehicle.x = previous.x;
				vehicle.y = previous.y;
			}
			break;
		}
	}
}

function CheckHits(runtime, car)
{
	const drive = car.behaviors.Машина;
	if (!drive) return;
	const vx = car.wallSlide?.vx ?? drive.vectorX;
	const vy = car.wallSlide?.vy ?? drive.vectorY;
	const speed = Math.hypot(vx, vy);
	let retention = 1;

	const hunters = runtime.objects.enemy.getAllInstances().filter(enemy => !enemy.downed && !enemy.dead);
	for (const enemy of hunters)
	{
		enemy.ramCooldown = Math.max(0, (enemy.ramCooldown ?? 0) - runtime.dt);
		if (!car.testOverlap(enemy))
		{
			// Небольшой зазор после коррекции положения ещё не означает новый таран.
			if (enemy.ramContact && !RectanglesOverlap(car.getBoundingBox(), enemy.getBoundingBox(), 6))
				enemy.ramContact = false;
			continue;
		}
		const angle = AngleFromTo(car, enemy);
		const forwardX = Math.cos(angle);
		const forwardY = Math.sin(angle);
		const approach = vx * forwardX + vy * forwardY;
		SeparateVehicles(car, enemy, forwardX, forwardY);
		if (enemy.ramContact) continue;
		enemy.ramContact = true;
		if (!PlayerIsMonster && approach > 0) StartRamRecovery(runtime, car, angle);
		const normalSpeedRatio = speed > 0 ? Math.max(0, Math.min(1, approach / speed)) : 0;
		retention = Math.min(retention, 1 - (1 - LightImpactSpeedRetained) * normalSpeedRatio ** 2);
		const closingSpeed = approach - ((enemy.hunterMotionX ?? 0) * forwardX + (enemy.hunterMotionY ?? 0) * forwardY);
		const pushSpeed = Math.min(MaxHunterPushSpeed, Math.max(0, closingSpeed) * RamPush);
		enemy.pushX = forwardX * pushSpeed;
		enemy.pushY = forwardY * pushSpeed;
		if (speed >= RamMinSpeed && approach >= RamMinClosingSpeed && closingSpeed >= RamMinClosingSpeed)
		{
			if (enemy.ramCooldown > 0) continue;
			DamageHunter(runtime, enemy, closingSpeed * RamDamage);
		}
	}
	// Смещение Монстра у стены может вернуть его в контакт с другой машиной.
	for (const enemy of hunters)
	{
		if (enemy.downed) continue;
		if (car.testOverlap(enemy))
		{
			const angle = AngleFromTo(car, enemy);
			SeparateVehicles(car, enemy, Math.cos(angle), Math.sin(angle));
		}
		enemy.clearPosition = { x: enemy.x, y: enemy.y };
	}
	car.clearPosition = { x: car.x, y: car.y };
	if (retention < 1)
	{
		drive.speed *= retention;
		if (car.wallSlide) car.wallSlide.speed *= retention;
	}
}

// ===== Неуязвимость: машина полупрозрачная =====
function UpdateInvuln(runtime, car)
{
	if (Invuln > 0)
	{
		Invuln -= runtime.dt;
		car.opacity = 0.5;
	}
	else
	{
		car.opacity = 1;
	}
}

// Ждущие возрождения остаются участниками матча.
function RemainingHunters(runtime)
{
	return runtime.objects.enemy.getAllInstances().filter(hunter => !hunter.dead && hunter.lives > 0);
}

function GetRoundWinner(runtime)
{
	if (HP <= 0) return "hunters";
	if (!RemainingHunters(runtime).length) return "monster";
	return GameTimeLeft <= 0 ? "hunters" : null;
}

function FinishRound(runtime, winner)
{
	RoundResult = { winner, timedOut: HP > 0 && GameTimeLeft === 0 && winner === "hunters" };
	const { layout } = runtime;
	const vehicles = [...LiveMonsters(runtime), ...runtime.objects.enemy.getAllInstances()]
		.filter(vehicle => !vehicle.dead && !vehicle.downed);
	const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
	RoundScene = {
		elapsed: 0, reducedMotion, vehicles,
		camera: { x: layout.scrollX, y: layout.scrollY, scale: layout.scale },
		effects: [...ArenaObstacles.filter(obstacle => !obstacle.permanent).map(obstacle => obstacle.sprite), ...FireZones.flatMap(zone => [zone.base, zone.flames])]
			.map(sprite => ({ sprite, opacity: sprite.opacity })),
		dialogShown: false,
	};
	for (const vehicle of vehicles)
	{
		VehicleNavigation.delete(vehicle);
		const weapon = hunterState.get(vehicle);
		if (weapon) weapon.aim = null;
		if (reducedMotion) vehicle.behaviors.Машина?.stop();
	}
	runtime.mouse?.setCursorStyle("default");
	CurrentEvent = "";
	DarkTarget = 0;
	ArenaHud?.remove();
	ArenaHud = undefined;
	for (const bar of runtime.objects.ПолоскаЗдоровья?.instances() ?? []) bar.isVisible = false;
	SetRoundAudio(winner === (PlayerIsMonster ? "monster" : "hunters"));
}

function UpdateRoundScene(runtime)
{
	const scene = RoundScene;
	scene.elapsed += runtime.dt;
	const { layout } = runtime;
	const progress = scene.reducedMotion ? 1 : Math.min(1, scene.elapsed / RoundOverviewTime);
	const eased = progress * progress * (3 - 2 * progress);
	const start = scene.camera;
	const fit = ArenaFitScale(runtime);
	SetArenaView(runtime,
		start.x + (layout.width / 2 - start.x) * eased,
		start.y + (layout.height / 2 - start.y) * eased,
		Math.max(fit, start.scale + (fit - start.scale) * eased)
	);

	if (scene.effects.length)
	{
		const opacity = Math.max(0, 1 - scene.elapsed / ArenaEffectFadeTime);
		for (const effect of scene.effects) effect.sprite.opacity = effect.opacity * opacity;
		if (opacity === 0)
		{
			RemoveArenaObstacles();
			RemoveFire();
			scene.effects.length = 0;
		}
	}

	for (const vehicle of scene.vehicles)
	{
		if (vehicle.behaviors.Машина) UpdateInvuln(runtime, vehicle);
		else UpdateHunterProtection(vehicle, runtime.dt);
		if (!scene.reducedMotion || scene.dialogShown) CruiseAfterRound(runtime, vehicle);
	}
	if (!scene.reducedMotion || scene.dialogShown) ApplyPush(runtime);
	if (lasers.length) UpdateLasers(runtime, runtime.dt);
	UpdateDarkness(runtime);
	UpdateEnemyWheels(runtime);
	UpdateGuns(runtime);
	UpdateHealthBars(runtime);

	if (!scene.dialogShown && scene.elapsed >= RoundDialogDelay)
	{
		scene.dialogShown = true;
		const victory = RoundResult.winner === (PlayerIsMonster ? "monster" : "hunters");
		ShowPopup(runtime, victory ? "victory" : "defeat", RoundResult);
	}
}

function CruiseAfterRound(runtime, vehicle)
{
	const drive = vehicle.behaviors.Машина;
	if (drive) CheckMonsterWallContact(runtime, vehicle);
	const clearance = drive ? 48 : 34;
	const state = NavigationState(vehicle);
	if (!state.cruiseTarget || Distance(vehicle, state.cruiseTarget) < 80 || runtime.gameTime >= state.cruiseUntil)
	{
		const grid = NavigationGrid(runtime, clearance);
		let bestScore = -Infinity;
		for (let attempt = 0; attempt < 32; attempt++)
		{
			const index = RandInt(0, grid.cells.length - 1);
			if (grid.cells[index]) continue;
			const point = GridPoint(grid, index);
			const distance = Distance(vehicle, point);
			if (distance < 220 || distance > 1050) continue;
			const score = 1.5 * Math.cos(AngleFromTo(vehicle, point) - vehicle.angle) +
				(NavigationClear(grid, vehicle, point) ? 1 : 0);
			if (score <= bestScore) continue;
			bestScore = score;
			state.cruiseTarget = point;
		}
		state.cruiseUntil = runtime.gameTime + 7;
		state.planAt = 0;
	}
	if (!state.cruiseTarget) return;

	const next = Navigate(runtime, vehicle, state.cruiseTarget, clearance);
	if (drive)
	{
		DriveMonsterToward(runtime, vehicle, next, next === state.cruiseTarget, 150);
		return;
	}
	const recovery = WallRecovery(runtime, vehicle);
	if (recovery)
	{
		DriveHunter(runtime, vehicle, recovery * 90);
		return;
	}
	const angle = AngleFromTo(vehicle, next) - vehicle.angle;
	const turn = Math.atan2(Math.sin(angle), Math.cos(angle));
	const step = Math.PI * 0.58 * runtime.dt;
	TurnHunter(vehicle, vehicle.angle + Math.max(-step, Math.min(step, turn)));
	DriveHunter(runtime, vehicle, Math.abs(turn) > 0.65 ? 65 : 138);
}

// ===================================================
// ===================== ИВЕНТЫ АРЕНЫ ================
// ===================================================
// Контрольные точки событий отсчитываются от начала матча.
// Перед сменой HUD выделяет предупреждение, таймер подаёт короткий сигнал.

const EventInterval = 30;
const EventDuration = 12;
const EventWarning = 3;      // за сколько секунд до смены предупреждаем

const EVENT_DARK  = "Отключение света";
const EVENT_WALLS = "Препятствия";
const EVENT_FIRE  = "Опасные зоны";
const EventList = [EVENT_DARK, EVENT_WALLS, EVENT_FIRE];

let EventTimeLeft = EventInterval;
let EventDurationLeft = 0;
let CurrentEvent = "";               // какой ивент идёт сейчас ("" — никакого)
let NextEvent = "";                  // какой ивент будет следующим

const EventMargin = 150;       // стены и огонь не появляются ближе этого к краю арены

// вызывается в начале раунда (StartGame).
// Стены и огонь прошлого раунда Construct уже удалил вместе с макетом — просто забываем их
function ResetEvents()
{
	EventTimeLeft = EventInterval;
	CurrentEvent = "";
	EventDurationLeft = 0;
	NextEvent = PickEvent("");
	ArenaObstacles = [];
	ObstacleSolids.clear();
	FireZones = [];
}

// случайный ивент, но не тот, что идёт сейчас
function PickEvent(except)
{
	const alternatives = EventList.filter(name => name !== except);
	const pool = alternatives.length ? alternatives : EventList;
	return pool.length ? pool[RandInt(0, pool.length - 1)] : "";
}

// ===== Таймер ивентов (каждый кадр) =====
function UpdateEvents(runtime)
{
	const before = Math.ceil(EventTimeLeft);
	EventTimeLeft -= runtime.dt;
	if (EventTimeLeft <= 0)
	{
		StopEvent(runtime, CurrentEvent);
		CurrentEvent = StartEvent(runtime, NextEvent) ? NextEvent : "";
		NextEvent = PickEvent(CurrentEvent || NextEvent);
		EventTimeLeft += EventInterval;
		EventDurationLeft = CurrentEvent ? EventDuration : 0;
		if (CurrentEvent) PlayClip("effect_start.mp3", 0.35);
	}
	const seconds = Math.ceil(EventTimeLeft);
	if (NextEvent && EventTimeLeft + 0.001 < GameTimeLeft && seconds <= 5 && seconds !== before) PlayClip("timer.mp3", 0.03);
}

function UpdateArenaEffects(runtime, car)
{
	if (CurrentEvent)
	{
		EventDurationLeft -= runtime.dt;
		if (EventDurationLeft <= 0)
		{
			StopEvent(runtime, CurrentEvent);
			CurrentEvent = "";
		}
	}
	UpdateArenaObstacles(runtime);
	if (CurrentEvent === EVENT_FIRE) UpdateFire(runtime, car);
	UpdateDarkness(runtime);
}

function StartEvent(runtime, name)
{
	if (name === EVENT_DARK && Dark)
	{
		DarkTarget = DarkOpacity;
		return true;
	}
	if (name === EVENT_WALLS)
	{
		SpawnArenaObstacles(runtime);
		return ArenaObstacles.some(obstacle => !obstacle.permanent);
	}
	if (name === EVENT_FIRE)
	{
		SpawnFire(runtime);
		return FireZones.length > 0;
	}
	return false;
}

function StopEvent(runtime, name)
{
	if (name === EVENT_DARK)  DarkTarget = 0;             // свет плавно включается
	if (name === EVENT_WALLS) RemoveArenaObstacles();
	if (name === EVENT_FIRE)  RemoveFire();
}

// Аудиофайлы проекта воспроизводятся через общий регулятор громкости.
let AudioCtx = null;
const AudioChannels = {
	music: { volume: 100, gain: null },
	effects: { volume: 100, gain: null },
};

function SetChannelVolume(channel, value)
{
	channel.volume = value;
	EnableSound();
	if (channel.gain) channel.gain.gain.value = value / 100;
}

function EnableSound()
{
	if (typeof AudioContext === "undefined") return;
	if (!AudioCtx)
	{
		AudioCtx = new AudioContext();
		for (const channel of Object.values(AudioChannels))
		{
			channel.gain = AudioCtx.createGain();
			channel.gain.gain.value = channel.volume / 100;
			channel.gain.connect(AudioCtx.destination);
		}
	}
	if (AudioCtx.state === "suspended") AudioCtx.resume().catch(() => {});
}

let AudioRuntime;
let AudioScene = 0;
let RoundAudioEnded = false;
let EngineClip = "";
let EngineChange = 0;
let NextShotSound = 1;
const ClipBuffers = new Map();
const PlayingClips = new Set();

function StopSceneSounds()
{
	AudioScene++;
	for (const source of PlayingClips) source.stop();
	PlayingClips.clear();
	EngineClip = "";
}

function StartAudioScene(runtime, theme)
{
	StopSceneSounds();
	AudioRuntime = runtime;
	NextShotSound = 1;
	RoundAudioEnded = false;
	EnableSound();
	if (AudioCtx)
	{
		const music = AudioChannels.music;
		music.gain.gain.cancelScheduledValues(AudioCtx.currentTime);
		music.gain.gain.setValueAtTime(music.volume / 100, AudioCtx.currentTime);
	}
	PlayClip(theme, 0.035, true, false, AudioChannels.music);
}

function LoadClip(name)
{
	if (!ClipBuffers.has(name))
	{
		const buffer = AudioRuntime.assets.getProjectFileUrl(name)
			.then(url => fetch(url)).then(response => response.arrayBuffer())
			.then(data => AudioCtx.decodeAudioData(data))
			.catch(error => {
				ClipBuffers.delete(name);
				throw error;
			});
		ClipBuffers.set(name, buffer);
	}
	return ClipBuffers.get(name);
}

function SetRoundAudio(victory)
{
	RoundAudioEnded = true;
	EngineChange++;
	if (!AudioCtx) return;

	const now = AudioCtx.currentTime;
	const music = AudioChannels.music;
	music.gain.gain.setTargetAtTime(music.volume / 100 * 0.4, now, 0.22);
	for (const source of PlayingClips)
	{
		if (!source.engine) continue;
		source.clipGain.setTargetAtTime(0, now, 0.1);
		source.stop(now + 0.5);
	}
	PlayClip(victory ? "success.mp3" : "failure.mp3", 0.5);
}

async function PlayClip(name, level, loop = false, engine = false, channel = AudioChannels.effects)
{
	if (!AudioCtx || (!loop && channel.volume === 0)) return;
	const scene = AudioScene;
	const engineChange = EngineChange;
	try
	{
		const buffer = await LoadClip(name);
		if (scene !== AudioScene || (engine && engineChange !== EngineChange)) return;
		const source = AudioCtx.createBufferSource();
		source.buffer = buffer;
		source.loop = loop;
		source.engine = engine;
		const gain = AudioCtx.createGain();
		gain.gain.value = level;
		source.clipGain = gain.gain;
		source.connect(gain);
		gain.connect(channel.gain);
		source.onended = () => {
			PlayingClips.delete(source);
			source.disconnect();
			gain.disconnect();
		};
		PlayingClips.add(source);
		source.start();
	}
	catch (error) { console.warn("Ошибка аудио", name, error); }
}

function UpdateEngine(up, down, speed)
{
	if (RoundAudioEnded) return;
	const braking = (down && speed > 1) || (up && speed < -1);
	const moving = up || down || Math.abs(speed) > 1;
	const name = braking ? "car_brakes.mp3" : moving ? "car_acceleration.mp3" : "car_static.mp3";
	if (name === EngineClip) return;
	EngineClip = name;
	EngineChange++;
	for (const source of PlayingClips)
		if (source.engine) source.stop();
	const level = name === "car_static.mp3" ? 0.22 : 0.09;
	PlayClip(name, level, true, true);
}

// ===== Ивент «Отключение света» =====
// Чёрный спрайт «Тьма» закрывает весь экран и плавно становится непрозрачным.
// У каждой машины есть спрайт «Фары»: он не рисуется сам, а стирает темноту под собой,
// поэтому перед машиной остаётся освещённое пятно.
// Всё это лежит на слое HUD (верхний слой), под интерфейсом.

const DarkOpacity = 0.88;   // за пределами фар различимы границы арены
const DarkFadeTime = 1.5;    // за сколько секунд свет гаснет и включается
const LightLength = 560;     // длина пятна света от фар (в пикселях игрового мира)
const LightWidth = 420;      // ширина пятна света

let Dark = null;             // спрайт темноты
let DarkTarget = 0;          // к какой непрозрачности темнота сейчас идёт (0 или DarkOpacity)

// вызывается в начале раунда (StartGame)
function CreateDarkness(runtime)
{
	Dark = null;
	DarkTarget = 0;

	const DarkType = runtime.objects.Тьма;
	const LightType = runtime.objects.Фары;
	if (!DarkType || !LightType) return;

	// без этого фары стирали бы не только темноту, но и саму игру под ней
	runtime.layout.getLayer("HUD").isForceOwnTexture = true;

	// чёрный спрайт чуть больше экрана, пока полностью прозрачный
	Dark = DarkType.createInstance("HUD", runtime.viewportWidth / 2, runtime.viewportHeight / 2);
	Dark.width = runtime.viewportWidth * 1.2;
	Dark.height = runtime.viewportHeight * 1.2;
	Dark.opacity = 0;

	// фары — по одной на каждую машину
	const cars = [runtime.objects.car.getFirstInstance(), ...runtime.objects.enemy.instances()];
	for (const car of cars)
	{
		if (!car) continue;
		const light = LightType.createInstance("HUD", 0, 0);
		light.blendMode = "destination-out";   // стирает то, что нарисовано под ней
		light.owner = car;
		light.moveToBottom();                  // под интерфейс
	}

	Dark.moveToBottom();   // темнота — в самом низу HUD: под фарами и под интерфейсом
}

// каждый кадр: темнота плавно появляется или исчезает, фары едут за машинами
function UpdateDarkness(runtime)
{
	if (!Dark) return;

	// плавно двигаем непрозрачность к нужной
	const step = DarkOpacity / DarkFadeTime * runtime.dt;
	if (Dark.opacity < DarkTarget) Dark.opacity = Math.min(Dark.opacity + step, DarkTarget);
	else                           Dark.opacity = Math.max(Dark.opacity - step, DarkTarget);

	const isDark = Dark.opacity > 0;
	const scale = runtime.layout.scale;   // приближение камеры

	for (const light of runtime.objects.Фары.instances())
	{
		const car = light.owner;
		if (!car) continue;

		// машина уничтожена — фара тоже
		if (car.dead)
		{
			light.destroy();
			continue;
		}

		light.isVisible = isDark && car.isVisible;
		if (!light.isVisible) continue;
		light.opacity = car.respawnProtection > 0 ? car.opacity : 1;

		// фара стоит на машине и светит вперёд. HUD не двигается за камерой,
		// поэтому место машины переводим из игрового мира в экранное
		const point = WorldToScreen(runtime, car.x, car.y);
		light.x = point.x;
		light.y = point.y;
		light.angle = car.angle;
		light.width = LightLength * scale;
		light.height = LightWidth * scale;
	}

}

// точка игрового мира → точка на экране (в координатах слоя HUD)
function WorldToScreen(runtime, x, y)
{
	const layout = runtime.layout;
	return {
		x: (x - layout.scrollX) * layout.scale + runtime.viewportWidth / 2,
		y: (y - layout.scrollY) * layout.scale + runtime.viewportHeight / 2
	};
}

// ===== Ивент «Препятствия» =====
const ObstacleTypes = [
	{ name: "Barrel", scale: 0.17, intact: [367, 587], broken: [415, 567], hp: 40 },
	{ name: "Barrier", scale: 0.21, intact: [602, 358], broken: [602, 371], hp: 85 },
	{ name: "Block", scale: 0.19, intact: [577, 380], broken: [595, 447], hp: 155 },
];
const ArenaEffectFadeTime = 1;
const ArenaEventObjectGap = 52;
const ArenaEventVehicleGap = 125;
let ArenaObstacles = [];
const ObstacleSolids = new Map();

function RectanglesOverlap(a, b, gap = 0)
{
	return a.left < b.right + gap && a.right > b.left - gap &&
		a.top < b.bottom + gap && a.bottom > b.top - gap;
}

function FindArenaEventPosition(runtime, width, height, fixedBounds, carBounds, occupiedBounds)
{
	const halfWidth = width / 2;
	const halfHeight = height / 2;
	const left = EventMargin + halfWidth;
	const right = runtime.layout.width - EventMargin - halfWidth;
	const top = EventMargin + halfHeight;
	const bottom = runtime.layout.height - EventMargin - halfHeight;
	if (right <= left || bottom <= top) return null;

	const tryPosition = (x, y) =>
	{
		const bounds = { left: x - halfWidth, right: x + halfWidth, top: y - halfHeight, bottom: y + halfHeight };
		if (fixedBounds.some(item => RectanglesOverlap(bounds, item, ArenaEventObjectGap))) return null;
		if (carBounds.some(car => RectanglesOverlap(bounds, car, ArenaEventVehicleGap))) return null;
		if (occupiedBounds.some(item => RectanglesOverlap(bounds, item, ArenaEventObjectGap))) return null;
		return { x, y, bounds };
	};
	for (let attempt = 0; attempt < 40; attempt++)
	{
		const point = tryPosition(Rand(left, right), Rand(top, bottom));
		if (point) return point;
	}

	// На плотных схемах случайные попытки могут пропустить свободный участок.
	const step = 32;
	const columns = Math.ceil((right - left) / step) + 1;
	const rows = Math.ceil((bottom - top) / step) + 1;
	const count = columns * rows;
	const start = RandInt(0, count - 1);
	for (let offset = 0; offset < count; offset++)
	{
		const index = (start + offset) % count;
		const x = left + (right - left) * (index % columns) / (columns - 1);
		const y = top + (bottom - top) * Math.floor(index / columns) / (rows - 1);
		const point = tryPosition(x, y);
		if (point) return point;
	}
	return null;
}

function SpawnArenaObstacles(runtime)
{
	const type = runtime.objects.ArenaObstacle;
	if (!type) return;
	const cars = [runtime.objects.car.getFirstInstance(), ...runtime.objects.enemy.instances()];
	const carBounds = cars.filter(car => car && !car.dead && !car.downed).map(car => car.getBoundingBox());
	const wallBounds = Instances(runtime, CFG.WallType).map(wall => wall.getBoundingBox());
	for (const point of CurrentArenaLayout.pickups)
		wallBounds.push({ left: point.x - PickupSize / 2, right: point.x + PickupSize / 2,
			top: point.y - PickupSize / 2, bottom: point.y + PickupSize / 2 });
	const pool = [...ObstacleTypes, ...ObstacleTypes];
	while (pool.length)
	{
		const [model] = pool.splice(RandInt(0, pool.length - 1), 1);
		const rotated = Math.random() < 0.5;
		const [visualWidth, visualHeight] = model.intact.map(size => size * model.scale);
		const maxWidth = Math.max(model.intact[0], model.broken[0]) * model.scale;
		const maxHeight = Math.max(model.intact[1], model.broken[1]) * model.scale;
		const point = FindArenaEventPosition(runtime, rotated ? maxHeight : maxWidth, rotated ? maxWidth : maxHeight,
			wallBounds, carBounds, ArenaObstacles.map(obstacle => obstacle.bounds));
		if (!point) continue;

		CreateArenaObstacle(runtime, model, point, rotated, visualWidth, visualHeight);
	}
}

function CreateArenaObstacle(runtime, model, point, rotated, visualWidth, visualHeight, permanent = false)
{
	const sprite = runtime.objects.ArenaObstacle.createInstance("Слой 0", point.x, point.y);
	sprite.setAnimation(model.name + "Intact");
	sprite.width = visualWidth;
	sprite.height = visualHeight;
	sprite.angle = rotated ? Math.PI / 2 : 0;
	sprite.opacity = permanent ? 1 : 0;
	sprite.isVisible = true;
	sprite.isCollisionEnabled = true;

	// Стандартный Solid остаётся доступен навигации, машинам и проверке попаданий.
	const width = (rotated ? visualHeight : visualWidth) * 0.88;
	const height = (rotated ? visualWidth : visualHeight) * 0.88;
	const solid = runtime.objects.wall.createInstance("Слой 0", point.x - width / 2, point.y - height / 2);
	solid.width = width;
	solid.height = height;
	solid.angle = 0;
	solid.isVisible = false;
	const obstacle = { ...point, model, hp: model.hp, sprite, solid, permanent, visualWidth, visualHeight, phase: "intact", contacts: new Set() };
	ObstacleSolids.set(solid, obstacle);
	ArenaObstacles.push(obstacle);
}

function RemoveObstacleSolid(obstacle)
{
	const solid = obstacle.solid;
	if (!solid) return;
	ObstacleSolids.delete(solid);
	solid.isCollisionEnabled = false;
	solid.destroy();
	obstacle.solid = null;
}

function DamageArenaObstacle(runtime, obstacle, vehicle, impactSpeed)
{
	if (RoundResult || vehicle.respawnProtection > 0 || obstacle.phase !== "intact" ||
		impactSpeed <= RamMinSpeed || obstacle.contacts.has(vehicle)) return false;

	obstacle.contacts.add(vehicle);
	obstacle.hp = Math.max(0, obstacle.hp - (impactSpeed - RamMinSpeed) * 0.6);
	if (obstacle.hp > 0) return false;

	obstacle.phase = "breaking";
	RemoveObstacleSolid(obstacle);
	PlayClip("explosion.mp3", 0.3);
	SpawnExplosion(runtime, obstacle.x, obstacle.y, obstacle.sprite.layer.name, () => {
		if (obstacle.phase !== "breaking") return;
		const { model, sprite } = obstacle;
		sprite.setAnimation(model.name + "Broken");
		sprite.width = obstacle.visualWidth * model.broken[0] / model.intact[0];
		sprite.height = obstacle.visualHeight * model.broken[1] / model.intact[1];
		sprite.moveToBottom();
		obstacle.phase = "broken";
	}, Math.max(obstacle.sprite.width, obstacle.sprite.height) * 1.6);
	return true;
}

function ArenaEventOpacity()
{
	const elapsed = EventDuration - EventDurationLeft;
	const visibility = Math.max(0, Math.min(1, elapsed / ArenaEffectFadeTime, EventDurationLeft / ArenaEffectFadeTime));
	const pulse = (0.5 + 0.5 * Math.sin(visibility * Math.PI * 4)) * (1 - visibility);
	return visibility * (1 - pulse * 0.45);
}

function UpdateArenaObstacles(runtime)
{
	const cars = [runtime.objects.car.getFirstInstance(), ...runtime.objects.enemy.instances()]
		.filter(car => car && !car.dead && !car.downed);
	const opacity = ArenaEventOpacity();

	for (const obstacle of ArenaObstacles)
	{
		if (!obstacle.permanent) obstacle.sprite.opacity = opacity;
		for (const car of obstacle.contacts)
		{
			const gap = obstacle.phase === "intact" ? 32 : 8;
			if (car.dead || car.downed || !RectanglesOverlap(obstacle.bounds, car.getBoundingBox(), gap))
				obstacle.contacts.delete(car);
		}
		if (obstacle.phase !== "broken") continue;
		for (const car of cars)
		{
			if (obstacle.contacts.has(car) || !car.testOverlap(obstacle.sprite)) continue;
			obstacle.contacts.add(car);
			const drive = car.behaviors.Машина;
			if (drive)
			{
				drive.speed *= LightImpactSpeedRetained;
				if (car.wallSlide) car.wallSlide.speed *= LightImpactSpeedRetained;
			}
			else
			{
				car.hunterSpeed = (car.hunterSpeed ?? 0) * LightImpactSpeedRetained;
				car.hunterMotionX = (car.hunterMotionX ?? 0) * LightImpactSpeedRetained;
				car.hunterMotionY = (car.hunterMotionY ?? 0) * LightImpactSpeedRetained;
			}
		}
	}
}

function RemoveArenaObstacles()
{
	for (const obstacle of ArenaObstacles)
	{
		if (obstacle.permanent) continue;
		obstacle.phase = "removed";
		RemoveObstacleSolid(obstacle);
		obstacle.sprite.destroy();
	}
	ArenaObstacles = ArenaObstacles.filter(obstacle => obstacle.permanent);
}

// Car разворачивает вектор при контакте с Solid. Касательную проходим до этого вручную.
function CheckMonsterWallContact(runtime, car)
{
	const drive = car.behaviors.Машина;
	if (!drive?.isEnabled) return;
	const slide = car.wallSlide;
	const speed = slide?.speed ?? drive.speed;
	if (!speed)
	{
		car.wallSlide = null;
		if (PlayerIsMonster) drive.turnWhileStopped = false;
		return;
	}

	const vx = slide ? Math.cos(car.angle) * speed : drive.vectorX;
	const vy = slide ? Math.sin(car.angle) * speed : drive.vectorY;
	const dx = vx * runtime.dt;
	const dy = vy * runtime.dt;
	const wall = ProbeSolid(car, dx, dy) ?? ProbeSolid(car, dx * 2, dy * 2);
	if (!wall)
	{
		if (slide) drive.speed = speed;
		car.wallSlide = null;
		if (PlayerIsMonster) drive.turnWhileStopped = false;
		return;
	}

	const tangent = WallTangent(car, dx * 2, dy * 2);
	const impactSpeed = tangent ? Math.abs(tangent.x ? vy : vx) : Math.abs(speed);
	const obstacle = ObstacleSolids.get(wall);
	if (obstacle && DamageArenaObstacle(runtime, obstacle, car, impactSpeed))
	{
		drive.speed = speed * (tangent ? WallGlanceRetention : LightImpactSpeedRetained);
		car.wallSlide = null;
		return;
	}

	const factor = slide?.wall === wall ? 1 : WallGlanceRetention;
	const x = tangent ? tangent.x * factor / 2 : 0;
	const y = tangent ? tangent.y * factor / 2 : 0;
	if (tangent && !MoveVehicleInSteps(car, x, y))
	{
		car.wallSlide = { wall, speed: speed * factor, vx: x / runtime.dt, vy: y / runtime.dt };
		drive.stop();
		drive.turnWhileStopped = true;
		return;
	}

	car.wallSlide = null;
	if (obstacle)
		drive.speed = speed * LightImpactSpeedRetained;
	else drive.stop();
	RecordWallBlock(runtime, car, speed);
}

// ===== Ивент «Опасные зоны» =====
const FireCount = 3;
const FireWidth = 228;
const FireHeight = 152;
const FireFrameCount = 4;
const FireFramesPerSecond = 8;
const FireDamageFraction = 0.5;   // полная полоска здоровья за две секунды
let FireZones = [];

function SpawnFire(runtime)
{
	const type = runtime.objects.Огонь;
	if (!type) return;
	const cars = [runtime.objects.car.getFirstInstance(), ...runtime.objects.enemy.instances()];
	const carBounds = cars.filter(car => car && !car.dead && !car.downed).map(car => car.getBoundingBox());
	const fixedBounds = Instances(runtime, CFG.WallType).map(wall => wall.getBoundingBox());
	for (const pickup of Pickups)
		if (!pickup.inst.dead) fixedBounds.push(pickup.inst.getBoundingBox());

	for (let i = 0; i < FireCount; i++)
	{
		const point = FindArenaEventPosition(runtime, FireWidth, FireHeight, fixedBounds, carBounds,
			FireZones.map(zone => zone.bounds));
		if (!point) continue;

		const base = type.createInstance("Слой 0", point.x, point.y);
		base.setAnimation("HazardBase");
		base.width = FireWidth;
		base.height = FireHeight;
		base.isVisible = true;
		base.isCollisionEnabled = false;
		base.opacity = 0;
		base.moveToBottom();

		const flames = type.createInstance("Слой 0", point.x, point.y);
		flames.setAnimation("HazardFlames");
		flames.stopAnimation();
		flames.width = FireWidth;
		flames.height = FireHeight;
		flames.isVisible = true;
		flames.isCollisionEnabled = false;
		flames.opacity = 0;
		flames.blendMode = "additive";
		flames.moveAdjacentToInstance(base, true);

		FireZones.push({ ...point, base, flames, phase: RandInt(0, FireFrameCount - 1) });
	}
}

function UpdateFire(runtime, car)
{
	const elapsed = EventDuration - EventDurationLeft;
	const opacity = ArenaEventOpacity();
	for (const zone of FireZones)
	{
		const { base, flames, phase } = zone;
		const frame = (Math.floor(elapsed * FireFramesPerSecond) + phase) % FireFrameCount;
		if (flames.animationFrame !== frame)
		{
			flames.animationFrame = frame;
			flames.width = FireWidth;
			flames.height = FireHeight;
		}
		base.opacity = opacity;
		flames.opacity = opacity * 0.72;
	}

	// Пока загорается основание, даём секунду на выезд. При затухании урон снижается.
	const activeTime = Math.min(runtime.dt, Math.max(0, elapsed - ArenaEffectFadeTime));
	const damage = FireDamageFraction * activeTime * Math.min(1, EventDurationLeft / ArenaEffectFadeTime);
	if (damage <= 0) return;

	if (!car.downed && InFire(car)) DamageMonster(runtime, HPMax * damage);
	for (const hunter of runtime.objects.enemy.instances())
	{
		if (InFire(hunter)) DamageHunter(runtime, hunter, EnemyMaxHp * damage);
	}
}

function InFire(point, gap = 0)
{
	// Урон начинается внутри размеченного основания, за внешней кромкой свечения.
	const halfWidth = FireWidth * 0.44 + gap;
	const halfHeight = FireHeight * 0.41 + gap;
	return FireZones.some(zone => Math.abs(point.x - zone.x) <= halfWidth && Math.abs(point.y - zone.y) <= halfHeight);
}

function RemoveFire()
{
	for (const { base, flames } of FireZones)
	{
		base.destroy();
		flames.destroy();
	}
	FireZones = [];
}

// ===================================================
// ======= ПУЛ ОХОТНИКОВ, ЖИЗНИ (Lives), РЕСПАВН =====
// ===================================================

// ===== Настройки =====
const HunterCountMin = 4;          // минимум охотников (меньше в меню не поставить)
const HunterCountMax = 8;          // максимум охотников
let HunterCount = HunterCountMin;  // выбор в меню (хранится между раундами)

const HunterLivesMin = 1;
const HunterLivesMax = 5;
let HunterLives = 2;

const RespawnDelay = 5;
const RespawnProtection = 3;
const RespawnFadeTime = 0.8;
const RespawnMargin = 150;         // случайные точки не ближе этого к краю арены
const RespawnMonsterDistance = 500;
const RespawnMateDistance = 250;
const RespawnTries = 40;

// ===== Состояние =====
let PoolKeep = [];      // охотники этого раунда
let PoolSurplus = [];   // лишние охотники с макета (удаляются в TrimHunterPool)
let Effects = [];       // летящие обломки и взрывы (см. блок «JUICE» ниже)

// ===== Старт раунда: набираем стаю =====
// Вызывается в StartGame ДО цикла, который выставляет охотникам hp (чтобы новые тоже его получили,
// а потом пушки, колёса и полоски создались на всех).
// Образец — охотник, рядом с которым на макете лежат пушка и колёса. Остальных охотников с макета
// оставляем сколько нужно, недостающих создаём, лишних удалит TrimHunterPool.
function StartHunterPool(runtime)
{
	// эффекты прошлого раунда Construct уже удалил вместе с макетом — просто забываем их
	Effects = [];
	PoolKeep = [];
	PoolSurplus = [];

	const Hunter = runtime.objects[CFG.HunterType];
	const onLayout = Hunter?.getAllInstances() ?? [];
	if (onLayout.length === 0) return;

	const template = FindHunterTemplate(runtime, onLayout);
	const others = onLayout.filter(h => h !== template);
	const keep = [template, ...others.slice(0, HunterCount - 1)];
	PoolSurplus = others.slice(HunterCount - 1);

	// недостающих создаём из того же объекта
	while (keep.length < HunterCount)
	{
		const hunter = Hunter.createInstance(template.layer.name, template.x, template.y);
		hunter.width = template.width;
		hunter.height = template.height;
		hunter.angle = template.angle;

		const spot = FindSafePoint(runtime, hunter, keep);
		if (!spot)
		{
			hunter.destroy();
			break;
		}
		hunter.x = spot.x;
		hunter.y = spot.y;
		hunter.angle = spot.angle;

		keep.push(hunter);
	}

	for (const hunter of keep)
	{
		hunter.lives = HunterLives;
		hunter.downed = false;     // true — взорван и ждёт возрождения
		hunter.respawnIn = 0;
		hunter.respawnProtection = 0;
	}
	PoolKeep = keep;
}

// Вызывается в StartGame ПОСЛЕ выбора Player: удаляет лишних охотников с макета.
// Пушки, колёса, полоски и фары у них уже созданы — старый код уберёт их сам, как у любого уничтоженного охотника.
function TrimHunterPool(runtime)
{
	for (const hunter of PoolSurplus) hunter.destroy();

	// Player мог выпасть на удалённого охотника — берём другого
	if (PoolSurplus.includes(Player))
		Player = PoolKeep[Math.floor(Math.random() * PoolKeep.length)] ?? null;

	PoolSurplus = [];
}

// образец — охотник, ближайший к пушке (а если пушки нет — к колёсам) на макете
function FindHunterTemplate(runtime, hunters)
{
	const sample = runtime.objects[CFG.GunType]?.getFirstInstance()
	            ?? runtime.objects.КолесоВрага?.getFirstInstance();
	if (!sample) return hunters[0];

	let best = hunters[0];
	for (const h of hunters)
		if (Distance(h, sample) < Distance(best, sample)) best = h;
	return best;
}

function FindSafePoint(runtime, hunter, mates, preferHidden = false)
{
	const layout = runtime.layout;
	const monster = runtime.objects.car.getFirstInstance();
	const observer = preferHidden && Player && !Player.downed && !Player.dead ? Player : monster;
	const walls = Instances(runtime, CFG.WallType);
	const home = { x: hunter.x, y: hunter.y, angle: hunter.angle };
	const halfW = runtime.viewportWidth / layout.scale / 2;
	const halfH = runtime.viewportHeight / layout.scale / 2;
	const view = {
		left: layout.scrollX - halfW, right: layout.scrollX + halfW,
		top: layout.scrollY - halfH, bottom: layout.scrollY + halfH,
	};
	const otherCars = monster && !monster.dead && !monster.downed ? [monster, ...mates] : mates;
	const left = RespawnMargin;
	const right = layout.width - RespawnMargin;
	const top = RespawnMargin;
	const bottom = layout.height - RespawnMargin;

	let result = null;
	let bestScore = -Infinity;
	const consider = (x, y) =>
	{
		const point = { x, y };
		if (CurrentArenaLayout.spawnExclusions?.some(([left, top, right, bottom]) =>
			x >= left && x <= right && y >= top && y <= bottom)) return false;
		if (InFire(point, 80)) return false;
		hunter.x = x;
		hunter.y = y;
		hunter.angle = monster && !monster.dead ? AngleFromTo(point, monster) : home.angle;
		if (walls.some(wall => hunter.testOverlap(wall)) || otherCars.some(car => hunter.testOverlap(car)))
			return false;

		const distance = observer ? Distance(observer, point) : 0;
		const separated = (!observer || distance >= RespawnMonsterDistance) &&
			mates.every(mate => Distance(mate, point) >= RespawnMateDistance);
		const offscreen = preferHidden && !RectanglesOverlap(hunter.getBoundingBox(), view, 24);
		const screened = preferHidden && !offscreen && observer && !HasLineOfSight(runtime, observer.x, observer.y, x, y);
		const score = (offscreen ? 4 : screened ? 2 : 0) + (separated ? 1 : 0) +
			distance / (Math.hypot(layout.width, layout.height) + 1);
		if (score > bestScore)
		{
			bestScore = score;
			result = { x, y, angle: hunter.angle };
		}
		return separated && (!preferHidden || offscreen);
	};

	let found = false;
	for (let i = 0; i < RespawnTries && !found; i++)
		found = consider(Rand(left, right), Rand(top, bottom));
	if (!found)
	{
		for (let row = 0; row <= 12; row++)
			for (let column = 0; column <= 20; column++)
				consider(left + (right - left) * column / 20, top + (bottom - top) * row / 12);
	}

	hunter.x = home.x;
	hunter.y = home.y;
	hunter.angle = home.angle;
	return result;
}

// ===== Гибель охотника =====
function KillHunter(runtime, hunter)
{
	if (hunter.downed || hunter.dead) return;   // уже взрывается или ждёт возрождения

	hunter.hp = 0;
	hunter.lives = Math.max(0, (hunter.lives ?? HunterLives) - 1);
	const out = hunter.lives <= 0;              // жизни кончились — выбывает насовсем

	// сразу замираем: нет езды, столкновений, стрельбы и повторного урона
	hunter.downed = true;
	hunter.respawnIn = out ? 0 : RespawnDelay;
	hunter.pushX = 0;
	hunter.pushY = 0;
	SetHunterLogic(hunter, false);

	// взрыв и обломки; когда взрыв доиграл — убираем машину с арены
	PlayDeathFx(runtime, hunter, false, () =>
	{
		if (hunter.dead || !hunter.downed) return;        // уже исчез или успел возродиться
		if (out) hunter.destroy();
		else SetMachineVisible(runtime, hunter, false);   // до возрождения
	});
}

// «логика» охотника: езда и столкновения
function SetHunterLogic(hunter, on)
{
	hunter.isCollisionEnabled = on;   // на случай, если это свойство есть в вашей версии

	if (!on)
	{
		hunter.hunterSpeed = hunter.hunterMotionX = hunter.hunterMotionY = 0;
		hunter.steering = 0;
	}
}

// показывает или прячет машину со всем, что к ней прикреплено (и охотника, и Монстра)
function SetMachineVisible(runtime, machine, visible)
{
	machine.isVisible = visible;

	const gun = machine.gun;
	if (gun && !gun.dead) gun.isVisible = visible;

	for (const part of machine.children())
		if (!part.dead) part.isVisible = visible;

	for (const bar of runtime.objects.ПолоскаЗдоровья?.instances() ?? [])
		if (bar.owner === machine)
		{
			bar.isVisible = visible;
			bar.frame.isVisible = visible;
			if (bar.track) bar.track.isVisible = visible;
		}

	// фара-«стиратель» в темноте: прозрачная ничего не стирает
	for (const light of runtime.objects.Фары?.instances() ?? [])
		if (light.owner === machine) light.opacity = visible ? 1 : 0;

	// детали, прикреплённые к Монстру (колёса и т.п.)
	if (machine === runtime.objects[CFG.MonsterType]?.getFirstInstance())
		for (const typeName of MonsterPartTypes)
			for (const part of runtime.objects[typeName]?.instances() ?? [])
				part.isVisible = visible;
}

function SetHunterOpacity(hunter, opacity)
{
	hunter.opacity = opacity;
	if (hunter.gun && !hunter.gun.dead) hunter.gun.opacity = opacity;
	for (const part of hunter.children())
		if (!part.dead) part.opacity = opacity;
	if (hunter.healthBar && !hunter.healthBar.dead)
	{
		hunter.healthBar.opacity = opacity;
		hunter.healthBar.frame.opacity = opacity;
	}
}

// ===== Возрождение (каждый кадр из Tick) =====
function UpdateRespawns(runtime)
{
	const dt = runtime.dt;
	if (dt <= 0) return;   // пауза (всплывающее окно)

	for (const hunter of Instances(runtime, CFG.HunterType))
	{
		if (hunter.dead || hunter.lives <= 0) continue;
		if (hunter.downed)
		{
			hunter.respawnIn = Math.max(0, hunter.respawnIn - dt);
			if (hunter.respawnIn <= 1e-6 && !RespawnHunter(runtime, hunter)) hunter.respawnIn = 0.25;
		}
		else UpdateHunterProtection(hunter, dt);
	}
}

function UpdateHunterProtection(hunter, dt)
{
	if (!(hunter.respawnProtection > 0)) return;
	const remaining = hunter.respawnProtection - dt;
	hunter.respawnProtection = remaining <= 1e-6 ? 0 : remaining;
	const t = Math.min(1, (RespawnProtection - hunter.respawnProtection) / RespawnFadeTime);
	const opacity = t * t * (3 - 2 * t);
	if (hunter.opacity !== opacity) SetHunterOpacity(hunter, opacity);
}

function RespawnHunter(runtime, hunter)
{
	// testOverlap учитывает включённые коллизии проверяемой машины.
	SetHunterLogic(hunter, true);
	const mates = Instances(runtime, CFG.HunterType).filter(h => h !== hunter && !h.downed && !h.dead);
	const spot = FindSafePoint(runtime, hunter, mates, true);
	if (!spot)
	{
		SetHunterLogic(hunter, false);
		return false;
	}
	hunter.x = spot.x;
	hunter.y = spot.y;
	hunter.angle = spot.angle;
	hunter.prevAngle = hunter.angle;   // чтобы колёса не дёрнулись от скачка угла
	hunter.wheelTurn = 0;

	hunter.hp = EnemyMaxHp;
	hunter.downed = false;
	hunter.pushX = 0;
	hunter.pushY = 0;
	hunter.ramContact = false;
	hunter.ramCooldown = 0;
	hunter.clearPosition = null;
	hunter.slidingWall = null;
	hunter.shieldLeft = 0;
	hunter.respawnIn = 0;
	hunter.respawnProtection = RespawnProtection;
	SetHunterOpacity(hunter, 0);
	SetMachineVisible(runtime, hunter, true);

	VehicleNavigation.delete(hunter);
	hunterState.delete(hunter);   // свежее состояние оружия и полный боезапас
	return true;
}

// ===================================================
// ====== JUICE: ВЗРЫВ И ОБЛОМКИ ПРИ ГИБЕЛИ МАШИНЫ ====
// ===================================================
// Когда HP машины (Монстра или охотника) падает до нуля:
//  1. на её месте проигрывается взрыв из кадров explosion_crush_0 … explosion_crush_3;
//  2. одновременно из этой точки в случайные стороны разлетаются обломки:
//     детали «своей» машины (охотника или Монстра) + шестерёнка (общая для всех).
//     Скорость обломков плавно падает, потом они плавно исчезают;
//  3. машина замирает сразу (нет езды, столкновений, урона, стрельбы),
//     а когда взрыв доиграл — исчезает с арены.
//
// Спрайты нужно создать в Construct 3. Имена объектов — ровно такие, как в FX ниже.
// Размер: положи по одному образцу каждого спрайта на макет и растяни как нужно. В начале раунда
// код запомнит их размер и уберёт образцы, а новые взрывы и обломки будут именно такого размера.

const FX =
{
	// ----- имена объектов в Construct 3 (должны совпадать с проектом) -----
	ExplosionType: "explosion_crush",    // ОДИН спрайт, в нём одна анимация из 4 кадров: explosion_crush_0 … _3
	GearType:      "debris_gear",        // шестерёнка: вылетает из любой машины
	// обломки: [имя спрайта, сколько штук вылетает]
	HunterParts:   [["debris_hunter_bumper", 1], ["debris_door_hunter", 2]],     // обломки охотника: 1 бампер, 2 двери
	MonsterParts:  [["debris_bumper_monster", 1], ["debris_door_monster", 2]],   // обломки Монстра: 1 бампер, 2 двери

	// ----- взрыв -----
	ExplosionFps:    10,   // кадров в секунду (4 кадра при 10 fps — взрыв идёт 0.4 с)
	ExplosionFrames: 4,    // запасное число кадров, если спрайт сам его не сообщил
	ExplosionSize:   0,    // px: принудительный размер взрыва по большей стороне (0 — оставить как на макете)
	HideAt:          1,    // когда машина исчезает: 1 — когда взрыв доиграл (как в задании), 0.5 — на середине

	// ----- обломки -----
	GearCopies:  3,        // сколько шестерёнок (общих для всех машин)
	DebrisScale: 1,        // множитель к размеру обломков (1 — оставить как на макете)
	SpeedMin:    250,      // px/с: начальная скорость обломка, от
	SpeedMax:    600,      //                                  до
	Drag:        3,        // торможение: больше — быстрее обломки останавливаются
	SpinMax:     720,      // град/с: максимальное вращение (направление случайное, тоже затухает)
	LifeMin:     1.5,      // с: сколько обломок лежит на арене, от
	LifeMax:     2.5,      //                                    до
	FadeStart:   0.5,      // с какой доли жизни обломок начинает таять (0.5 — со второй половины)
};

const MonsterPartTypes = ["Колесо"];   // спрайты, прикреплённые к Монстру: прячутся вместе с ним (добавь свои, если есть)

const MissingTypes = new Set();  // чтобы про отсутствующий спрайт предупредить в консоли один раз
let FxSizes = {};                // имя спрайта -> { w, h }: размер, который ты выставил образцу на макете

// вызывается в начале раунда (StartGame)
function ResetDeathFx(runtime)
{
	Effects = [];

	// Образцы эффектов, которые лежат на макете: запоминаем их размер (как ты его выставил в редакторе)
	// и убираем, арену они засорять не должны. Нет образца — спрайт будет размером с загруженную картинку
	FxSizes = {};
	const names = [FX.ExplosionType, FX.GearType, ...FX.HunterParts.map(p => p[0]), ...FX.MonsterParts.map(p => p[0])];
	for (const name of names)
	{
		const samples = runtime.objects[name]?.getAllInstances() ?? [];
		if (samples.length > 0) FxSizes[name] = { w: samples[0].width, h: samples[0].height };
		for (const old of samples) old.destroy();
	}
}

// ставит новому спрайту размер образца с макета (если образец был)
function ApplyFxSize(inst, name)
{
	const size = FxSizes[name];
	if (!size) return;

	inst.width = size.w;
	inst.height = size.h;
}

// тип объекта по имени; если спрайта в проекте нет — один раз предупреждаем в консоли (F12)
function GetFxType(runtime, name)
{
	const type = runtime.objects[name];
	if (!type && !MissingTypes.has(name))
	{
		MissingTypes.add(name);
		console.warn("Эффекты гибели: в проекте нет спрайта «" + name + "» — он не будет показан");
	}
	return type;
}

// Взрыв + обломки на месте машины.
// onHide вызовется, когда машину пора убрать с арены (взрыв доиграл)
function PlayDeathFx(runtime, machine, isMonster, onHide)
{
	const x = machine.x;
	const y = machine.y;
	const layerName = machine.layer.name;

	if (machine === Player) PlayClip("death.mp3", 0.45);
	else
	{
		PlayClip("explosion.mp3", 0.45);
		if (!GetRoundWinner(runtime)) PlayClip("success.mp3", 0.25);
	}
	SpawnDebris(runtime, x, y, layerName, isMonster);   // обломки — первыми, чтобы взрыв рисовался поверх
	SpawnExplosion(runtime, x, y, layerName, onHide);
}

function SpawnExplosion(runtime, x, y, layerName, onHide, size = FX.ExplosionSize)
{
	const type = GetFxType(runtime, FX.ExplosionType);
	let boom = null;
	let frames = FX.ExplosionFrames;

	if (type)
	{
		boom = type.createInstance(layerName, x, y);
		ApplyFxSize(boom, FX.ExplosionType);   // размер как на макете
		boom.isCollisionEnabled = false;
		boom.stopAnimation?.();                 // кадры переключаем сами: длительность не зависит от настроек анимации в редакторе
		boom.animationFrame = 0;
		frames = boom.animationFrameCount || frames;

		if (size > 0)
		{
			const k = size / (Math.max(boom.width, boom.height) || size);
			boom.width *= k;
			boom.height *= k;
		}
	}

	// нет спрайта — игра всё равно работает: машина исчезнет через то же время, просто без картинки
	Effects.push({ kind: "boom", inst: boom, age: 0, life: frames / FX.ExplosionFps, frames, onHide });
}

function SpawnDebris(runtime, x, y, layerName, isMonster)
{
	// что и в каком количестве вылетает: детали своей машины + шестерёнка
	const parts = [...(isMonster ? FX.MonsterParts : FX.HunterParts), [FX.GearType, FX.GearCopies]];

	for (const [name, count] of parts)
	{
		const type = GetFxType(runtime, name);
		if (!type) continue;

		// Копии одной детали разводим по кругу поровну (две двери — в противоположные стороны),
		// иначе они могут вылететь в одну сторону и лечь друг на друга — будет казаться, что она одна.
		// Сам круг повёрнут случайно, так что в целом направление всё равно случайное
		const spin0 = Rand(0, Math.PI * 2);

		for (let i = 0; i < count; i++)
		{
			const piece = type.createInstance(layerName, x, y);
			ApplyFxSize(piece, name);              // размер как на макете
			piece.isCollisionEnabled = false;      // обломки ни с чем не сталкиваются
			piece.angle = Rand(0, Math.PI * 2);
			if (FX.DebrisScale !== 1)
			{
				piece.width *= FX.DebrisScale;
				piece.height *= FX.DebrisScale;
			}

			const dir = spin0 + (i / count) * Math.PI * 2 + Rand(-0.4, 0.4);   // своя сторона + небольшой случайный разброс
			const speed = Rand(FX.SpeedMin, FX.SpeedMax);
			Effects.push({
				kind: "debris", inst: piece, age: 0, life: Rand(FX.LifeMin, FX.LifeMax),
				vx: Math.cos(dir) * speed, vy: Math.sin(dir) * speed,
				spin: Rand(-FX.SpinMax, FX.SpinMax) * Math.PI / 180
			});
		}
	}
}

// каждый кадр (из Tick): кадры взрыва, полёт обломков, удаление отыгравших эффектов
function UpdateEffects(runtime)
{
	const dt = runtime.dt;
	if (dt <= 0) return;   // пауза (всплывающее окно)

	for (let i = Effects.length - 1; i >= 0; i--)
	{
		const fx = Effects[i];
		const inst = fx.inst;
		if (inst?.dead) { Effects.splice(i, 1); continue; }   // уже удалён

		fx.age += dt;

		if (fx.kind === "boom")
		{
			// кадр взрыва по времени; на последнем кадре стоим до конца
			if (inst) inst.animationFrame = Math.min(Math.floor(fx.age * FX.ExplosionFps), fx.frames - 1);

			// машину убираем с арены, когда взрыв дошёл до нужного момента (по умолчанию — до конца)
			if (fx.onHide && fx.age >= fx.life * Math.min(FX.HideAt, 1))
			{
				const hide = fx.onHide;
				fx.onHide = null;
				hide();
			}
		}
		else   // обломок
		{
			const k = Math.exp(-FX.Drag * dt);      // скорость и вращение плавно затухают
			fx.vx *= k;
			fx.vy *= k;
			fx.spin *= k;

			inst.x += fx.vx * dt;
			inst.y += fx.vy * dt;
			inst.angle += fx.spin * dt;

			const t = fx.age / fx.life;             // 0…1: какая часть жизни прошла
			inst.opacity = t < FX.FadeStart ? 1 : Math.max(0, 1 - (t - FX.FadeStart) / (1 - FX.FadeStart));
		}

		if (fx.age >= fx.life)
		{
			inst?.destroy();
			Effects.splice(i, 1);
		}
	}
}

// ===== Гибель Монстра =====
// Монстра не удаляем (код в десятке мест берёт его через getFirstInstance), а «выключаем»:
// без столкновений, езды, цели для охотников и лучей. После взрыва он скрывается.
function KillMonster(runtime)
{
	const monster = runtime.objects[CFG.MonsterType]?.getFirstInstance();
	if (!monster || monster.downed) return;   // уже взрывается — второй раз не надо

	monster.downed = true;
	monster.isCollisionEnabled = false;
	const drive = monster.behaviors.Машина;
	if (drive) drive.isEnabled = false;

	PlayDeathFx(runtime, monster, true, () =>
	{
		if (!monster.dead) SetMachineVisible(runtime, monster, false);   // взрыв доиграл — Монстр исчезает
	});

}

// Монстры, которые ещё в бою (взорванный Монстр — не цель и не ловит лучи)
function LiveMonsters(runtime)
{
	return Instances(runtime, CFG.MonsterType).filter(m => !m.downed && !m.dead);
}

// ===================================================
// ============ ПИКАПЫ: АПТЕЧКИ И БРОНЬ ==============
// ===================================================
// На арене с интервалом появляются пикапы в случайных свободных точках.
// Машина (Монстр или охотник) проезжает через пикап — он исчезает, а машина лечится или получает щит.
//
// Спрайты, которые нужно создать в Construct 3 (имена должны совпадать точно):
//   Аптечка  — восстанавливает половину максимума HP
//   Бронь    — на несколько секунд даёт неуязвимость: урон не проходит
// Размер пикапов задаёт константа PickupSize, на макете размер править не нужно.
// Образцы, если они лежат на макете, код при старте раунда удаляет. Пока без звука и эффекта подбора.

// ===== Настройки =====
const PickupTypes =
[
	// heal — доля от максимума HP (0.5 = половина), shield — сколько секунд урон не проходит
	{ name: "Аптечка", heal: 0.5, shield: 0 },
	{ name: "Бронь",   heal: 0,   shield: 5 },
];
const PickupLayer = "Слой 0";      // слой, на котором появляются пикапы
const PickupSize = 50;             // размер пикапа в пикселях (по большей стороне картинки, пропорции сохраняются)
const PickupFirstDelay = 5;        // секунд до первой проверки свободных точек
const PickupInterval = 10;         // каждые столько секунд появляется новый пикап
const PickupOnlyWhenHurt = true;   // true — машина с полным HP пикап не берёт, false — берёт любая
const PickupMachineDistance = 200; // ... и ближе этого к любой машине

// ===== Состояние =====
let Pickups = [];          // лежащие пикапы: { inst, heal, shield, point }
let PickupTimer = PickupFirstDelay;   // секунд до следующего пикапа

// вызывается в начале раунда (StartGame)
function ResetPickups(runtime)
{
	// пикапы прошлого раунда Construct уже удалил вместе с макетом — просто забываем их
	Pickups = [];
	PickupTimer = PickupFirstDelay;

	for (const def of PickupTypes)
	{
		const type = runtime.objects[def.name];
		if (!type)
		{
			console.warn("Пикапы: в проекте нет спрайта «" + def.name + "», такие пикапы появляться не будут");
			continue;
		}

		// образцы с макета убираем (иначе они лежали бы на арене, и их никто не считал)
		for (const old of type.getAllInstances()) old.destroy();
	}
	for (const point of CurrentArenaLayout.pickups) SpawnPickup(runtime, point);
}

// каждый кадр (Tick): восстановление и подбор
function UpdatePickups(runtime, car)
{
	const dt = runtime.dt;
	if (dt <= 0) return;   // пауза (всплывающее окно)

	// пора выложить новый пикап
	PickupTimer -= dt;
	if (PickupTimer <= 0)
	{
		PickupTimer = PickupInterval;
		const machines = [car, ...Instances(runtime, CFG.HunterType)];
		const available = CurrentArenaLayout.pickups.filter(point =>
			!Pickups.some(pickup => pickup.point === point && !pickup.inst.dead) &&
			!InFire(point) && !machines.some(machine => machine && !machine.dead && !machine.downed &&
				Distance(machine, point) < PickupMachineDistance));
		if (available.length) SpawnPickup(runtime, available[RandInt(0, available.length - 1)]);
	}

	// подбирать могут Монстр и живые охотники (взорванные и ждущие возрождения — нет)
	const machines = [car, ...Instances(runtime, CFG.HunterType).filter(h => !h.downed && !h.dead)];

	// щит охотников: таймер, Монстр его не таранит, огонь не отнимает hp.
	// (у Монстра щит — это общая Invuln, её уже считают UpdateInvuln и DamageMonster)
	for (const m of machines)
	{
		if (m === car || !(m.shieldLeft > 0)) continue;

		m.shieldLeft -= dt;
		m.ramCooldown = Math.max(m.ramCooldown ?? 0, 0.1);
		if (m.hp < m.shieldHp) m.hp = m.shieldHp;   // урон за кадр откатываем
		else m.shieldHp = m.hp;                     // а лечение принимаем
	}

	for (let i = Pickups.length - 1; i >= 0; i--)
	{
		const pickup = Pickups[i];
		if (pickup.inst.dead) { Pickups.splice(i, 1); continue; }

		const taker = machines.find(m => CanTakePickup(car, m, pickup) && m.testOverlap(pickup.inst));
		if (!taker) continue;

		if (pickup.heal > 0)   HealMachine(car, taker, pickup.heal);
		if (pickup.shield > 0) ShieldMachine(car, taker, pickup.shield);
		pickup.inst.destroy();   // использован — исчезает
		Pickups.splice(i, 1);
	}
}

// может ли машина взять пикап прямо сейчас
function CanTakePickup(car, machine, pickup)
{
	const isMonster = (machine === car);
	const hp  = isMonster ? HP : machine.hp;
	const max = isMonster ? HPMax : EnemyMaxHp;

	if (hp <= 0) return false;                   // уже уничтожена
	if (!PickupOnlyWhenHurt) return true;

	// мимо, если пользы нет: HP полный (для аптечки) или щит уже горит (для брони)
	const needsHeal   = pickup.heal > 0   && hp < max;
	const needsShield = pickup.shield > 0 && ShieldLeft(car, machine) <= 0;
	return needsHeal || needsShield;
}

// у Монстра HP — общая переменная игры, у охотника — его hp
function HealMachine(car, machine, fraction)
{
	if (machine === car) HP = Math.min(HPMax, HP + HPMax * fraction);
	else machine.hp = Math.min(EnemyMaxHp, machine.hp + EnemyMaxHp * fraction);
}

// сколько секунд щита осталось у машины
function ShieldLeft(car, machine)
{
	return (machine === car) ? Invuln : (machine.shieldLeft ?? 0);
}

// включает щит на seconds секунд
function ShieldMachine(car, machine, seconds)
{
	if (machine === car)
	{
		// Монстр: общая неуязвимость игры. DamageMonster не пропускает урон (лазер и огонь),
		// а UpdateInvuln делает машину полупрозрачной
		Invuln = Math.max(Invuln, seconds);
		return;
	}

	machine.shieldLeft = Math.max(machine.shieldLeft ?? 0, seconds);
	machine.shieldHp = machine.hp;                                    // ниже этого hp не опустится
	machine.ramCooldown = Math.max(machine.ramCooldown ?? 0, 0.1);    // таран не пройдёт уже в следующем кадре
}

// Создаёт аптечку или броню на точке карты.
function SpawnPickup(runtime, point)
{
	const defs = PickupTypes.filter(def => runtime.objects[def.name]);
	if (defs.length === 0) return;
	const def = defs[RandInt(0, defs.length - 1)];
	const inst = runtime.objects[def.name].createInstance(PickupLayer, point.x, point.y);
	const k = PickupSize / (Math.max(inst.width, inst.height) || PickupSize);
	inst.width *= k;
	inst.height *= k;
	if (Instances(runtime, CFG.WallType).some(wall => inst.testOverlap(wall)))
	{
		inst.destroy();
		return;
	}
	Pickups.push({ inst, heal: def.heal, shield: def.shield, point });
}

// ===== Помощники =====

// расстояние между двумя объектами
function Distance(a, b)
{
	return Math.hypot(b.x - a.x, b.y - a.y);
}

// угол от объекта a к объекту b
function AngleFromTo(a, b)
{
	return Math.atan2(b.y - a.y, b.x - a.x);
}

// плавно повернуть объект к углу target, не больше чем на degrees градусов за кадр
function TurnTo(obj, target, degrees)
{
	const step = degrees * Math.PI / 180;
	const diff = Math.atan2(Math.sin(target - obj.angle), Math.cos(target - obj.angle));

	if (Math.abs(diff) <= step) obj.angle = target;
	else obj.angle += Math.sign(diff) * step;
}

// на сколько радиан отличаются два угла (всегда 0..π)
function AngleDiff(a, b)
{
	return Math.abs(Math.atan2(Math.sin(b - a), Math.cos(b - a)));
}


// ===================================================
// ===================== БОТ-ОХОТНИК  ================
// ===================================================
// Охотники — это enemy, Монстр — это car.
// Двигаются охотники в MoveEnemies, этот блок отвечает только за стрельбу:
// охотник видит Монстра, целится в него и стреляет лучом (railgun) очередями:
// в очереди 2–4 выстрела с неровными интервалами (в среднем 0.5 с), потом пауза,
// у каждой очереди своя точность, а боезапас ограничен (10 выстрелов за раунд).
// Луч летит с конечной скоростью, не наводится сам и не проходит сквозь стены.
//
// Спрайт «railgun» прикреплён к каждому охотнику: едет вместе с ним, поворачивается
// на Монстра, а луч вылетает из среза ствола. Нет цели — ствол смотрит вперёд.

// ===== Настройки =====
const CFG =
{
	// имена объектов в редакторе Construct 3
	HunterType:  "enemy",       // кто стреляет
	MonsterType: "car",         // в кого стреляют
	WallType:    "wall",        // стены: не пропускают ни взгляд, ни луч
	LaserType:   "LaserBolt",   // спрайт луча (тонкая светящаяся полоска)
	GunType:     "railgun",     // спрайт пушки (прикрепляется к охотнику)

	// пушка (где она стоит относительно машины — берётся с макета, см. CreateGuns)
	GunOffsetX:   0,            // px: доп. сдвиг пушки вперёд по ходу машины (минус — назад), для подгонки
	GunOffsetY:   0,            // px:                         вбок
	GunMuzzle:    40,           // px от центра пушки до среза ствола (отсюда вылетает луч)
	GunTurnSpeed: 280,          // град/с: как быстро ствол поворачивается на цель
	AimTolerance: 8,            // град: стреляет, только когда ствол довернулся на цель с такой точностью

	// зрение
	VisionRange: 640,           // px, дальше Монстра не видно
	DarkVisionRange: 320,       // в темноте ИИ замечает цель только вблизи

	// боезапас
	AmmoCapacity: 10,
	AmmoRefillInterval: 3,     // секунды тишины до следующего патрона

	// очереди и скорострельность (всё случайное в диапазоне, поэтому ритм не угадать)
	BurstMin:     2,            // выстрелов в очереди: от
	BurstMax:     3,            //                      до
	ShotGapMin:   0.55,          // с между выстрелами внутри очереди: от
	ShotGapMax:   0.85,
	PauseMin:     2.6,          // с паузы между очередями: от
	PauseMax:     4.2,          //                          до

	// точность (у каждой очереди своя, внутри очереди каждый выстрел ещё и отклоняется случайно)
	SpreadMin:    6,            // разброс очереди, град: от
	SpreadMax:    18,           //                        до (выстрел уходит на угол от -разброс до +разброс)
	LeadAim:      true,         // целиться с упреждением по скорости Монстра
	LeadMin:      0.25,          // насколько точно учитывает скорость Монстра (1 = идеально): от
	LeadMax:      0.65,          //                                                           до

	// луч
	LaserSpeed:   900,         // px/с (конечная скорость = не моментальное попадание)
	LaserRange:   750,          // px, дальше луч гаснет
	LaserDamage:  0.25,
};

// ===== Состояние (хранится в коде, переменные в редакторе не нужны) =====
const hunterState  = new WeakMap();  // enemy -> { ammo, refillIn, cooldown, burstLeft, burstSpread, aim }
const monsterState = new WeakMap();  // car   -> { px, py, vx, vy }
let lasers = [];                     // летящие лучи

function HunterData(h)
{
	let s = hunterState.get(h);
	if (!s)
	{
		// случайная задержка первой очереди, чтобы охотники не стреляли залпом
		// aim — угол, куда сейчас смотрит ствол (null — цели нет, ствол смотрит вперёд)
		s = {
			ammo: CFG.AmmoCapacity,
			refillIn: CFG.AmmoRefillInterval,
			cooldown: h === Player ? 0 : Rand(0.9, 2.2),
			burstLeft: 0,
			burstSpread: CFG.SpreadMax,
			aim: null,
		};
		hunterState.set(h, s);
	}
	return s;
}

function MonsterData(m)
{
	let s = monsterState.get(m);
	if (!s)
	{
		s = { px: m.x, py: m.y, vx: 0, vy: 0 };
		monsterState.set(m, s);
	}
	return s;
}

// ===== Пушка, прикреплённая к охотнику =====
// Работает как поведение Pin, только в коде: на макете можно положить один спрайт «railgun»
// (он задаёт размер и точку крепления), а у каждого охотника появится своя пушка.

// где пушка стоит относительно охотника, в системе координат машины: x — вперёд, y — вбок.
// Заполняется до появления дополнительных охотников.
let GunLocal = { x: 0, y: 0 };

// по образцу пушки на макете считает, где она стоит относительно ближайшего охотника.
// Нет образца или он лежит далеко от машин — (0, 0)
function LearnGunPlacement(runtime)
{
	const sample = runtime.objects[CFG.GunType]?.getFirstInstance();
	if (!sample) return { x: 0, y: 0 };

	let nearest = null;
	let best = Infinity;
	for (const e of Instances(runtime, CFG.HunterType))
	{
		const d = Distance(sample, e);
		if (d < best) { best = d; nearest = e; }
	}
	if (!nearest) return { x: 0, y: 0 };

	// смещение пушки от машины переводим в систему координат машины (поворачиваем на -angle)
	const dx = sample.x - nearest.x;
	const dy = sample.y - nearest.y;
	const c = Math.cos(nearest.angle);
	const s = Math.sin(nearest.angle);
	const x = dx * c + dy * s;
	const y = -dx * s + dy * c;
	if (Math.abs(x) > nearest.width / 2 || Math.abs(y) > nearest.height / 2) return { x: 0, y: 0 };
	return { x, y };
}

// точка, где стоит пушка охотника: так же, как на макете, и с учётом поворота машины
function MountPoint(hunter)
{
	const lx = GunLocal.x + CFG.GunOffsetX;
	const ly = GunLocal.y + CFG.GunOffsetY;
	const c = Math.cos(hunter.angle);
	const s = Math.sin(hunter.angle);
	return {
		x: hunter.x + lx * c - ly * s,
		y: hunter.y + lx * s + ly * c
	};
}

// создаёт по пушке на каждого охотника (вызывается в начале раунда)
function CreateGuns(runtime)
{
	const Gun = runtime.objects[CFG.GunType];
	if (!Gun) return;

	// запоминаем размер образца с макета и убираем лишние пушки, которые лежат на макете
	const sample = Gun.getFirstInstance();
	const w = sample?.width;
	const h = sample?.height;
	for (const old of Gun.getAllInstances()) old.destroy();

	for (const enemy of runtime.objects.enemy.instances())
	{
		const m = MountPoint(enemy);
		const gun = Gun.createInstance(enemy.layer.name, m.x, m.y);
		if (w !== undefined) { gun.width = w; gun.height = h; }

		gun.angle = enemy.angle;
		gun.owner = enemy;       // чья пушка
		enemy.gun = gun;         // и в обратную сторону: какая пушка у охотника

		gun.moveAdjacentToInstance(enemy, true);   // рисуем пушку прямо над машиной
	}
}

// каждый кадр: пушка едет за охотником и поворачивается на цель
function UpdateGuns(runtime)
{
	const Gun = runtime.objects[CFG.GunType];
	if (!Gun) return;

	for (const gun of Gun.instances())
	{
		const owner = gun.owner;
		if (!owner) continue;

		// охотник уничтожен — пушка тоже
		if (owner.dead)
		{
			gun.destroy();
			continue;
		}

		const m = MountPoint(owner);
		gun.x = m.x;
		gun.y = m.y;

		// есть цель — смотрим на неё, нет цели (или игрок сам рулит этим enemy) — вперёд по ходу машины
		const aim = hunterState.get(owner)?.aim;
		TurnTo(gun, aim ?? owner.angle, CFG.GunTurnSpeed * runtime.dt);
	}
}

// ===== API охотника =====

// вызывается в начале раунда (StartGame): у каждого охотника снова 10 выстрелов
function ResetHunters(runtime)
{
	// лучи прошлого раунда Construct уже удалил вместе с макетом —
	// destroy() у них вызывать нельзя (ошибка «reading 'DestroyInstance'»), просто забываем их
	lasers = [];

	for (const h of Instances(runtime, CFG.HunterType))  hunterState.delete(h);
	for (const m of Instances(runtime, CFG.MonsterType)) monsterState.delete(m);
}

// вызывается каждый кадр (Tick)
function TickHunters(runtime)
{
	const dt = runtime.dt;
	if (dt <= 0) return;   // пауза (всплывающее окно)

	LaserHitCooldown = Math.max(0, LaserHitCooldown - dt);
	const monsters = LiveMonsters(runtime);
	TrackMonsters(monsters, dt);

	for (const hunter of Instances(runtime, CFG.HunterType))
	{
		if (hunter.downed || hunter.dead || hunter.respawnProtection > 0) continue;
		const state = HunterData(hunter);
		UpdateWeaponTimers(state, dt);
		if (hunter === Player) UpdatePlayerWeapon(runtime, hunter, state);
		else UpdateHunter(runtime, hunter, monsters, state);
	}

	UpdateLasers(runtime, dt);
}

function UpdateWeaponTimers(state, dt)
{
	state.cooldown = Math.max(0, state.cooldown - dt);
	if (state.ammo >= CFG.AmmoCapacity) return;

	state.refillIn -= dt;
	while (state.refillIn <= 0 && state.ammo < CFG.AmmoCapacity)
	{
		state.ammo++;
		state.refillIn += CFG.AmmoRefillInterval;
	}
}

// точка, куда надо целиться: там, где Монстр будет к моменту прилёта луча
// lead — насколько точно учитываем скорость Монстра (1 = идеально)
function LeadPoint(target, dist, lead)
{
	let ax = target.x, ay = target.y;
	if (CFG.LeadAim)
	{
		const ms = MonsterData(target);
		const flight = dist / CFG.LaserSpeed;
		ax += ms.vx * flight * lead;
		ay += ms.vy * flight * lead;
	}
	return { x: ax, y: ay };
}

// ===== Охотник: увидел → навёл ствол → выстрелил =====
function UpdatePlayerWeapon(runtime, hunter, state)
{
	const mouse = runtime.mouse;
	if (!mouse) return;
	const [x, y] = mouse.getMousePosition(hunter.layer.name);
	const mount = MountPoint(hunter);
	state.aim = Math.atan2(y - mount.y, x - mount.x);
	if (!FireHeld || !mouse.isMouseButtonDown(0) || state.cooldown > 0 || state.ammo === 0) return;
	Fire(runtime, hunter, state, state.aim);
	state.cooldown = CFG.ShotGapMin;
}

function UpdateHunter(runtime, hunter, monsters, st)
{

	// ближайший Монстр, которого охотник реально видит (дальность + нет стены на линии)
	let target = null;
	let dist = Infinity;
	const vision = CurrentEvent === EVENT_DARK ? CFG.DarkVisionRange : CFG.VisionRange;
	for (const m of monsters)
	{
		const d = Math.hypot(m.x - hunter.x, m.y - hunter.y);
		if (d < dist && d <= vision &&
		    HasLineOfSight(runtime, hunter.x, hunter.y, m.x, m.y))
		{
			target = m;
			dist = d;
		}
	}

	if (!target)
	{
		st.aim = null;   // не видит — ствол возвращается вперёд, выстрел не тратится
		return;
	}

	// ствол всё время следит за Монстром (даже между выстрелами)
	const mount = MountPoint(hunter);
	const track = LeadPoint(target, dist, (CFG.LeadMin + CFG.LeadMax) / 2);
	st.aim = Math.atan2(track.y - mount.y, track.x - mount.x);

	if (st.cooldown > 0 || st.ammo === 0) return;   // ещё рано или выстрелы кончились

	// ствол ещё не довернулся на цель — ждём (выстрел не тратится)
	const gun = hunter.gun;
	if (gun && !gun.dead && AngleDiff(gun.angle, st.aim) > CFG.AimTolerance * Math.PI / 180) return;

	// начало новой очереди: сколько в ней выстрелов и насколько точно она будет стрелять
	if (st.burstLeft <= 0)
	{
		st.burstLeft = RandInt(CFG.BurstMin, CFG.BurstMax);
		st.burstSpread = Rand(CFG.SpreadMin, CFG.SpreadMax);   // одни очереди точные, другие «в молоко»
	}

	// прицел выстрела: скорость Монстра каждый раз учитывается неидеально
	const aimPoint = LeadPoint(target, dist, Rand(CFG.LeadMin, CFG.LeadMax));

	// случайное отклонение выстрела в пределах разброса этой очереди
	const error = (Math.random() * 2 - 1) * st.burstSpread * Math.PI / 180;

	Fire(runtime, hunter, st, Math.atan2(aimPoint.y - mount.y, aimPoint.x - mount.x) + error);

	// ритм: внутри очереди — короткие неровные интервалы, после очереди — длинная пауза
	st.burstLeft--;
	st.cooldown = (st.burstLeft > 0)
		? Rand(CFG.ShotGapMin, CFG.ShotGapMax)
		: Rand(CFG.PauseMin, CFG.PauseMax);
}

// ===== Выстрел =====
// Направление берём из прицела, а не из hunter.angle: угол enemy задаёт, куда он едет (MoveEnemies).
// Луч вылетает из среза ствола пушки.
function Fire(runtime, hunter, st, angle)
{
	const type = runtime.objects[CFG.LaserType];
	if (!type) return;

	// ствол смотрит туда же, куда полетит луч
	const gun = hunter.gun;
	if (gun && !gun.dead) gun.angle = angle;

	// срез ствола
	const mount = MountPoint(hunter);
	const mx = mount.x + Math.cos(angle) * CFG.GunMuzzle;
	const my = mount.y + Math.sin(angle) * CFG.GunMuzzle;

	PlayClip("gun_shot" + NextShotSound + ".mp3", 0.18);
	NextShotSound = NextShotSound % 3 + 1;
	st.ammo--;
	st.refillIn = CFG.AmmoRefillInterval;

	// ствол упёрся в стену — луч гаснет сразу
	if (!HasLineOfSight(runtime, mount.x, mount.y, mx, my)) return;

	const inst = type.createInstance(hunter.layer.name, mx, my);
	inst.angle = angle;

	lasers.push({ inst, x: mx, y: my, dx: Math.cos(angle), dy: Math.sin(angle), travelled: 0 });
}

// ===== Полёт лучей: проверяем отрезок, пройденный за кадр =====
// Проверка отрезком (а не точкой) не даёт быстрому лучу «проскочить» тонкую стену.
function UpdateLasers(runtime, dt)
{
	const walls = Instances(runtime, CFG.WallType);
	const monsters = LiveMonsters(runtime);
	const step = CFG.LaserSpeed * dt;

	for (let i = lasers.length - 1; i >= 0; i--)
	{
		const l = lasers[i];
		if (l.inst.dead) { lasers.splice(i, 1); continue; }

		const x1 = l.x, y1 = l.y;
		const distance = Math.min(step, CFG.LaserRange - l.travelled);
		const x2 = x1 + l.dx * distance;
		const y2 = y1 + l.dy * distance;

		// ближайшая стена на пути
		let tWall = Infinity;
		for (const w of walls)
		{
			const t = SegmentHit(w, x1, y1, x2, y2);
			if (t !== null && t < tWall) tWall = t;
		}

		// ближайший Монстр на пути
		let tMonster = Infinity;
		for (const m of monsters)
		{
			const t = SegmentHit(m, x1, y1, x2, y2);
			if (t !== null && t < tMonster) tMonster = t;
		}

		if (tMonster < tWall)   // Монстр оказался раньше стены — попадание
		{
			if (!RoundResult && LaserHitCooldown === 0 && Invuln <= 0)
			{
				DamageMonster(runtime, CFG.LaserDamage);
				LaserHitCooldown = LaserHitInterval;
			}
			l.inst.destroy();
			lasers.splice(i, 1);
		}
		else if (tWall !== Infinity)                      // стена раньше Монстра — луч гаснет
		{
			l.inst.destroy();
			lasers.splice(i, 1);
		}
		else
		{
			l.x = x2; l.y = y2;
			l.inst.x = x2; l.inst.y = y2;
			l.travelled += distance;
			if (l.travelled >= CFG.LaserRange)
			{
				l.inst.destroy();
				lasers.splice(i, 1);
			}
		}
	}
}

// попадание лазера снимает HP Монстра (общий HP игры)
function DamageMonster(runtime, damage)
{
	if (Invuln > 0 || HP <= 0) return;   // пока машина неуязвима (или уже взорвана), урон не проходит

	HP = Math.max(0, HP - damage);
	if (HP <= 0) KillMonster(runtime);   // взрыв, обломки, потом окно проигрыша
}

// скорость Монстра по смещению за кадр (нужна для упреждения)
function TrackMonsters(monsters, dt)
{
	for (const m of monsters)
	{
		const s = MonsterData(m);
		s.vx += ((m.x - s.px) / dt - s.vx) * 0.3;
		s.vy += ((m.y - s.py) / dt - s.vy) * 0.3;
		s.px = m.x;
		s.py = m.y;
	}
}

// ===== Геометрия =====

// есть ли прямая видимость (ни одна стена не пересекает отрезок)
function HasLineOfSight(runtime, x1, y1, x2, y2)
{
	for (const w of Instances(runtime, CFG.WallType))
		if (SegmentHit(w, x1, y1, x2, y2) !== null) return false;
	return true;
}

// где отрезок (x1,y1)-(x2,y2) впервые входит в объект: число 0..1 вдоль отрезка или null
function SegmentHit(inst, x1, y1, x2, y2)
{
	// быстрый отсев по рамке
	const r = inst.getBoundingBox();
	if (Math.max(x1, x2) < r.left || Math.min(x1, x2) > r.right ||
	    Math.max(y1, y2) < r.top  || Math.min(y1, y2) > r.bottom) return null;

	if (inst.containsPoint(x1, y1)) return 0;   // начало уже внутри

	const q = inst.getBoundingQuad();
	const p = [q.p1, q.p2, q.p3, q.p4];
	let best = null;

	for (let i = 0; i < 4; i++)
	{
		const a = p[i], b = p[(i + 1) % 4];
		const t = SegmentSegment(x1, y1, x2, y2, a.x, a.y, b.x, b.y);
		if (t !== null && (best === null || t < best)) best = t;
	}
	return best;
}

// пересечение двух отрезков; возвращает t вдоль первого или null
function SegmentSegment(x1, y1, x2, y2, x3, y3, x4, y4)
{
	const rx = x2 - x1, ry = y2 - y1;
	const sx = x4 - x3, sy = y4 - y3;
	const den = rx * sy - ry * sx;
	if (Math.abs(den) < 1e-9) return null;      // параллельны

	const t = ((x3 - x1) * sy - (y3 - y1) * sx) / den;
	const u = ((x3 - x1) * ry - (y3 - y1) * rx) / den;
	return (t >= 0 && t <= 1 && u >= 0 && u <= 1) ? t : null;
}

// ===== Помощники охотника =====

// случайное число от min до max
function Rand(min, max)
{
	return min + Math.random() * (max - min);
}

// случайное целое от min до max включительно
function RandInt(min, max)
{
	return Math.floor(Rand(min, max + 1));
}

function Instances(runtime, typeName)
{
	return runtime.objects[typeName]?.getAllInstances() ?? [];
}
