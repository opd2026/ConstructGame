// Запуск из корня проекта: node --test tests/arena.cjs
// Движок заменяем простыми прямоугольниками. Код механик читаем из игры.
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const code = fs.readFileSync("scripts/основной.js", "utf8").replace(/^import .*$/m, "");
const layout = JSON.parse(fs.readFileSync("layouts/Макет 1.json", "utf8"));
const speed = layout.layers.flatMap(layer => layer.instances ?? [])
	.find(inst => inst.behaviors?.Машина).behaviors.Машина.properties["max-speed"];

function vehicle(x) {
	return {
		x, y: 0, width: 20, height: 20, angle: 0, layer: { name: "arena" },
		hp: 100, lives: 2, testOverlapSolid: () => null,
		testOverlap(b) { return Math.abs(this.x - b.x) < 20 && Math.abs(this.y - b.y) < 20; },
	};
}

function check(name, run) {
	test(name, () => {
		const car = vehicle(0), h = vehicle(16);
		const drive = { isEnabled: true, speed: 200, vectorX: 200, vectorY: 0, maxSpeed: speed,
			stop() { this.speed = this.vectorX = 0; }, simulateControl(key) { this.key = key; } };
		car.behaviors = { Машина: drive };
		const hunters = [h];
		const rt = { dt: 1/60, gameTime: 1, layout: { width: 800, height: 600 }, objects: {
			enemy: { instances: () => hunters, getAllInstances: () => hunters },
			car: { getAllInstances: () => [car], getFirstInstance: () => car },
			LaserBolt: { createInstance: () => ({ destroy() {} }) },
		} };
		vm.runInNewContext(code + "\nPlayDeathFx = PlayClip = () => {}; (" + run + ")()", {
			runOnStartup() {}, assert, speed, car, h, rt, drive, hunters, vehicle, layout,
		});
	});
}

check("Таран в стену, непрерывный контакт и повторный разгон", () => {
	drive.speed = drive.vectorX = 240;
	h.testOverlapSolid = () => h.x > 16;
	CheckHits(rt, car);
	assert.equal(h.hp, 37.5);
	assert.ok(h.pushX > 0 && !car.testOverlap(h));
	for (let i = 0; i < 90; i++) {
		car.x++;
		CheckHits(rt, car);
		assert.equal(h.hp, 37.5);
		assert.ok(!car.testOverlap(h));
	}
	car.x -= 20;
	CheckHits(rt, car);
	car.x += 21;
	CheckHits(rt, car);
	assert.equal(h.lives, 1);
});

check("Таран в углу с перекрытым путём назад по одной оси", () => {
	h.y = 14;
	h.testOverlapSolid = () => h.x > 16 || h.y > 14;
	car.testOverlapSolid = () => car.x < 0;
	CheckHits(rt, car);
	assert.ok(!car.testOverlap(h));
	assert.ok(!car.testOverlapSolid() && !h.testOverlapSolid());
});

check("Стена останавливает, задний ход свободен, скольжение теряет скорость", () => {
	h.testOverlapSolid = () => h.x > 16;
	MoveHunterWithVelocity(rt, h, 300, 300, 0);
	assert.equal(h.hunterSpeed, 0);
	DrivePlayerHunter(rt, h, -1, 0, false);
	assert.ok(h.x < 16);
	h.x = 16;
	MoveHunterWithVelocity(rt, h, 300, 240, 180);
	assert.ok(h.hunterSpeed <= 180 && h.y > 0 && h.x <= 16);
});

check("Охотник игрока поворачивает на месте, разгоняется до 360 и тормозит за 0,3 с", () => {
	for (const side of [-1, 1]) {
		const player = vehicle(0);
		DrivePlayerHunter(rt, player, 0, side, false);
		assert.equal(Math.sign(player.angle), side);
		assert.equal(Math.hypot(player.x, player.y), 0);
	}
	DrivePlayerHunter(rt, h, 1, 0, false);
	assert.equal(h.hunterSpeed, 850 * rt.dt);
	for (let i = 0; i < 30; i++) DrivePlayerHunter(rt, h, 1, 0, false);
	assert.equal(h.hunterSpeed, 360);
	for (let i = 0; i < 18; i++) DrivePlayerHunter(rt, h, 0, 0, true);
	assert.equal(h.hunterSpeed, 0);
});

check("У ботов остались прежние разгон, скорость и повороты", () => {
	DriveHunter(rt, h, HunterFleeSpeed);
	assert.equal(h.hunterSpeed, 580 * rt.dt);
	for (let i = 0; i < 60; i++) DriveHunter(rt, h, HunterFleeSpeed);
	assert.equal(h.hunterSpeed, 340);
	assert.equal(HunterApproachSpeed, 315);
	assert.equal(HunterFleeTurnRate, 185);
	assert.equal(HunterApproachTurnRate, 150);
});

