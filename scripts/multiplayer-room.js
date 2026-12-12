const GameId = "channel-zero-6hkrcqvj5e2";
const Protocol = "arena-v1";
const CodeAlphabet = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
const MaxPlayers = 10;
const ConnectTimeout = 18000;
const InputTimeout = 400;
const HeartbeatInterval = 1000;
const HostTimeout = 12000;
const DisconnectTimeout = 2000;
const HostLeft = "Связь с хостом прервалась.";

export const InputButton = Object.freeze({
	up: 1, down: 2, left: 4, right: 8, boost: 16, brake: 32, fire: 64,
});
const InputMask = Object.values(InputButton).reduce((mask, button) => mask | button, 0);

export const EmptyInput = Object.freeze({ buttons: 0, aim: 0 });

export function PlayerName(value) {
	return typeof value === "string"
		? [...value.normalize().replace(/[\p{Cc}\p{Cf}]/gu, "").trim()].slice(0, 24).join("")
		: "";
}

export function RoomCode(value) {
	return String(value).trim().toUpperCase();
}

function NewCode() {
	return Array.from(crypto.getRandomValues(new Uint8Array(6)), byte => CodeAlphabet[byte % CodeAlphabet.length]).join("");
}

function AssignRoles(players) {
	const shuffled = [...players];
	for (let i = shuffled.length - 1; i > 0; i--) {
		const j = Math.floor(Math.random() * (i + 1));
		[shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
	}
	const monsters = new Set(shuffled.slice(0, players.length <= 6 ? 1 : 2).map(player => player.id));
	return players.map(player => ({ ...player, role: monsters.has(player.id) ? "monster" : "hunter" }));
}

export class MultiplayerRoom {
	constructor(plugin, events) {
		this.plugin = plugin;
		this.events = events;
		this.phase = "offline";
		this.players = [];
		this.inputs = new Map();
		this.round = 0;
		this.inputSequence = 0;
		this.attempt = 0;
		if (!plugin) return;
		plugin.addEventListener("message", event => this.Receive(event));
		plugin.addEventListener("peerdisconnect", ({ peerId }) => this.PeerLeft(peerId));
		plugin.addEventListener("kicked", () => {
			if (this.phase !== "offline") this.Leave(HostLeft);
		});
	}

	get isHost() { return this.plugin?.isHost ?? false; }
	get myId() { return this.plugin?.myId; }

	Notify() {
		this.events.change({
			phase: this.phase, code: this.code, players: this.players,
			isHost: this.isHost, myId: this.myId, message: this.message,
		});
	}

	async Connect(name, code) {
		if (this.phase !== "offline") return;
		this.name = PlayerName(name);
		if (!this.name) {
			this.message = "Укажите имя в настройках перед входом в комнату.";
			this.Notify();
			return;
		}
		const creating = code === undefined;
		this.code = creating ? NewCode() : RoomCode(code);
		if (!creating && (this.code.length !== 6 || [...this.code].some(char => !CodeAlphabet.includes(char)))) {
			this.message = "Введите шестизначный код комнаты.";
			this.Notify();
			return;
		}
		if (!this.plugin) {
			this.message = "Сетевой режим недоступен в этой сборке.";
			this.Notify();
			return;
		}

		this.phase = "connecting";
		this.message = "";
		const attempt = ++this.attempt;
		this.Notify();
		this.timeout = setTimeout(() => this.Leave("Истекло время подключения к комнате."), ConnectTimeout);
		const { signalling } = this.plugin;
		try {
			await this.closing;
			if (attempt !== this.attempt) return;
			await signalling.connect();
			if (attempt !== this.attempt) return;
			await signalling.login("Player");
			if (attempt !== this.attempt) return;
			const joined = await signalling.joinRoom(GameId, Protocol, this.code, MaxPlayers);
			if (attempt !== this.attempt) return;
			if (creating !== joined.isHost) {
				this.Leave(creating ? "Код уже занят. Создайте комнату ещё раз." : "Комната с таким кодом не найдена.");
				return;
			}
			this.hostId = joined.hostId ?? this.plugin.hostId;
			if (creating) {
				this.players = [{ id: this.myId, name: this.name }];
				this.LobbyReady();
				return;
			}
			const hello = () => {
				const host = this.plugin.getPeerById(this.hostId);
				if (host) host.send({ type: "hello", name: this.name });
			};
			this.helloTimer = setInterval(hello, 400);
			hello();
		} catch (error) {
			if (attempt !== this.attempt) return;
			const full = /full/i.test(String(error?.message ?? error));
			if (!full) console.warn("CHANNEL ZERO multiplayer connection", error);
			this.Leave(full ? "Комната заполнена." : "Не удалось подключиться. Проверьте соединение и код комнаты.");
		}
	}

	LobbyReady() {
		clearTimeout(this.timeout);
		clearInterval(this.helloTimer);
		this.phase = "lobby";
		this.hostLastSeen = performance.now();
		this.heartbeat = setInterval(() => {
			if (this.isHost) this.plugin.hostBroadcastMessage("", { type: "heartbeat" }, "u");
			else if (performance.now() - this.hostLastSeen > HostTimeout) this.Leave(HostLeft);
		}, HeartbeatInterval);
		this.Notify();
	}

	Leave(message = "") {
		const previous = this.phase;
		++this.attempt;
		clearTimeout(this.timeout);
		clearInterval(this.helloTimer);
		clearInterval(this.heartbeat);
		if (["lobby", "playing", "results"].includes(previous) && this.isHost)
			this.plugin.hostBroadcastMessage("", { type: "host-leaving" });
		this.phase = "offline";
		this.hostId = undefined;
		this.players = [];
		this.inputs.clear();
		this.round = 0;
		this.inputSequence = 0;
		this.message = message;
		if (previous !== "offline") this.closing = this.CloseTransport(this.closing);
		this.Notify();
		this.events.leave(previous, message);
	}

	async CloseTransport(previous) {
		await previous;
		const { signalling } = this.plugin;
		if (signalling.isConnected) {
			// disconnectRoom сам отправляет leave. Сначала закрываем сокет, чтобы
			// этот запрос не остался незавершённым при быстром повторном входе.
			await new Promise(resolve => {
				const finish = () => {
					clearTimeout(timer);
					signalling.removeEventListener("disconnected", finish);
					resolve();
				};
				const timer = setTimeout(finish, DisconnectTimeout);
				signalling.addEventListener("disconnected", finish);
				signalling.disconnect();
			});
		}
		this.plugin.disconnectRoom();
	}

	BroadcastRoster() {
		this.plugin.hostBroadcastMessage("", { type: "roster", players: this.players });
		this.Notify();
	}

	PeerLeft(id) {
		if (this.phase === "offline") return;
		if (id === this.hostId && id !== this.myId) {
			this.Leave(HostLeft);
			return;
		}
		if (!this.isHost) return;
		this.inputs.delete(id);
		if (!this.players.some(player => player.id === id)) return;
		this.players = this.players.filter(player => player.id !== id);
		this.events.peerLeft(id);
		this.BroadcastRoster();
	}

	StartRound(arena, mirror) {
		if (!this.isHost || !["lobby", "results"].includes(this.phase) || this.players.length < 2) return;
		const round = {
			type: "round", number: this.round + 1,
			players: AssignRoles(this.players), arena, mirror,
		};
		this.plugin.hostBroadcastMessage("", round);
		this.AcceptRound(round);
	}

	AcceptRound(round) {
		this.round = round.number;
		this.phase = "playing";
		this.inputs.clear();
		this.inputSequence = 0;
		this.events.round(round);
		this.Notify();
	}

	InputFor(id) {
		const input = this.inputs.get(id);
		return input && performance.now() - input.received < InputTimeout ? input : EmptyInput;
	}

	SendInput(input) {
		if (this.phase !== "playing" || this.isHost) return;
		this.plugin.sendPeerMessage(this.hostId, {
			type: "input", round: this.round, sequence: ++this.inputSequence, ...input,
		}, "u");
	}

	Ready() {
		if (this.phase === "playing" && !this.isHost)
			this.plugin.sendPeerMessage(this.hostId, { type: "ready", round: this.round });
	}

	SendFrame(frame) {
		if (this.isHost && this.phase === "playing")
			this.plugin.hostBroadcastMessage("", { type: "frame", round: this.round, frame }, "u");
	}

	SendEvent(event) {
		if (this.isHost && this.phase === "playing")
			this.plugin.hostBroadcastMessage("", { type: "event", round: this.round, event });
	}

	Finish(result) {
		if (!this.isHost || this.phase !== "playing") return;
		this.plugin.hostBroadcastMessage("", { type: "result", round: this.round, result });
		this.AcceptResult(result);
	}

	AcceptResult(result) {
		this.phase = "results";
		this.events.result(result);
		this.Notify();
	}

	Receive({ fromId, message }) {
		if (!message || typeof message !== "object" || this.phase === "offline") return;
		if (this.isHost) {
			if (message.type === "hello") {
				const name = PlayerName(message.name);
				const existing = this.players.some(player => player.id === fromId);
				if (!existing && (!name || this.phase !== "lobby" || this.players.length >= MaxPlayers)) {
					this.plugin.sendPeerMessage(fromId, { type: "closed" });
					return;
				}
				if (!existing) this.players = [...this.players, { id: fromId, name }];
				this.BroadcastRoster();
			}
			if (this.phase !== "playing" || message.round !== this.round || !this.players.some(player => player.id === fromId)) return;
			if (message.type === "ready") this.events.ready(fromId);
			if (message.type === "input") {
				const { sequence, buttons, aim } = message;
				if (!Number.isSafeInteger(sequence) || sequence <= (this.inputs.get(fromId)?.sequence ?? 0) ||
					!Number.isInteger(buttons) || buttons < 0 || buttons > InputMask || !Number.isFinite(aim) ||
					Math.abs(aim) > Math.PI) return;
				this.inputs.set(fromId, { sequence, buttons, aim, received: performance.now() });
			}
			return;
		}
		if (fromId !== this.hostId) return;
		this.hostLastSeen = performance.now();

		switch (message.type) {
			case "host-leaving":
				this.Leave(HostLeft);
				break;
			case "closed":
				if (this.phase === "connecting") this.Leave("Комната заполнена или в ней уже начался матч.");
				break;
			case "roster":
				this.players = message.players;
				if (this.phase === "connecting" && this.players.some(player => player.id === this.myId)) this.LobbyReady();
				else this.Notify();
				break;
			case "round":
				if (message.number > this.round && message.players.some(player => player.id === this.myId))
					this.AcceptRound(message);
				break;
			case "frame":
				if (message.round === this.round && this.phase === "playing") this.events.frame(message.frame);
				break;
			case "event":
				if (message.round === this.round && this.phase === "playing") this.events.event(message.event);
				break;
			case "result":
				if (message.round === this.round && this.phase === "playing") this.AcceptResult(message.result);
				break;
		}
	}
}
