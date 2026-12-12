import assert from "node:assert/strict";
import { setImmediate } from "node:timers/promises";
import test from "node:test";
import { EmptyInput, MultiplayerRoom, PlayerName } from "../scripts/multiplayer-room.js";

function connectableRooms() {
	const rooms = new Map();
	const clients = [];

	function client(name) {
		const plugin = new EventTarget();
		const history = { changes: [], rounds: [], results: [], frames: [], events: [], ready: [], left: [] };
		const id = String(clients.length);
		const emit = (target, type, details) =>
			target.dispatchEvent(Object.assign(new Event(type), details));

		const signalling = Object.assign(new EventTarget(), {
			isConnected: false,
			connect: async () => { signalling.isConnected = true; },
			login: async () => {},
			joinRoom: async (_game, _version, code, limit) => {
				const peers = rooms.get(code) ?? new Map();
				if (peers.size >= limit) throw new Error("room full");
				plugin.isHost = peers.size === 0;
				plugin.hostId = plugin.isHost ? id : peers.keys().next().value;
				plugin.code = code;
				peers.set(id, plugin);
				rooms.set(code, peers);
				return { isHost: plugin.isHost };
			},
			disconnect: () => queueMicrotask(() => {
				signalling.isConnected = false;
				emit(signalling, "disconnected");
			}),
		});
		Object.assign(plugin, {
			myId: id,
			signalling,
			sendPeerMessage(peer, message) {
				const target = rooms.get(plugin.code)?.get(peer);
				if (target) queueMicrotask(() => emit(target, "message", { fromId: id, message: structuredClone(message) }));
			},
			getPeerById(peer) {
				return rooms.get(plugin.code)?.has(peer) ? { send: message => plugin.sendPeerMessage(peer, message) } : null;
			},
			hostBroadcastMessage(_from, message) {
				for (const peer of rooms.get(plugin.code).keys())
					if (peer !== id) plugin.sendPeerMessage(peer, message);
			},
			disconnectRoom() {
				assert.equal(signalling.isConnected, false, "signalling must be shut down before disconnectRoom");
				const peers = rooms.get(plugin.code);
				if (!peers?.delete(id)) return;
				if (plugin.isHost) {
					rooms.delete(plugin.code);
					for (const peer of peers.values()) emit(peer, "kicked");
				} else {
					emit(peers.values().next().value, "peerdisconnect", { peerId: id });
				}
			},
		});

		const room = new MultiplayerRoom(plugin, {
			change: state => history.changes.push(state),
			round: round => history.rounds.push(round),
			result: result => history.results.push(result),
			frame: frame => history.frames.push(frame),
			event: event => history.events.push(event),
			ready: peer => history.ready.push(peer),
			peerLeft: peer => history.left.push(peer),
			leave: () => {},
		});
		const entry = { room, plugin, history, name };
		clients.push(entry);
		return entry;
	}

	async function fill(host, count) {
		while (clients.length < count) {
			const peer = client(`Игрок ${clients.length}`);
			await peer.room.Connect(peer.name, host.room.code);
		}
		await setImmediate();
	}

	async function close() {
		for (const { room } of clients) room.Leave();
		await Promise.all(clients.map(({ room }) => room.closing));
	}

	return { client, clients, fill, close };
}

test("обязательное имя, закрытый код, лимит комнаты и уход хоста", async t => {
	const fixture = connectableRooms();
	t.after(fixture.close);
	const host = fixture.client("Ведущий");
	await host.room.Connect("  ");
	assert.equal(host.room.phase, "offline");
	assert.match(host.room.message, /Укажите имя/);
	assert.equal(PlayerName(" Аня\u0000 "), "Аня");
	assert.equal([...PlayerName("я".repeat(30))].length, 24);

	await host.room.Connect(host.name);
	assert.equal(host.room.phase, "lobby");
	assert.match(host.room.code, /^[2-9A-HJ-NP-Z]{6}$/);
	host.room.StartRound(0, false);
	assert.equal(host.room.phase, "lobby");
	await fixture.fill(host, 10);
	const guest = fixture.client("Гость");
	await guest.room.Connect(guest.name, host.room.code);
	assert.equal(guest.room.phase, "offline");
	assert.equal(guest.room.message, "Комната заполнена.");
	assert.equal(host.room.players.length, 10);

	host.room.Leave();
	await host.room.closing;
	await setImmediate();
	for (const peer of fixture.clients.slice(1, 10)) assert.equal(peer.room.phase, "offline");
	await guest.room.Connect(guest.name, host.room.code);
	assert.equal(guest.room.message, "Комната с таким кодом не найдена.");
});