check("Скорость обеих ролей и повторный разгон ИИ", () => {
	assert.ok(speed < HunterSpeed && speed * BoostFactor > HunterSpeed);
	PlayerIsMonster = false;
	drive.speed = drive.vectorX = 80;
	CheckHits(rt, car);
	assert.equal(h.hp, 100);
	MoveMonster(rt, car);
	assert.equal(drive.key, "down");
	rt.gameTime += 1.5;
	car.x = -150;
	MoveMonster(rt, car);
	assert.equal(drive.key, "up");
	assert.ok(drive.maxSpeed > HunterSpeed);
});

check("Выбор другой цели после неудачного тарана", () => {
	PlayerIsMonster = false;
	drive.speed = drive.vectorX = 60;
	hunters.push(vehicle(160));
	CheckHits(rt, car);
	MoveMonster(rt, car);
	assert.equal(NavigationState(car).target, hunters[1]);
});

check("После слабого удара ИИ отъезжает и наносит урон на 30, 60 и 120 кадрах/с", () => {
	PlayerIsMonster = false;
	const props = layout.layers.flatMap(layer => layer.instances ?? [])
		.find(inst => inst.type === "car").behaviors.Машина.properties;
	for (const fps of [30, 60, 120]) {
		rt.dt = 1 / fps;
		VehicleNavigation.delete(car);
		car.x = 0;
		Object.assign(h, vehicle(16), { ramContact: false });
		drive.speed = drive.vectorX = 60;
		CheckHits(rt, car);
		assert.equal(h.hp, 100);
		let farthest = 0;
		for (let i = 0; i < fps * 5 && h.hp === 100; i++) {
			rt.gameTime += rt.dt;
			MoveMonster(rt, car);
			// Прямая без препятствий. Моделируем разгон поведения «Машина».
			const target = drive.key === "down" ? -drive.maxSpeed : drive.maxSpeed;
			drive.speed = drive.vectorX = ApproachSpeed(drive.speed, target, props.acceleration * rt.dt);
			car.x += drive.vectorX * rt.dt;
			farthest = Math.max(farthest, h.x - car.x);
			ApplyPush(rt);
			CheckHits(rt, car);
		}
		assert.ok(farthest > 100 && h.hp < 100, String(fps));
	}
});

check("Урон зависит от скорости Монстра сверх порога, щит блокирует урон", () => {
	for (const [v, shield, hp] of [[140,0,100], [200,0,62.5], [299,0,0.625], [300,0,0], [435,1,100]]) {
		Object.assign(h, vehicle(16), { downed:false, ramContact:false, shieldLeft:shield, hunterMotionX:150 });
		drive.speed = drive.vectorX = v;
		CheckHits(rt, car);
		assert.equal(h.hp, hp);
	}
});

check("Реальные точки старта и разрушаемые стены всех арен", () => {
	const items = layout.layers.flatMap(layer => layer.instances ?? []);
	const wheels = items.filter(i => i.type === "КолесоВрага").map(i => ({ ...i.world, destroy() {} }));
	rt.objects.КолесоВрага = { getAllInstances: () => wheels, createInstance: () => ({}) };
	hunters.length = 0;
	for (const item of items.filter(i => i.type === "enemy"))
		hunters.push({ ...vehicle(0), ...item.world, addChild() {} });
	hunters.push({ ...vehicle(1500), addChild() {} });
	CreateEnemyWheels(rt);
	for (const hunter of hunters) assert.equal(hunter.wheels.length, 2);
	hunters.pop();
	for (const arena of ArenaLayouts) {
		const walls = [];
		const sprite = { createInstance: () => ({ setAnimation() {} }) };
		Object.assign(rt.objects, { ArenaProp:sprite, ArenaCover:sprite, ArenaObstacle:sprite,
			wall: { createInstance(layer,x,y) {
				const wall = { x, y, destroy() { walls.splice(walls.indexOf(this),1); } };
				walls.push(wall);
				return wall;
			} },
		});
		ArenaObstacles = [];
		ObstacleSolids.clear();
		SelectedArenaIds = [arena.id];
		BuildArenaCover(rt);
		PositionArenaVehicles(rt);
		assert.equal(walls.length, arena.cover.length);
		for (const v of [car, ...hunters]) {
			for (const [,x,y,w,height] of arena.cover)
				assert.ok(v.x < x || v.x > x+w || v.y < y || v.y > y+height, arena.id);
		}
		for (const obstacle of ArenaObstacles) {
			assert.ok(obstacle.permanent && ObstacleSolids.has(obstacle.solid));
			const solid = obstacle.solid;
			RemoveObstacleSolid(obstacle);
			assert.ok(!walls.includes(solid) && !ObstacleSolids.has(solid));
		}
	}
});

check("Свет, темнота и восстановление видимости", () => {
	const st = HunterData(h);
	h.x = 400;
	for (const event of ["", EVENT_DARK, ""]) {
		CurrentEvent = event;
		UpdateHunter(rt, h, [car], st);
		assert.equal(st.aim === null, event === EVENT_DARK);
	}
});

