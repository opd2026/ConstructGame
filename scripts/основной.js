// ===== Переменные игры =====
const HPMax = 3;     // жизни монстра
let HP = HPMax;      // сколько жизней осталось
let Victory = false; // true — победа, игра окончена
let Invuln = 0;     // секунд неуязвимости после удара
const ZoomStart = 1.6;    // приближение на старте и при стоянии (больше = ближе)
const ZoomMin = 1.0;      // отдаление на максимальной скорости (меньше = дальше)
let CamZoom = ZoomStart;  // текущий масштаб камеры
const SpeedMax = 600;     // скорость, при которой отдаление максимальное
const ZoomSmooth = 4;     // плавность: больше = резче реакция
let Player = null;
let Minutes = 5;		//Общее количество минут, лимит на игру
let GameTimeLeft = Minutes * 60;	// сколько секунд осталось до конца игры

const BoostMax = 5;       // запас ускорения, секунд
const BoostFactor = 2;    // во сколько раз быстрее на Shift
let BoostLeft = BoostMax; // сколько осталось
let BoostLocked = false;  // true — запас кончился, ждём полного восстановления
let BarWidth = 0;         // полная ширина шкалы

let IsHunter = true;      // выбор в меню: true — охотник, false — миник

const WheelMaxTurn = 30;  // на сколько градусов поворачиваются колёса
let WheelTurn = 0;        // текущий поворот колёс

// ===== Таран =====
const EnemyMaxHp = 100;   // здоровье охотника
const RamMinSpeed = 150;  // таран срабатывает, если монстр быстрее этого (X)
const RamDamage = 0.15;   // урон = скорость * RamDamage (350 → ~52, на Shift 700 → ~105)
const RamPush = 1.5;      // сила отталкивания: скорость отлёта = скорость монстра * RamPush
const RamCooldown = 0.5;  // секунд, пока одного и того же охотника нельзя таранить снова

// ===== Полоски здоровья над машинами =====
const HpBarWidth = 80;    // ширина полоски
const HpBarHeight = 8;    // высота полоски
const HpBarOffset = 60;   // на сколько выше центра машины

// ===== Имена макетов =====
const MENU_LAYOUT = "Меню";
const GAME_LAYOUT = "Макет 1";