for (const [count, expected] of [[2, 1], [6, 1], [7, 2], [10, 2]]) {
	test(`одинаковые роли у всех клиентов при ${count} игроках`, async t => {
		const fixture = connectableRooms();
		t.after(fixture.close);
		const host = fixture.client("Ведущий");
		await host.room.Connect(host.name);
		await fixture.fill(host, count);
		host.room.StartRound(2, true);
		await setImmediate();
		const round = host.history.rounds[0];
		assert.equal(round.players.filter(player => player.role === "monster").length, expected);
		assert.equal(round.players.filter(player => player.role === "hunter").length, count - expected);
		assert.equal(new Set(round.players.map(player => player.id)).size, count);
		assert.ok(fixture.clients.every(peer => peer.room.phase === "playing"));
		for (const peer of fixture.clients) assert.deepEqual(peer.history.rounds[0], round);
	});
}

test("события раунда, исключение вышедшего игрока и защита от устаревших команд", async t => {
	const fixture = connectableRooms();
	t.after(fixture.close);
	const host = fixture.client("Ведущий");
	await host.room.Connect(host.name);
	await fixture.fill(host, 7);
	const [, departing, guest] = fixture.clients;
	host.room.StartRound(1, false);
	await setImmediate();
	guest.room.Ready();
	guest.room.SendInput({ buttons: 17, aim: 0.3 });
	guest.plugin.sendPeerMessage(host.plugin.myId, { type: "input", round: 1, sequence: 3, buttons: 999, aim: 0 });
	guest.plugin.sendPeerMessage(host.plugin.myId, { type: "input", round: 1, sequence: 1, buttons: 0, aim: 0 });
	guest.plugin.sendPeerMessage(host.plugin.myId, { type: "result", round: 1, result: { winner: "monster" } });
	host.room.SendFrame({ sequence: 1 });
	host.room.SendEvent({ type: "elimination", victim: "Ведущий" });
	await setImmediate();
	assert.equal(host.room.InputFor(guest.plugin.myId).buttons, 17);
	assert.deepEqual(host.history.ready, [guest.plugin.myId]);
	assert.equal(host.room.phase, "playing");
	assert.deepEqual(guest.history.frames, [{ sequence: 1 }]);
	assert.deepEqual(guest.history.events, [{ type: "elimination", victim: "Ведущий" }]);

	departing.room.Leave();
	await departing.room.closing;
	const result = { winner: "hunter", standings: [{ name: host.name, kills: 1 }] };
	host.room.Finish(result);
	await setImmediate();
	assert.deepEqual(host.history.left, [departing.plugin.myId]);
	assert.deepEqual(guest.history.results, [result]);
	assert.equal(guest.room.players.length, 6);
	assert.equal(guest.room.phase, "results");

	host.room.StartRound(0, true);
	guest.plugin.sendPeerMessage(host.plugin.myId, { type: "input", round: 1, sequence: 100, buttons: 1, aim: 0 });
	await setImmediate();
	assert.equal(departing.history.rounds.length, 1);
	assert.equal(guest.history.rounds[1].players.length, 6);
	assert.equal(guest.history.rounds[1].players.filter(player => player.role === "monster").length, 1);
	assert.equal(host.room.InputFor(guest.plugin.myId), EmptyInput);
});

test("поздний вход отклоняется, потеря хоста выводит клиента из матча", async t => {
	const fixture = connectableRooms();
	t.after(fixture.close);
	const host = fixture.client("Ведущий");
	await host.room.Connect(host.name);
	await fixture.fill(host, 2);
	const [, guest] = fixture.clients;
	host.room.StartRound(2, true);
	await setImmediate();
	const late = fixture.client("Гость");
	await late.room.Connect(late.name, host.room.code);
	await setImmediate();
	assert.equal(late.room.phase, "offline");
	assert.match(late.room.message, /начался матч/);
	assert.equal(host.room.players.length, 2);

	const hostId = guest.plugin.hostId;
	guest.plugin.hostId = "";
	guest.plugin.dispatchEvent(Object.assign(new Event("peerdisconnect"), { peerId: hostId }));
	assert.equal(guest.room.phase, "offline");
	assert.equal(guest.room.message, "Связь с хостом прервалась.");
});

test("быстрое создание новой комнаты дожидается закрытия старого соединения", async t => {
	const fixture = connectableRooms();
	t.after(fixture.close);
	const host = fixture.client("Ведущий");
	await host.room.Connect(host.name);
	host.room.Leave();
	await host.room.Connect(host.name);
	assert.equal(host.room.phase, "lobby");
	assert.equal(host.room.players.length, 1);
});