check("Прицел и блокировка огня до отпускания кнопки", () => {
	PlayerIsMonster = false;
	Player = h;
	let cursor, pressed = true;
	rt.mouse = { setCursorStyle: c => cursor = c, isMouseButtonDown: () => pressed, getMousePosition: () => [100, 0] };
	UpdateCursor(rt);
	assert.equal(cursor, "crosshair");
	const st = HunterData(h);
	BlockShot = true;
	UpdatePlayerWeapon(rt, h, st);
	assert.equal(st.ammo, CFG.AmmoCapacity);
	pressed = false;
	UpdatePlayerWeapon(rt, h, st);
	pressed = true;
	UpdatePlayerWeapon(rt, h, st);
	assert.equal(st.ammo, CFG.AmmoCapacity - 1);
	KillHunter(rt, h);
	assert.equal(cursor, "default");
	h.downed = false;
	UpdateCursor(rt);
	assert.equal(cursor, "crosshair");
});

check("Лазер останавливается у стены и на границе дальности", () => {
	function box(left) {
		const right = left + 2;
		return {
			getBoundingBox: () => ({ left, right, top: -1, bottom: 1 }),
			containsPoint: x => left <= x && x <= right,
			getBoundingQuad: () => ({ p1:{x:left,y:-1}, p2:{x:right,y:-1}, p3:{x:right,y:1}, p4:{x:left,y:1} }),
		};
	}
	for (const [wall, target, hit] of [[4, 8, false], [8, 8, false], [14, 11, false], [9, 8, true]]) {
		rt.objects.wall = { getAllInstances: () => [box(wall)] };
		Object.assign(car, box(target));
		lasers = [{ inst:{destroy(){}}, x:0, y:0, dx:1, dy:0, travelled:CFG.LaserRange-10 }];
		UpdateLasers(rt, 1/30);
		assert.equal(HP, HPMax - (hit ? CFG.LaserDamage : 0));
		assert.equal(lasers.length, 0);
	}
});

check("Запас HP на раунд и число попаданий без лечения для обеих ролей", () => {
	for (const [count, lives, hits] of [[4,1,16], [4,2,22], [8,2,44], [5,2,28], [4,1,16]]) {
		for (const monsterRole of [true, false]) {
			PlayerIsMonster = monsterRole;
			car.downed = false;
			PoolKeep = Array.from({length:count}, () => vehicle(100));
			HunterLives = lives;
			ResetMonsterHealth();
			assert.equal(HP, HPMax);
			PoolKeep[0].lives = 0;
			for (let i = 1; i < hits; i++) DamageMonster(rt, CFG.LaserDamage);
			assert.ok(HP > 0 && !car.downed);
			DamageMonster(rt, CFG.LaserDamage);
			assert.equal(HP, 0);
			assert.equal(GetRoundWinner(rt), "hunters");
		}
	}
});

check("Аптечка восстанавливает половину нового максимума, броня блокирует попадания", () => {
	PoolKeep = Array.from({length:4}, () => vehicle(100));
	HunterLives = 2;
	ResetMonsterHealth();
	DamageMonster(rt, 4);
	HealMachine(car, car, 0.5);
	assert.equal(HP, 4.25);
	ShieldMachine(car, car, 5);
	DamageMonster(rt, CFG.LaserDamage);
	assert.equal(HP, 4.25);
	HealMachine(car, car, 0.5);
	assert.equal(HP, 5.5);
});

check("Одна и две жизни, победа обеих сторон", () => {
	for (const lives of [1, 2]) {
		h.lives = lives;
		h.downed = false;
		KillHunter(rt, h);
		assert.equal(GetRoundWinner(rt), lives === 1 ? "monster" : null);
	}
	for (let i = 0; i < HPMax / CFG.LaserDamage; i++) DamageMonster(rt, CFG.LaserDamage);
	assert.equal(GetRoundWinner(rt), "hunters");
});

check("Четыре неподвижных Охотника, обычная скорость и форсаж", () => {
	FindSafePoint = () => ({ x: 100, y: 0, angle: 0 });
	SetHunterOpacity = SetMachineVisible = () => {};
	while (hunters.length < 4) hunters.push(vehicle(100));
	for (const lives of [1, 2]) {
		for (const velocity of [speed - 20, speed, speed * BoostFactor]) {
			let hits = 0;
			for (const hunter of hunters) Object.assign(hunter, vehicle(100), { lives, downed: false, ramContact: false });
			for (const hunter of hunters) {
				while (hunter.lives > 0 && hits < 30) {
					if (hunter.downed) {
						assert.ok(RespawnHunter(rt, hunter));
						hunter.respawnProtection = 0;
					}
					hunter.x = 100;
					CheckHits(rt, car);
					hunter.x = 16;
					drive.speed = drive.vectorX = velocity;
					CheckHits(rt, car);
					hits++;
				}
			}
			assert.equal(hits, 4 * lives * (velocity < speed ? 2 : 1));
			assert.equal(GetRoundWinner(rt), "monster");
		}
	}
});