// ===== Запуск =====
runOnStartup(async runtime =>
{
	// --- Макеты ---
	// У кнопок Construct шрифт задаётся через CSS.
	runtime.addEventListener("instancecreate", ({ instance }) =>
	{
		if (instance.objectType.name.startsWith("Кнопка"))
			instance.setCssStyle("font-family", '"Orbitron-VariableFont_wght", Arial, sans-serif');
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
function StartMenu(runtime)
{
	StartAudioScene(runtime, "main_menu_theme.opus");
	runtime.timeScale = 1;   // снимаем паузу, если вышли в меню из окна

	const hunterBtn = runtime.objects.КнопкаОхотника.getFirstInstance();
	const minicBtn  = runtime.objects.КнопкаМиника.getFirstInstance();
	const settingsBtn = runtime.objects.КнопкаНастроек.getFirstInstance();
	const volumeBtn = runtime.objects.КнопкаГромкости.getFirstInstance();
	const slider = runtime.objects.ШкалаГромкости.getFirstInstance();
	slider.minimum = 0;
	slider.maximum = 100;
	slider.step = 1;
	slider.value = SoundVolume;
	volumeBtn.isEnabled = false;
	// Подпись над шкалой должна читаться и в отключённом состоянии кнопки.
	volumeBtn.setCssStyle("opacity", "1");
	volumeBtn.setCssStyle("background", "#181818");
	volumeBtn.setCssStyle("color", "#fff");
	volumeBtn.setCssStyle("-webkit-text-fill-color", "#fff");
	volumeBtn.setCssStyle("font-weight", "bold");


	function ShowSettings(open)
	{
		hunterBtn.isVisible = !open;
		minicBtn.isVisible = !open;
		settingsBtn.text = open ? "Назад" : "Настройки";
		slider.isVisible = open;
		volumeBtn.isVisible = open;
		volumeBtn.text = "Громкость: " + SoundVolume + "%";
	}

	settingsBtn.addEventListener("click", () => { EnableSound(); ShowSettings(!volumeBtn.isVisible); });
	function SetVolume(value)
	{
		EnableSound();
		SoundVolume = Number(value);
		if (MasterGain) MasterGain.gain.value = SoundVolume / 100;
		volumeBtn.text = "Громкость: " + SoundVolume + "%";
	}
	// input срабатывает прямо во время перетаскивания, change — при отпускании.
	function OnSliderInput(e)
	{
		if (e.target.closest?.("#volume-slider")) SetVolume(e.target.value);
	}
	document.addEventListener("input", OnSliderInput);
	slider.addEventListener("destroy", () => document.removeEventListener("input", OnSliderInput));
	slider.addEventListener("change", () => SetVolume(slider.value));
	ShowSettings(false);

	hunterBtn?.addEventListener("click", () => SelectRole(runtime, true));
	minicBtn?.addEventListener("click",  () => SelectRole(runtime, false));

	SetupHunterCountMenu(runtime);   // выбор числа охотников (4–8)
}

function SelectRole(runtime, hunter)
{
	IsHunter = hunter;
	if (SoundVolume > 0) EnableSound();
	runtime.goToLayout(GAME_LAYOUT);
}

// ===== Начало игры =====
function StartGame(runtime)
{
	StartAudioScene(runtime, IsHunter ? "monsters_theme.mp3" : "hunters_theme.mp3");
	PlayClip("background_noise.mp3", 0.03, true);   // непрерывный фон арены
	runtime.timeScale = 1;   // новый раунд всегда без паузы
	HP = HPMax;
	Victory = false;
	GameTimeLeft = Minutes * 60;
	Invuln = 0;

	ResetHunters(runtime);   // обнуляет выстрелы, HP монстров и летящие лучи
	ResetDeathFx(runtime);   // сбрасывает взрывы, обломки и отложенное окно итогов
	BoostLeft = BoostMax;
	BoostLocked = false;
	BarWidth = runtime.objects.ШкалаУскорения?.getFirstInstance()?.width ?? 0;

	StartHunterPool(runtime);   // набираем стаю охотников (4–8) и выдаём им жизни

	for (const enemy of runtime.objects.enemy.instances())
	{
		enemy.hp = EnemyMaxHp;
		enemy.ramCooldown = 0;
		enemy.pushX = 0;
		enemy.pushY = 0;
	}

	CreateGuns(runtime);          // прикрепляем рельсотрон к каждому охотнику
	CreateHealthBars(runtime);
	CreateEnemyWheels(runtime);

	ResetEvents();               // таймер ивентов — с начала
	ResetPickups(runtime);         // пикапы — с начала (таймер, образцы с макета)
	CreateDarkness(runtime);     // темнота и фары для ивента «Отключение света»

	// выбираем, кем управляет игрок
	const enemies = runtime.objects.enemy.getAllInstances();

	Player = IsHunter
		? runtime.objects.car.getFirstInstance()
		: enemies[Math.floor(Math.random() * enemies.length)] ?? null;

	TrimHunterPool(runtime);     // убираем лишних охотников с макета (если их больше, чем в настройках)

	// сразу приближаемся к игроку, без «наезда» камеры
	ResetCamera(runtime, Player);

	SetupPopup(runtime);
}

// ===== Всплывающее окно (лежит на HUD) =====
// объекты, из которых состоит окно — впиши сюда свои имена
const PopupObjects = ["ОкноФон", "ОкноТекст", "КнопкаЗакрыть", "КнопкаМеню"];

function SetupPopup(runtime)
{
	const openBtn  = runtime.objects.КнопкаОкна?.getFirstInstance();
	const closeBtn = runtime.objects.КнопкаЗакрыть?.getFirstInstance();
	const mainMenuBtn = runtime.objects.КнопкаМеню?.getFirstInstance();

	openBtn?.addEventListener("click",  () => ShowPopup(runtime, true));
	closeBtn?.addEventListener("click", () => ShowPopup(runtime, false));
	mainMenuBtn?.addEventListener("click", () => {runtime.goToLayout(MENU_LAYOUT)})

	ShowPopup(runtime, false);   // при старте окно скрыто
}

function ShowPopup(runtime, show, victory = false)
{
	const victoryTxt = runtime.objects.ПобедныйТекст?.getFirstInstance();
	const closeBtn = runtime.objects.КнопкаЗакрыть?.getFirstInstance();

	for (const name of PopupObjects)
		for (const inst of runtime.objects[name]?.instances() ?? [])
			inst.isVisible = show;

	if(victory){
		victoryTxt.isVisible = true;
		closeBtn.isVisible = false;
	}else if(HP <= 0 || GameTimeLeft <= 0){
		victoryTxt.text = (HP <= 0) ? "Прикинь я проиграл..." : "Время вышло!";
		closeBtn.isVisible = false;
		victoryTxt.isVisible = true;
	}else{
		victoryTxt.isVisible = false;
	}

	// пауза: 0 — время стоит, 1 — идёт
	runtime.timeScale = show ? 0 : 1;
	if (show && (victory || HP <= 0 || GameTimeLeft <= 0))
	{
		if (!RoundAudioEnded)
		{
			RoundAudioEnded = true;
			StopSceneSounds();
			PlayClip(victory ? "success.mp3" : "failure.mp3", 0.5);
		}
	}
	else if (AudioCtx)
	{
		if (show) AudioCtx.suspend().catch(() => {});
		else EnableSound();
	}
}

// ===== Камера: следим за машиной, на скорости отдаляемся =====
function UpdateCamera(runtime, car)
{
	const move = car.behaviors.Машина ?? car.behaviors.Пуля;
	const speed = Math.abs(move ? move.speed : 0);
	const t = Math.min(speed / SpeedMax, 1);                  // 0..1
	let target = ZoomStart + (ZoomMin - ZoomStart) * t;       // целевой масштаб

	// нельзя отдаляться так, чтобы было видно пустоту за краями макета
	const layout = runtime.layout;
	const fitScale = Math.max(runtime.viewportWidth / layout.width,
	                          runtime.viewportHeight / layout.height);
	target = Math.max(target, fitScale);

	// плавно тянем текущий масштаб к целевому
	CamZoom += (target - CamZoom) * (1 - Math.exp(-ZoomSmooth * runtime.dt));
	CamZoom = Math.max(CamZoom, fitScale);

	layout.scale = CamZoom;

	// держим камеру внутри макета
	const halfW = runtime.viewportWidth  / CamZoom / 2;
	const halfH = runtime.viewportHeight / CamZoom / 2;
	const x = Math.min(Math.max(car.x, halfW), layout.width  - halfW);
	const y = Math.min(Math.max(car.y, halfH), layout.height - halfH);
	layout.scrollTo(x, y);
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
	UpdateEffects(runtime);    // взрывы и обломки живут, даже если игрока уже нет
	UpdateEndPopup(runtime);   // окно итогов — когда доиграл взрыв

	if (!Player || Player.dead) return;

	const car = runtime.objects.car.getFirstInstance();
	if (!car) return;

	Controls(runtime, Player);
	TimerToEndThisGame(runtime);
	MoveEnemies(runtime, car);
	UpdateEnemyWheels(runtime);
	ApplyPush(runtime);
	CheckHits(runtime, car);
	UpdateRespawns(runtime); // возрождение охотников и эффекты взрывов
	TickHunters(runtime);    // ИИ охотников и полёт лучей
	UpdateGuns(runtime);     // пушки едут вместе с охотниками и поворачиваются на цель
	UpdateInvuln(runtime, Player);
	CheckWin(runtime);
	UpdateCamera(runtime, Player);
	UpdateEvents(runtime, car);   // ивенты арены: таймер, темнота, стены, огонь
	UpdatePickups(runtime, car);  // пикапы: появление и подбор
	UpdateBoostBar(runtime);
	UpdateHealthBars(runtime);
	CountEnemys(runtime);
}

// ===== Полоски здоровья =====
// На макете лежит один спрайт «ПолоскаЗдоровья» — образец.
// Делаем из него по полоске на каждую машину, а сам образец убираем.
function CreateHealthBars(runtime)
{
	const Bar = runtime.objects.ПолоскаЗдоровья;
	if (!Bar) return;

	const sample = Bar.getFirstInstance();
	if (!sample) return;

	const cars = [runtime.objects.car.getFirstInstance(), ...runtime.objects.enemy.instances()];
	for (const car of cars)
	{
		if (!car) continue;
		const bar = Bar.createInstance(car.layer.name, car.x, car.y);
		bar.height = HpBarHeight;
		bar.owner = car;
		const monster = car === cars[0];
		const frame = Bar.createInstance(car.layer.name, car.x, car.y - HpBarOffset);
		frame.setAnimation(monster ? "Рамка" : "Основа");
		frame.width = monster ? HpBarWidth : 56;
		frame.height = frame.width * frame.imageHeight / frame.imageWidth;
		bar.setAnimation(monster ? "Заполнение" : "Прочность");
		bar.frame = frame;
		if (monster)
		{
			bar.track = Bar.createInstance(car.layer.name, car.x, frame.y);
			bar.track.setAnimation("Пусто");
			bar.track.moveAdjacentToInstance(frame, true);
		}
		bar.moveAdjacentToInstance(bar.track ?? frame, true);
	}

	sample.destroy();
}

// ===== Общий таймер игры: кончился — проигрыш =====
function TimerToEndThisGame(runtime)
{
	// уже победили или время уже вышло — больше не считаем
	if (Victory || GameTimeLeft <= 0) return;

	GameTimeLeft -= runtime.dt;
	if (GameTimeLeft < 0) GameTimeLeft = 0;

	// показываем в виде 4:05
	const total = Math.ceil(GameTimeLeft);
	const min = Math.floor(total / 60);
	const sec = total % 60;
	const label = runtime.objects.ОбщееВремяИгрыТекст?.getFirstInstance();
	if (label) label.text = "Время: " + min + ":" + String(sec).padStart(2, "0");

	if (GameTimeLeft === 0)
		ShowPopup(runtime, true);   // меню проигрыша
}

function UpdateHealthBars(runtime)
{
	const Bar = runtime.objects.ПолоскаЗдоровья;
	if (!Bar) return;

	for (const bar of Bar.instances())
	{
		const car = bar.owner;
		if (!car) continue;               // образец, ещё не удалён

		// машина уничтожена — полоска тоже
		if (car.dead)
		{
			bar.track?.destroy();
			bar.frame?.destroy();
			bar.destroy();
			continue;
		}

		const monster = car === runtime.objects.car.getFirstInstance();
		const part = monster ? HP / HPMax : car.hp / EnemyMaxHp;
		const frame = bar.frame;
		frame.x = car.x;
		frame.y = car.y - (monster ? HpBarOffset : 38);
		const innerWidth = frame.width * (monster ? 0.88 : 1);
		bar.width = innerWidth * Math.max(0, Math.min(1, part));
		bar.height = frame.height * (monster ? 0.56 : 1);
		bar.x = frame.x - innerWidth / 2 + bar.width / 2;
		bar.y = frame.y;
		if (bar.track)
		{
			bar.track.x = frame.x;
			bar.track.y = frame.y;
			bar.track.width = innerWidth;
			bar.track.height = bar.height;
		}
	}
}

// ===== Таран: охотника отбрасывает =====
function ApplyPush(runtime)
{
	for (const enemy of runtime.objects.enemy.instances())
	{
		if (!enemy.pushX && !enemy.pushY) continue;

		enemy.x += enemy.pushX * runtime.dt;
		enemy.y += enemy.pushY * runtime.dt;

		// отлёт быстро затухает
		const fade = Math.exp(-5 * runtime.dt);
		enemy.pushX *= fade;
		enemy.pushY *= fade;
		if (Math.hypot(enemy.pushX, enemy.pushY) < 5) enemy.pushX = enemy.pushY = 0;
	}
}

function Ram(runtime, car, enemy, speed)
{
	enemy.hp -= speed * RamDamage;
	enemy.ramCooldown = RamCooldown;

	// отталкиваем от монстра
	const angle = AngleFromTo(car, enemy);
	enemy.pushX = Math.cos(angle) * speed * RamPush;
	enemy.pushY = Math.sin(angle) * speed * RamPush;

	if (enemy.hp <= 0) KillHunter(runtime, enemy);   // взрыв, минус жизнь, респавн (или выбывание)
}

// ===== Шкала ускорения на HUD =====
function UpdateBoostBar(runtime)
{
	const bar = runtime.objects.ШкалаУскорения?.getFirstInstance();
	if (!bar) return;

	bar.width = BarWidth * BoostLeft / BoostMax;
	bar.colorRgb = BoostLocked ? [1, 0.3, 0.3] : [1, 1, 1];   // красная — ждём восстановления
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

	// ускорение: на Shift тратится, без Shift восстанавливается
	if (runtime.dt > 0) UpdateEngine(up, down, (car.behaviors.Машина ?? car.behaviors.Пуля).speed);
	const boost = shift && !BoostLocked;
	BoostLeft += boost ? -runtime.dt : runtime.dt;
	BoostLeft = Math.min(Math.max(BoostLeft, 0), BoostMax);
	if (BoostLeft === 0) BoostLocked = true;           // кончилось — ждём до полного
	if (BoostLeft === BoostMax) BoostLocked = false;
	const speedFactor = boost ? BoostFactor : 1;

	// машина — через поведение «Машина»
	const drive = car.behaviors.Машина;
	if (drive)
	{
		car.normalMaxSpeed ??= drive.maxSpeed;          // запоминаем обычную скорость
		drive.maxSpeed = car.normalMaxSpeed * speedFactor;

		if (up)    drive.simulateControl("up");
		if (down)  drive.simulateControl("down");
		if (left)  drive.simulateControl("left");
		if (right) drive.simulateControl("right");
		UpdateWheels(runtime, car, left, right);
		return;
	}

	// враг — через поведение «Пуля»: A/D поворот, W/S газ/назад
	const bullet = car.behaviors.Пуля;
	if (!bullet) return;

	const TurnSpeed = 3;   // градусов за кадр
	const MoveSpeed = 250 * speedFactor;

	if (left)  car.angle -= TurnSpeed * Math.PI / 180;
	if (right) car.angle += TurnSpeed * Math.PI / 180;

	bullet.speed = up ? MoveSpeed : down ? -MoveSpeed / 2 : 0;
	bullet.angleOfMotion = car.angle;
}

//Подсчёт оставшихся машинок
function CountEnemys(runtime)
{
	const label = runtime.objects.КоличествоМашинок?.getFirstInstance();
	if (!label) return;

	const counter = runtime.objects.enemy.getAllInstances().length;
	label.text = "Охотники: " + counter;
}

// ===== Враги: держатся на безопасном расстоянии =====
const SafeDistance = 700;   // дальше этого — подъезжают к монстру (меньше дальности лазера 700)

function MoveEnemies(runtime, car)
{
	for (const enemy of runtime.objects.enemy.instances())
	{
		if (enemy === Player || enemy.downed) continue;   // игроком управляет клавиатура, взорванный стоит

		const bullet = enemy.behaviors.Пуля;
		const dist = Distance(car, enemy);

		if (dist < 300)
		{
			// убегают, если машина ближе 300
			bullet.speed = 200;
			TurnTo(enemy, AngleFromTo(car, enemy), 5);
		}
		else if (dist > SafeDistance)
		{
			// далеко — подбираются к монстру
			bullet.speed = 250;
			TurnTo(enemy, AngleFromTo(enemy, car), 4);
		}
		else
		{
			// на безопасном расстоянии — стоят
			bullet.speed = 0;
		}

		bullet.angleOfMotion = enemy.angle;   // едут туда, куда смотрят
	}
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

		// на сколько охотник повернулся за кадр (TurnTo крутит не больше 5° за кадр)
		const diff = Math.atan2(Math.sin(enemy.angle - enemy.prevAngle), Math.cos(enemy.angle - enemy.prevAngle));
		enemy.prevAngle = enemy.angle;
		const steer = Math.max(-1, Math.min(1, diff / (5 * Math.PI / 180)));   // -1 влево … 1 вправо

		// плавно доворачиваем колёса, как у машины
		enemy.wheelTurn += (steer * WheelMaxTurn - enemy.wheelTurn) * Math.min(1, runtime.dt * 10);

		for (const wheel of enemy.wheels)
			wheel.angle = enemy.angle + enemy.wheelTurn * Math.PI / 180;
	}
}

// ===== Столкновения =====
function CheckHits(runtime, car)
{
	const speed = Math.abs(car.behaviors.Машина?.speed ?? 0);

	for (const enemy of runtime.objects.enemy.instances())
	{
		enemy.ramCooldown = Math.max(0, (enemy.ramCooldown ?? 0) - runtime.dt);

		if (!car.testOverlap(enemy)) continue;

		if (speed > RamMinSpeed && enemy.ramCooldown <= 0)
			Ram(runtime, car, enemy, speed);   // таран!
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

// ===== Победа: врагов не осталось =====
function CheckWin(runtime)
{
	if (Victory) return;

	if (runtime.objects.enemy.getAllInstances().length === 0)
	{
		Victory = true;
		ScheduleEndPopup(true);   // окно победы — когда доиграют последний взрыв и обломки
	}
}

// ===================================================
// ===================== ИВЕНТЫ АРЕНЫ ================
// ===================================================
// Каждые 10 секунд на арене начинается новый случайный ивент, а прошлый заканчивается.
// За 3 секунды до смены на HUD мигает надпись «ИвентТекст» и пищит сигнал.

const EventInterval = 10;    // каждые столько секунд ивент сменяется
const EventWarning = 3;      // за сколько секунд до смены предупреждаем

const EVENT_DARK  = "Отключение света";
const EVENT_WALLS = "Временные стены";
const EVENT_FIRE  = "Опасные зоны";
const EventList = [EVENT_DARK, EVENT_WALLS, EVENT_FIRE];

let EventTimeLeft = EventInterval;   // секунд до смены ивента
let CurrentEvent = "";               // какой ивент идёт сейчас ("" — никакого)
let NextEvent = "";                  // какой ивент будет следующим

const EventMargin = 150;       // стены и огонь не появляются ближе этого к краю арены
const EventSafeDistance = 300; // ... и ближе этого к любой машине

// вызывается в начале раунда (StartGame).
// Стены и огонь прошлого раунда Construct уже удалил вместе с макетом — просто забываем их
function ResetEvents()
{
	EventTimeLeft = EventInterval;
	CurrentEvent = "";                 // первые 30 секунд — спокойно
	NextEvent = PickEvent("");
	TempWalls = [];
	FireZones = [];
}

// случайный ивент, но не тот, что идёт сейчас
function PickEvent(except)
{
	const list = EventList.filter(name => name !== except);
	return list[RandInt(0, list.length - 1)];
}

// ===== Таймер ивентов (каждый кадр) =====
function UpdateEvents(runtime, car)
{
	const before = Math.ceil(EventTimeLeft);   // сколько целых секунд оставалось до этого кадра
	EventTimeLeft -= runtime.dt;

	// время вышло — прошлый ивент заканчивается, новый начинается
	if (EventTimeLeft <= 0)
	{
		StopEvent(runtime, CurrentEvent);
		CurrentEvent = NextEvent;
		NextEvent = PickEvent(CurrentEvent);
		StartEvent(runtime, CurrentEvent);

		EventTimeLeft = EventInterval;
		PlayClip("effect_start.mp3", 0.35);   // длинный сигнал: ивент начался
	}

	// отсчёт до смены ивента виден всегда.
	// Предупреждение: последние 3 секунды надпись мигает, раз в секунду — короткий сигнал
	const seconds = Math.ceil(EventTimeLeft);
	const warning = EventTimeLeft <= EventWarning;

	const label = runtime.objects.ИвентТекст?.getFirstInstance();
	if (label)
	{
		label.text = "Через " + seconds + " с: " + NextEvent;
		label.isVisible = !warning || EventTimeLeft % 0.5 > 0.15;
	}
	if (seconds <= 5 && seconds !== before) PlayClip("timer.mp3", 0.03);

	// то, что ивенты делают каждый кадр
	if (CurrentEvent === EVENT_WALLS) UpdateTempWalls(runtime, car);
	if (CurrentEvent === EVENT_FIRE)  UpdateFire(runtime, car);
	UpdateDarkness(runtime);   // темнота гаснет плавно и после конца ивента, поэтому — всегда
}

function StartEvent(runtime, name)
{
	if (name === EVENT_DARK)  DarkTarget = DarkOpacity;   // свет плавно гаснет
	if (name === EVENT_WALLS) SpawnTempWalls(runtime);
	if (name === EVENT_FIRE)  SpawnFire(runtime);
}

function StopEvent(runtime, name)
{
	if (name === EVENT_DARK)  DarkTarget = 0;             // свет плавно включается
	if (name === EVENT_WALLS) RemoveTempWalls();
	if (name === EVENT_FIRE)  RemoveFire();
}

// случайная точка арены, рядом с которой нет машин
// (чтобы стена или огонь не появились прямо на машине). Не нашлось — null
function RandomFreePoint(runtime)
{
	const layout = runtime.layout;
	const cars = [runtime.objects.car.getFirstInstance(), ...runtime.objects.enemy.instances()];

	for (let attempt = 0; attempt < 20; attempt++)
	{
		const point = {
			x: Rand(EventMargin, layout.width - EventMargin),
			y: Rand(EventMargin, layout.height - EventMargin)
		};
		if (cars.every(car => !car || Distance(car, point) > EventSafeDistance)) return point;
	}
	return null;
}

// Аудиофайлы проекта воспроизводятся через общий регулятор громкости.
let AudioCtx = null;
let MasterGain = null;
let SoundVolume = 100;   // общий уровень в процентах, хранится между раундами

function EnableSound()
{
	if (typeof AudioContext === "undefined") return;
	if (!AudioCtx)
	{
		AudioCtx = new AudioContext();
		MasterGain = AudioCtx.createGain();
		MasterGain.gain.value = SoundVolume / 100;
		MasterGain.connect(AudioCtx.destination);
	}
	if (AudioCtx.state === "suspended") AudioCtx.resume().catch(() => {});
}

// Один общий регулятор для музыки, двигателя и эффектов.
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
	PlayClip(theme, 0.035, true);
}

async function PlayClip(name, level, loop = false, engine = false)
{
	if (!AudioCtx || (!loop && SoundVolume === 0)) return;
	const scene = AudioScene;
	const engineChange = EngineChange;
	try
	{
		if (!ClipBuffers.has(name))
		{
			const buffer = AudioRuntime.assets.getProjectFileUrl(name)
				.then(url => fetch(url)).then(response => response.arrayBuffer())
				.then(data => AudioCtx.decodeAudioData(data));
			ClipBuffers.set(name, buffer);
		}
		const buffer = await ClipBuffers.get(name);
		if (scene !== AudioScene || (engine && engineChange !== EngineChange)) return;
		const source = AudioCtx.createBufferSource();
		source.buffer = buffer;
		source.loop = loop;
		source.engine = engine;
		const gain = AudioCtx.createGain();
		gain.gain.value = level;
		source.connect(gain);
		gain.connect(MasterGain);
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

const DarkOpacity = 1;     // насколько темно (0 — светло, 1 — полная темнота)
const DarkFadeTime = 1.5;    // за сколько секунд свет гаснет и включается
const LightLength = 560;     // длина пятна света от фар (в пикселях игрового мира)
const LightWidth = 420;      // ширина пятна света
const DarkHudTexts = ["КоличествоМашинок", "ОбщееВремяИгрыТекст"];   // надписи, которые в темноте светлеют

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

		light.isVisible = isDark;
		if (!isDark) continue;

		// фара стоит на машине и светит вперёд. HUD не двигается за камерой,
		// поэтому место машины переводим из игрового мира в экранное
		const point = WorldToScreen(runtime, car.x, car.y);
		light.x = point.x;
		light.y = point.y;
		light.angle = car.angle;
		light.width = LightLength * scale;
		light.height = LightWidth * scale;
	}

	// чёрные надписи в темноте не видно — плавно делаем их белыми
	const k = Dark.opacity / DarkOpacity;   // 0 — светло, 1 — темно
	for (const name of DarkHudTexts)
		for (const text of runtime.objects[name]?.instances() ?? [])
		{
			text.dayColor ??= text.fontColor;                           // запоминаем обычный цвет
			text.fontColor = text.dayColor.map(c => c + (1 - c) * k);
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

// ===== Ивент «Временные стены» =====
// На арене появляются оранжевые стены. Это обычные «wall»: они твёрдые,
// закрывают обзор охотникам и останавливают лучи. Монстр ломает их тараном.

const TempWallCount = 6;      // сколько стен появляется
const TempWallLength = 220;   // длина стены
const TempWallThick = 40;     // толщина стены

let TempWalls = [];           // стены, которые сейчас стоят

function SpawnTempWalls(runtime)
{
	for (let i = 0; i < TempWallCount; i++)
	{
		const point = RandomFreePoint(runtime);
		if (!point) continue;

		// стена лежит или стоит — случайно
		const flat = Math.random() < 0.5;
		const width  = flat ? TempWallLength : TempWallThick;
		const height = flat ? TempWallThick : TempWallLength;

		// у «wall» точка привязки — левый верхний угол, поэтому сдвигаем на половину размера
		const wall = runtime.objects.wall.createInstance("Слой 0", point.x - width / 2, point.y - height / 2);
		wall.width = width;
		wall.height = height;
		wall.angle = 0;
		wall.colorRgb = [1, 0.6, 0.2];   // оранжевая — чтобы отличать от обычных стен
		TempWalls.push(wall);
	}
}

// монстр на скорости таранит стену — стена разрушается
function UpdateTempWalls(runtime, car)
{
	const drive = car.behaviors.Машина;
	if (!drive || Math.abs(drive.speed) <= RamMinSpeed) return;   // медленный монстр стену не сломает

	// Стена твёрдая, въехать в неё нельзя. Поэтому на мгновение сдвигаем монстра туда,
	// где он окажется через пару кадров: если там стена — он её таранит
	const ahead = drive.speed * runtime.dt * 3;
	const dx = Math.cos(car.angle) * ahead;
	const dy = Math.sin(car.angle) * ahead;

	car.x += dx;
	car.y += dy;
	for (const wall of TempWalls)
		if (!wall.broken && car.testOverlap(wall))
		{
			wall.broken = true;
			wall.destroy();
		}
	car.x -= dx;
	car.y -= dy;

	TempWalls = TempWalls.filter(wall => !wall.broken);
}

// ивент закончился — стены исчезают
function RemoveTempWalls()
{
	for (const wall of TempWalls) wall.destroy();
	TempWalls = [];
}

// ===== Ивент «Опасные зоны» =====
// Участки пола загораются. Кто стоит в огне — теряет здоровье.

const FireCount = 5;          // сколько участков загорается
const FireRadius = 110;       // радиус горящего участка
const FireDamage = 0.2;       // урон монстру в секунду (в жизнях HP)
const FireEnemyDamage = 15;   // урон охотнику в секунду (у него EnemyMaxHp жизней)

let FireZones = [];           // горящие участки

function SpawnFire(runtime)
{
	for (let i = 0; i < FireCount; i++)
	{
		const point = RandomFreePoint(runtime);
		if (!point) continue;

		const fire = runtime.objects.Огонь?.createInstance("Слой 0", point.x, point.y);
		if (!fire) return;

		fire.width = FireRadius * 2;
		fire.height = FireRadius * 2;
		fire.moveToBottom();   // огонь горит на полу, под машинами
		FireZones.push(fire);
	}
}

function UpdateFire(runtime, car)
{
	// огонь мерцает
	for (const fire of FireZones)
		fire.opacity = 0.75 + 0.25 * Math.sin(runtime.gameTime * 12 + fire.x);

	// монстр в огне — теряет жизни
	if (InFire(car)) DamageMonster(runtime, FireDamage * runtime.dt);

	// охотники в огне — тоже
	for (const enemy of runtime.objects.enemy.instances())
	{
		if (!InFire(enemy)) continue;

		enemy.hp -= FireEnemyDamage * runtime.dt;
		if (enemy.hp <= 0) KillHunter(runtime, enemy);   // взрыв, минус жизнь, респавн (или выбывание)
	}
}

// стоит ли объект в огне
function InFire(obj)
{
	return FireZones.some(fire => Distance(obj, fire) < FireRadius);
}

// ивент закончился — огонь гаснет
function RemoveFire()
{
	for (const fire of FireZones) fire.destroy();
	FireZones = [];
}

// ===================================================
// ======= ПУЛ ОХОТНИКОВ, ЖИЗНИ (Lives), РЕСПАВН =====
// ===================================================
// Вставь этот блок целиком в main.js (например, перед блоком «Помощники»).
//
// Что делает:
//  1. В главном меню выбирается число охотников (4–8).
//  2. В начале раунда код берёт охотника с макета как образец и создаёт недостающих
//     (пушка, колёса, полоска здоровья и фары им достаются от старого кода StartGame).
//  3. У каждого охотника есть enemy.lives = HunterLives (3).
//  4. hp <= 0 → lives уменьшается, играет взрыв, охотник пропадает на 2–3 секунды
//     и возрождается в безопасной точке карты (или на краю арены).
//  5. Когда lives доходит до 0, охотник выбывает насовсем (destroy). Старый CheckWin
//     сам даёт победу, когда охотников не осталось, то есть жизни кончились у ВСЕХ.

// ===== Настройки =====
const HunterCountMin = 4;          // минимум охотников (меньше в меню не поставить)
const HunterCountMax = 8;          // максимум охотников
let HunterCount = HunterCountMin;  // выбор в меню (хранится между раундами)

const HunterLives = 3;             // жизней у каждого охотника

const RespawnMin = 2;              // через сколько секунд после взрыва возрождается: от
const RespawnMax = 3;              //                                                  до
const RespawnProtection = 1.5;     // секунд после возрождения Монстр не может его таранить
const RespawnMargin = 150;         // случайные точки не ближе этого к краю арены
const RespawnEdgeInset = 80;       // запасной вариант: точки на краю арены, отступ от края
const RespawnMonsterDistance = 500;// не возрождаем ближе этого к Монстру
const RespawnMateDistance = 250;   // ... и ближе этого к другим охотникам
const RespawnTries = 40;           // сколько случайных точек пробуем, потом — край арены

// ===== Состояние =====
let PoolKeep = [];      // охотники этого раунда
let PoolSurplus = [];   // лишние охотники с макета (удаляются в TrimHunterPool)
let Effects = [];       // летящие обломки и взрывы (см. блок «JUICE» ниже)

// ===== Меню: сколько охотников в матче =====
// В редакторе (необязательно, всё работает и без этого: стрелки или цифры 4–8 на клавиатуре):
//   ТекстКоличестваОхотников — текст, покажет «Охотников: 6»
//   КнопкаБольшеОхотников    — кнопка «+»
//   КнопкаМеньшеОхотников    — кнопка «−»
let HunterCountKeysReady = false;
const HunterCountKeyState = {};   // клавиша -> была ли нажата в прошлом кадре

function SetupHunterCountMenu(runtime)
{
	const more = runtime.objects.КнопкаБольшеОхотников?.getFirstInstance();
	const less = runtime.objects.КнопкаМеньшеОхотников?.getFirstInstance();
	more?.addEventListener("click", () => ChangeHunterCount(runtime, 1));
	less?.addEventListener("click", () => ChangeHunterCount(runtime, -1));

	// клавиатура в меню: подписываемся на кадры один раз
	if (!HunterCountKeysReady)
	{
		HunterCountKeysReady = true;
		runtime.addEventListener("tick", () => PollHunterCountKeys(runtime));
	}

	ShowHunterCount(runtime);
}

// true только в тот кадр, когда клавишу нажали (а не пока её держат)
function KeyPressedOnce(runtime, code)
{
	const down = runtime.keyboard.isKeyDown(code);
	const wasDown = HunterCountKeyState[code] ?? false;
	HunterCountKeyState[code] = down;
	return down && !wasDown;
}

// стрелки вправо/вверх — больше, влево/вниз — меньше, цифры 4–8 — выбрать сразу
function PollHunterCountKeys(runtime)
{
	if (runtime.layout.name !== MENU_LAYOUT) return;

	const right = KeyPressedOnce(runtime, "ArrowRight");
	const up    = KeyPressedOnce(runtime, "ArrowUp");
	const left  = KeyPressedOnce(runtime, "ArrowLeft");
	const down  = KeyPressedOnce(runtime, "ArrowDown");
	if (right || up)   ChangeHunterCount(runtime, 1);
	if (left  || down) ChangeHunterCount(runtime, -1);

	for (let n = HunterCountMin; n <= HunterCountMax; n++)
	{
		const digit  = KeyPressedOnce(runtime, "Digit" + n);
		const numpad = KeyPressedOnce(runtime, "Numpad" + n);
		if (digit || numpad) SetHunterCount(runtime, n);
	}
}

function ChangeHunterCount(runtime, delta)
{
	SetHunterCount(runtime, HunterCount + delta);
}

function SetHunterCount(runtime, count)
{
	HunterCount = Math.min(Math.max(count, HunterCountMin), HunterCountMax);
	ShowHunterCount(runtime);
}

function ShowHunterCount(runtime)
{
	const label = runtime.objects.ТекстКоличестваОхотников?.getFirstInstance();
	if (label) label.text = "Охотников: " + HunterCount;
}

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
	const monster = runtime.objects.car.getFirstInstance();
	while (keep.length < HunterCount)
	{
		const hunter = Hunter.createInstance(template.layer.name, template.x, template.y);
		hunter.width = template.width;
		hunter.height = template.height;
		hunter.angle = template.angle;

		const spot = FindSafePoint(runtime, hunter, keep);
		hunter.x = spot.x;
		hunter.y = spot.y;
		if (monster) hunter.angle = AngleFromTo(hunter, monster);   // смотрит на Монстра

		keep.push(hunter);
	}

	for (const hunter of keep)
	{
		hunter.lives = HunterLives;
		hunter.downed = false;     // true — взорван и ждёт возрождения
		hunter.respawnIn = 0;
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

// ===== Безопасная точка =====
// Подальше от Монстра и других охотников, не в огне и не в стене.
// Не нашлось — край арены (самая дальняя от Монстра точка без стены).
// Охотник на время проверки двигается по кандидатам, в конце возвращается на место.
function FindSafePoint(runtime, hunter, mates)
{
	const layout = runtime.layout;
	const monster = runtime.objects.car.getFirstInstance();
	const walls = Instances(runtime, CFG.WallType);
	const home = { x: hunter.x, y: hunter.y };

	const touchesWall = (x, y) =>
	{
		hunter.x = x;
		hunter.y = y;
		return walls.some(w => hunter.testOverlap(w));
	};

	let result = null;

	// 1. случайные точки по всей арене
	for (let i = 0; i < RespawnTries && !result; i++)
	{
		const p = {
			x: Rand(RespawnMargin, layout.width - RespawnMargin),
			y: Rand(RespawnMargin, layout.height - RespawnMargin)
		};
		if (monster && Distance(monster, p) < RespawnMonsterDistance) continue;
		if (mates.some(m => Distance(m, p) < RespawnMateDistance)) continue;
		if (FireZones.some(f => Distance(f, p) < FireRadius + 80)) continue;
		if (touchesWall(p.x, p.y)) continue;
		result = p;
	}

	// 2. запасной вариант — край арены
	if (!result)
	{
		const W = layout.width, H = layout.height, inset = RespawnEdgeInset;
		const edge = [];
		for (let i = 0; i <= 8; i++)
		{
			const t = i / 8;
			edge.push({ x: inset + t * (W - 2 * inset), y: inset },
			          { x: inset + t * (W - 2 * inset), y: H - inset },
			          { x: inset,     y: inset + t * (H - 2 * inset) },
			          { x: W - inset, y: inset + t * (H - 2 * inset) });
		}

		let bestDist = -1;
		for (const p of edge)
		{
			if (touchesWall(p.x, p.y)) continue;
			const d = monster ? Distance(monster, p) : 0;
			if (d > bestDist) { result = p; bestDist = d; }
		}
	}

	hunter.x = home.x;
	hunter.y = home.y;
	return result ?? home;
}

// ===== Гибель охотника =====
// Вызывается вместо enemy.destroy() (в Ram и UpdateFire), когда hp <= 0.
function KillHunter(runtime, hunter)
{
	if (hunter.downed || hunter.dead) return;   // уже взрывается или ждёт возрождения

	hunter.lives = (hunter.lives ?? HunterLives) - 1;
	const out = hunter.lives <= 0;              // жизни кончились — выбывает насовсем

	// сразу замираем: нет езды, столкновений, стрельбы и повторного урона
	hunter.downed = true;
	hunter.respawnIn = out ? 1e9 : Rand(RespawnMin, RespawnMax);
	hunter.pushX = 0;
	hunter.pushY = 0;
	hunter.ramCooldown = 1e9;                   // пока он «мёртв», CheckHits не вызовет Ram (кулдаун не успевает кончиться)
	HunterData(hunter).shots = CFG.MaxShots;    // и стрелять он тоже не будет. При возрождении боезапас обновится
	SetHunterLogic(hunter, false);

	// взрыв и обломки; когда взрыв доиграл — убираем машину с арены
	PlayDeathFx(runtime, hunter, false, () =>
	{
		if (hunter.dead || !hunter.downed) return;        // уже исчез или успел возродиться
		if (out) hunter.destroy();                        // насовсем (пушка, колёса, полоска и фары уберутся сами)
		else SetMachineVisible(runtime, hunter, false);   // до возрождения
	});
}

// «логика» охотника: езда и столкновения
function SetHunterLogic(hunter, on)
{
	hunter.isCollisionEnabled = on;   // на случай, если это свойство есть в вашей версии

	const bullet = hunter.behaviors.Пуля;
	if (bullet)
	{
		bullet.isEnabled = on;        // выключенный охотник не едет (в том числе под управлением игрока)
		if (!on) bullet.speed = 0;
	}
}

// показывает или прячет машину со всем, что к ней прикреплено (и охотника, и Монстра)
function SetMachineVisible(runtime, machine, visible)
{
	machine.isVisible = visible;

	const gun = machine.gun;
	if (gun && !gun.dead) gun.isVisible = visible;

	for (const wheel of machine.wheels ?? [])
		if (!wheel.dead) wheel.isVisible = visible;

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

// прячет или возвращает охотника целиком (используется при возрождении)
function SetHunterActive(runtime, hunter, active)
{
	SetHunterLogic(hunter, active);
	SetMachineVisible(runtime, hunter, active);
}

// ===== Возрождение (каждый кадр из Tick) =====
function UpdateRespawns(runtime)
{
	const dt = runtime.dt;
	if (dt <= 0) return;   // пауза (всплывающее окно)

	for (const hunter of Instances(runtime, CFG.HunterType))
	{
		if (!hunter.downed || hunter.dead) continue;

		hunter.respawnIn -= dt;
		if (hunter.respawnIn <= 0) RespawnHunter(runtime, hunter);
	}
}

function RespawnHunter(runtime, hunter)
{
	// сначала включаем, чтобы проверка стен в FindSafePoint работала
	SetHunterActive(runtime, hunter, true);

	const mates = Instances(runtime, CFG.HunterType).filter(h => h !== hunter && !h.downed && !h.dead);
	const spot = FindSafePoint(runtime, hunter, mates);
	hunter.x = spot.x;
	hunter.y = spot.y;

	const monster = runtime.objects.car.getFirstInstance();
	if (monster) hunter.angle = AngleFromTo(hunter, monster);
	hunter.prevAngle = hunter.angle;   // чтобы колёса не дёрнулись от скачка угла
	hunter.wheelTurn = 0;

	hunter.hp = EnemyMaxHp;
	hunter.downed = false;
	hunter.pushX = 0;
	hunter.pushY = 0;
	hunter.ramCooldown = RespawnProtection;

	hunterState.delete(hunter);   // свежее состояние: снова 10 выстрелов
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

// Окно победы/проигрыша ставит игру на паузу (timeScale = 0) и заморозило бы взрыв,
// поэтому показываем его не сразу, а чуть позже
const EndPopupDelay = 1.2;       // с: пауза между гибелью Монстра (или последнего охотника) и окном итогов
let EndPopupTimer = -1;          // секунд до окна итогов (-1 — не запланировано)
let EndPopupVictory = false;     // какое окно покажем: победа или проигрыш

const MissingTypes = new Set();  // чтобы про отсутствующий спрайт предупредить в консоли один раз
let FxSizes = {};                // имя спрайта -> { w, h }: размер, который ты выставил образцу на макете

// вызывается в начале раунда (StartGame)
function ResetDeathFx(runtime)
{
	Effects = [];
	EndPopupTimer = -1;
	EndPopupVictory = false;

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
		PlayClip("success.mp3", 0.25);
	}
	SpawnDebris(runtime, x, y, layerName, isMonster);   // обломки — первыми, чтобы взрыв рисовался поверх
	SpawnExplosion(runtime, x, y, layerName, onHide);
}

function SpawnExplosion(runtime, x, y, layerName, onHide)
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

		if (FX.ExplosionSize > 0)
		{
			const k = FX.ExplosionSize / (Math.max(boom.width, boom.height) || FX.ExplosionSize);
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

	ScheduleEndPopup(false);   // окно проигрыша — после взрыва
}

// запланировать окно итогов (если уже запланировано — ничего не меняем)
function ScheduleEndPopup(victory)
{
	if (EndPopupTimer >= 0) return;
	EndPopupTimer = EndPopupDelay;
	EndPopupVictory = victory;
}

// каждый кадр (из Tick)
function UpdateEndPopup(runtime)
{
	if (EndPopupTimer < 0) return;

	EndPopupTimer -= runtime.dt;
	if (EndPopupTimer > 0) return;

	EndPopupTimer = -1;
	ShowPopup(runtime, true, EndPopupVictory);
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
const PickupFirstDelay = 5;        // секунд от начала раунда до первого пикапа
const PickupInterval = 10;         // каждые столько секунд появляется новый пикап
const PickupMax = 4;               // сколько пикапов одновременно лежит на арене
const PickupLifetime = 25;         // секунд лежит, если никто не взял (0 — лежит, пока не возьмут)
const PickupOnlyWhenHurt = true;   // true — машина с полным HP пикап не берёт, false — берёт любая
const PickupMargin = 150;          // не появляются ближе этого к краю арены
const PickupMachineDistance = 200; // ... и ближе этого к любой машине
const PickupSpacing = 250;         // ... и ближе этого друг к другу
const PickupTries = 30;            // сколько случайных точек пробуем за одно появление

// ===== Состояние =====
let Pickups = [];          // лежащие пикапы: { inst, heal, age }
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
}

// каждый кадр (Tick): появление, срок жизни и подбор
function UpdatePickups(runtime, car)
{
	const dt = runtime.dt;
	if (dt <= 0) return;   // пауза (всплывающее окно)

	// пора выложить новый пикап
	PickupTimer -= dt;
	if (PickupTimer <= 0)
	{
		PickupTimer = PickupInterval;
		if (Pickups.length < PickupMax) SpawnPickup(runtime);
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

		// никто не взял — пикап пропадает, новый появится в другом месте
		pickup.age += dt;
		if (PickupLifetime > 0 && pickup.age >= PickupLifetime)
		{
			pickup.inst.destroy();
			Pickups.splice(i, 1);
			continue;
		}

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

// создаёт один случайный пикап в свободной точке арены (не нашлось точки — не создаёт)
function SpawnPickup(runtime)
{
	const defs = PickupTypes.filter(def => runtime.objects[def.name]);   // только те спрайты, что есть в проекте
	if (defs.length === 0) return;

	const def = defs[RandInt(0, defs.length - 1)];
	const inst = runtime.objects[def.name].createInstance(PickupLayer, 0, 0);

	// большая сторона картинки = PickupSize, пропорции сохраняются
	const k = PickupSize / (Math.max(inst.width, inst.height) || PickupSize);
	inst.width *= k;
	inst.height *= k;

	if (!PlacePickup(runtime, inst))
	{
		inst.destroy();
		return;
	}
	Pickups.push({ inst, heal: def.heal ?? 0, shield: def.shield ?? 0, age: 0 });
}

// ставит пикап в случайную точку: не у края арены, не рядом с машинами и другими пикапами,
// не в огне и не в стене
function PlacePickup(runtime, inst)
{
	const layout = runtime.layout;
	const walls = Instances(runtime, CFG.WallType);
	const machines = [runtime.objects.car.getFirstInstance(), ...Instances(runtime, CFG.HunterType)];

	for (let i = 0; i < PickupTries; i++)
	{
		const p = {
			x: Rand(PickupMargin, layout.width - PickupMargin),
			y: Rand(PickupMargin, layout.height - PickupMargin)
		};
		if (machines.some(m => m && !m.dead && Distance(m, p) < PickupMachineDistance)) continue;
		if (Pickups.some(o => !o.inst.dead && Distance(o.inst, p) < PickupSpacing)) continue;
		if (FireZones.some(f => Distance(f, p) < FireRadius)) continue;

		inst.x = p.x;
		inst.y = p.y;
		if (walls.some(w => inst.testOverlap(w))) continue;   // стена на этом месте

		return true;
	}
	return false;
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
	GunTurnSpeed: 540,          // град/с: как быстро ствол поворачивается на цель
	AimTolerance: 8,            // град: стреляет, только когда ствол довернулся на цель с такой точностью

	// зрение
	VisionRange: 700,           // px, дальше Монстра не видно

	// боезапас
	MaxShots:     10,           // выстрелов за раунд на каждого охотника (кончились — больше не стреляет)

	// очереди и скорострельность (всё случайное в диапазоне, поэтому ритм не угадать)
	BurstMin:     2,            // выстрелов в очереди: от
	BurstMax:     4,            //                      до
	ShotGapMin:   0.3,          // с между выстрелами внутри очереди: от
	ShotGapMax:   0.7,          //                                    до (в среднем 0.5 с)
	PauseMin:     1.5,          // с паузы между очередями: от
	PauseMax:     3.5,          //                          до

	// точность (у каждой очереди своя, внутри очереди каждый выстрел ещё и отклоняется случайно)
	SpreadMin:    4,            // разброс очереди, град: от
	SpreadMax:    14,           //                        до (выстрел уходит на угол от -разброс до +разброс)
	LeadAim:      true,         // целиться с упреждением по скорости Монстра
	LeadMin:      0.5,          // насколько точно учитывает скорость Монстра (1 = идеально): от
	LeadMax:      1.0,          //                                                           до

	// луч
	LaserSpeed:   1400,         // px/с (конечная скорость = не моментальное попадание)
	LaserRange:   900,          // px, дальше луч гаснет
	LaserDamage:  0.25,         // урон в единицах HP Монстра (у него HPMax = 3, значит 12 попаданий)
};

// ===== Состояние (хранится в коде, переменные в редакторе не нужны) =====
const hunterState  = new WeakMap();  // enemy -> { shots, cooldown, burstLeft, burstSpread, aim }
const monsterState = new WeakMap();  // car   -> { px, py, vx, vy }
let lasers = [];                     // летящие лучи

function HunterData(h)
{
	let s = hunterState.get(h);
	if (!s)
	{
		// случайная задержка первой очереди, чтобы охотники не стреляли залпом
		// aim — угол, куда сейчас смотрит ствол (null — цели нет, ствол смотрит вперёд)
		s = { shots: 0, cooldown: Rand(0, CFG.PauseMax), burstLeft: 0, burstSpread: CFG.SpreadMax, aim: null };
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
// (он нужен как образец размера и сам удаляется), а у каждого охотника появится своя пушка.

// где пушка стоит относительно охотника, в системе координат машины: x — вперёд, y — вбок.
// Заполняется в CreateGuns по образцу пушки на макете
let GunLocal = { x: 0, y: 0 };

// по образцу пушки на макете считает, где она стоит относительно ближайшего охотника.
// Нет образца или он лежит далеко от машин — (0, 0)
function LearnGunPlacement(runtime, sample)
{
	if (!sample) return { x: 0, y: 0 };

	let nearest = null;
	let best = Infinity;
	for (const e of Instances(runtime, CFG.HunterType))
	{
		const d = Distance(sample, e);
		if (d < best) { best = d; nearest = e; }
	}
	if (!nearest || best > Math.max(nearest.width, nearest.height)) return { x: 0, y: 0 };

	// смещение пушки от машины переводим в систему координат машины (поворачиваем на -angle)
	const dx = sample.x - nearest.x;
	const dy = sample.y - nearest.y;
	const c = Math.cos(nearest.angle);
	const s = Math.sin(nearest.angle);
	return { x: dx * c + dy * s, y: -dx * s + dy * c };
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
	GunLocal = LearnGunPlacement(runtime, sample);   // где пушка стоит на машине на макете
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

	const monsters = LiveMonsters(runtime);
	TrackMonsters(monsters, dt);

	for (const hunter of Instances(runtime, CFG.HunterType))
	{
		if (hunter === Player) continue;   // enemy, которым управляет игрок, сам не стреляет
		UpdateHunter(runtime, hunter, monsters, dt);
	}

	UpdateLasers(runtime, dt);
}

// для интерфейса: сколько выстрелов осталось у охотника
function GetShotsLeft(hunter) { return CFG.MaxShots - HunterData(hunter).shots; }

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
function UpdateHunter(runtime, hunter, monsters, dt)
{
	const st = HunterData(hunter);

	// таймер атаки
	if (st.cooldown > 0) st.cooldown -= dt;

	// ближайший Монстр, которого охотник реально видит (дальность + нет стены на линии)
	let target = null;
	let dist = Infinity;
	for (const m of monsters)
	{
		const d = Math.hypot(m.x - hunter.x, m.y - hunter.y);
		if (d < dist && d <= CFG.VisionRange &&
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

	if (st.cooldown > 0 || st.shots >= CFG.MaxShots) return;   // ещё рано или выстрелы кончились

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
	st.shots++;   // боезапас уменьшился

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
		const x2 = x1 + l.dx * step;
		const y2 = y1 + l.dy * step;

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

		if (tMonster !== Infinity && tMonster <= tWall)   // Монстр оказался раньше стены — попадание
		{
			DamageMonster(runtime, CFG.LaserDamage);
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
			l.travelled += step;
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

	HP -= damage;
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
