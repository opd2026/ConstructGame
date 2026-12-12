export const RoomMenuStyles = `
	.online-field { display:grid; gap:.35rem; color:var(--dim); font-size:.85rem; }
	.online-field input, .online-share input { width:100%; min-width:0; padding:.65rem; color:inherit; background:#080e15;
		border:1px solid #4a636f; font:inherit; }
	.online-field input:focus-visible { outline:2px solid var(--cyan); outline-offset:2px; }
	.online-form, .online-lobby { display:grid; gap:.65rem; }
	.online-form[hidden], .online-lobby[hidden] { display:none; }
	[data-panel="online"] .face { font-size:clamp(.85rem,3vw,1.06rem); }
	[data-panel="online"] > [data-action="back"], [data-panel="online"] > [data-action="leave-online"] { --accent:var(--dim); }
	.online-share { display:grid; grid-template-columns:minmax(0,1fr) auto; gap:.45rem; }
	.online-share input { color:var(--cyan); font-weight:900; letter-spacing:.15em; user-select:text; }
	.online-copy { padding:.45rem .6rem; }
	.online-copy:hover { border-color:var(--cyan); }
	.online-roster-heading { display:flex; justify-content:space-between; color:var(--dim); }
	.online-lobby ul { margin:0; padding:0; list-style:none; max-height:9rem; overflow:auto; text-align:start;
		background:#090e17ed; border:1px solid #38515c; }
	.online-lobby li { display:flex; justify-content:space-between; gap:.5rem; padding:.4rem .6rem; overflow-wrap:anywhere; }
	.online-lobby li+li { border-top:1px solid #38515c; }
	.online-lobby small { flex:none; color:var(--dim); }
	.online-status,.online-copy-status { color:var(--dim); margin:0; }
	.online-status:empty,.online-copy-status:empty { display:none; }
	[data-panel="online"] button:disabled { opacity:.48; cursor:default; }
`;

const NamesKey = "channel-zero.player-name";

export function ReadPlayerName() {
	try { return localStorage.getItem(NamesKey) ?? ""; }
	catch { return ""; }
}

export function SavePlayerName(name) {
	try { localStorage.setItem(NamesKey, name); }
	catch { /* В этой вкладке имя всё равно доступно. */ }
}

export function BindRoomMenu(root, { onConnect, onStart, onLeave }) {
	const find = selector => root.querySelector(selector);
	const form = find(".online-form");
	const lobby = find(".online-lobby");
	const list = find(".online-lobby ul");
	const code = find("#online-code");
	const shareCode = find("#room-share-code");
	const copyStatus = find(".online-copy-status");
	const start = find("[data-action='start-online']");
	const status = find(".online-status");
	form.addEventListener("submit", event => {
		event.preventDefault();
		onConnect(code.value);
	});
	find("[data-action='create-online']").addEventListener("click", () => onConnect());
	start.addEventListener("click", onStart);
	find("[data-action='leave-online']").addEventListener("click", onLeave);
	find(".online-copy").addEventListener("click", async () => {
		const value = shareCode.value;
		let message;
		try {
			await navigator.clipboard.writeText(value);
			message = "Код скопирован.";
		} catch {
			if (shareCode.value !== value) return;
			shareCode.focus();
			shareCode.select();
			message = "Код выделен. Нажмите Ctrl+C или ⌘C.";
		}
		if (shareCode.value === value) copyStatus.textContent = message;
	});

	return state => {
		const joined = state.phase === "lobby";
		const connecting = state.phase === "connecting";
		form.hidden = joined;
		lobby.hidden = !joined;
		form.inert = connecting;
		find("[data-action='leave-online']").hidden = !joined && !connecting;
		status.textContent = state.message || (connecting ? "Подключение…"
			: joined && !state.isHost ? "Хост запустит раунд." : "");
		const value = joined ? state.code : "";
		if (shareCode.value !== value) copyStatus.textContent = "";
		shareCode.value = value;
		if (!joined) return;
		find(".online-room-count").textContent = `${state.players.length}/10`;
		start.hidden = !state.isHost;
		start.disabled = state.players.length < 2;
		list.replaceChildren(...state.players.map(({ id, name }, index) => {
			const item = document.createElement("li");
			const player = document.createElement("span");
			player.textContent = name;
			const label = document.createElement("small");
			label.textContent = [id === state.myId ? "вы" : "", index === 0 ? "хост" : ""].filter(Boolean).join(" · ");
			item.append(player, label);
			return item;
		}));
	};
}

const ArenaStyles = `
	:host { display:block; position:fixed; inset:0; z-index:11; pointer-events:none; background:none;
		font-size:.76rem; }
	[hidden] { display:none !important; }
	.names { position:absolute; inset:0; overflow:hidden; }
	.name { position:absolute; transform:translate(-50%, -100%); padding:.1rem .35rem;
		background:#090e17; border:1px solid #426f7b; border-radius:2px; white-space:nowrap; }
	.name.monster { border-color:var(--pink); }
	.feed { position:absolute; inset:.75rem .75rem auto auto; margin:0; max-width:min(38vw,24rem);
		list-style:none; display:grid; gap:.25rem; padding:0; text-align:right; }
	.feed li, .center, .controls { padding:.4rem .6rem; background:#090e17ed; border:1px solid #426f7b; }
	.feed li, .controls { overflow-wrap:anywhere; }
	.center { position:absolute; left:50%; top:15%; transform:translateX(-50%); text-align:center; }
	.waiting { position:absolute; inset:0; display:grid; place-items:center; background:#090e17f2;
		font-size:clamp(1.15rem,4vw,2rem); }
	.controls { position:absolute; left:50%; bottom:.6rem; transform:translateX(-50%);
		display:flex; width:max-content; max-width:calc(100% - 1.5rem); justify-content:center;
		align-items:center; flex-wrap:wrap; gap:.35rem; pointer-events:auto; }
	.controls button { padding:.4rem .6rem; }
	button:disabled { opacity:.48; cursor:default; }
	.round-dialog[data-state="results"] { inset:0; margin:auto; inline-size:min(34rem,calc(100% - 1.5rem));
		padding:clamp(.75rem,4vw,1.4rem); pointer-events:auto; }
	.round-dialog[data-winner="monster"] { --round-accent:var(--pink); }
	.round-dialog table { border-collapse:collapse; width:100%; margin:1rem 0; text-align:start; }
	.round-dialog th,.round-dialog td { padding:.38rem .3rem; border-bottom:1px solid #38515c; overflow-wrap:anywhere; }
	.round-dialog th { color:var(--dim); font-weight:500; }
	.round-dialog th:nth-child(n+3),.round-dialog td:nth-child(n+3) { text-align:end; }
	.round-dialog .face { font-size:clamp(.85rem,3vw,1rem); }
`;

const RoleLabel = { monster: "Монстр", hunter: "Охотник" };

export function MountOnlineArena({ players, onLeave, onNextRound, onFollow, onWait, onOpenMenu }, menuStyles, action) {
	const host = document.createElement("div");
	const root = host.attachShadow({ mode: "open" });
	root.innerHTML = `
		<style>${menuStyles}${ArenaStyles}</style>
		<div class="names" aria-hidden="true"></div>
		<ol class="feed" aria-label="Лента уничтожений" aria-live="polite"></ol>
		<div class="center" role="status" hidden></div>
		<div class="waiting" role="status" hidden>Ожидание следующего раунда</div>
		<div class="controls" hidden>
			<span class="spectating"></span>
			<button class="follow" type="button">Следующая машина</button>
			<button class="wait" type="button">Ждать раунд</button>
			<button class="leave" type="button">Выйти</button>
		</div>
		<dialog class="round-dialog" data-state="results" aria-labelledby="online-result-title">
			<h2 id="online-result-title"></h2>
			<table aria-label="Таблица результатов раунда">
				<thead><tr><th scope="col">Игрок</th><th scope="col">Роль</th><th scope="col">Уничт.</th><th scope="col">Гибели</th></tr></thead>
				<tbody></tbody>
			</table>
			<p class="next-status" role="status"></p>
			<div class="round-actions">
				${action("next", "СЛЕДУЮЩИЙ РАУНД", "", "›", "Следующий раунд")}
				${action("exit", "ВЫЙТИ ИЗ КОМНАТЫ", "", "×", "Выйти из комнаты")}
			</div>
		</dialog>`;
	const find = selector => root.querySelector(selector);
	const names = find(".names");
	const feed = find(".feed");
	const center = find(".center");
	const dialog = find("dialog");
	const controls = find(".controls");
	const spectating = find(".spectating");
	const waitingScreen = find(".waiting");
	const follow = find(".follow");
	const wait = find(".wait");
	const next = find('[data-action="next"]');
	const nextStatus = find(".next-status");
	const labels = new Map(players.map(({ id, name, role }) => {
		const label = document.createElement("span");
		label.className = `name ${role}`;
		label.textContent = name;
		label.hidden = true;
		names.append(label);
		return [id, label];
	}));
	const timers = new Set();
	follow.addEventListener("click", onFollow);
	wait.addEventListener("click", onWait);
	next.addEventListener("click", onNextRound);
	find(".leave").addEventListener("click", onLeave);
	find('[data-action="exit"]').addEventListener("click", onLeave);
	dialog.addEventListener("cancel", event => event.preventDefault());
	function Shortcut(event) {
		if (event.key !== "Escape" || event.repeat || dialog.open) return;
		event.preventDefault();
		onOpenMenu();
	}
	document.addEventListener("keydown", Shortcut);
	document.body.append(host);

	return {
		showNames(vehicles, hidden) {
			for (const { id, x, y, visible } of vehicles) {
				const label = labels.get(id);
				label.hidden = hidden || !visible;
				if (label.hidden) continue;
				label.style.left = `${x}px`;
				label.style.top = `${y}px`;
			}
		},
		setStatus(value) {
			if (center.textContent !== value) center.textContent = value;
			center.hidden = !value;
		},
		setControls({ open, target, waiting, spectate }) {
			waitingScreen.hidden = !spectate || !waiting;
			controls.hidden = !open && !spectate;
			follow.hidden = !spectate || waiting;
			wait.hidden = !spectate;
			const label = waiting ? "Наблюдать" : "Ждать раунд";
			if (wait.textContent !== label) wait.textContent = label;
			const text = !spectate ? "Меню матча · Esc — вернуться" : waiting ? "Ожидание раунда" : `Камера · ${target ?? "арена"}`;
			if (spectating.textContent !== text) spectating.textContent = text;
		},
		addElimination({ attacker, victim, left }) {
			const item = document.createElement("li");
			item.textContent = left ? `${victim} покинул комнату`
				: attacker ? `${attacker} уничтожил ${victim}` : `${victim} выбыл`;
			feed.prepend(item);
			while (feed.children.length > 5) feed.lastElementChild.remove();
			const timer = setTimeout(() => {
				timers.delete(timer);
				item.remove();
			}, 7000);
			timers.add(timer);
		},
		showResults({ winner, standings }) {
			dialog.dataset.winner = winner ?? "";
			find("#online-result-title").textContent = winner === "monster" ? "Победа Монстров"
				: winner === "hunter" ? "Победа Охотников" : "Раунд прерван";
			const rows = standings.map(({ name, role, kills, deaths, left }) => {
				const row = document.createElement("tr");
				for (const value of [name + (left ? " (вышел)" : ""), RoleLabel[role], kills, deaths]) {
					const cell = document.createElement("td");
					cell.textContent = value;
					row.append(cell);
				}
				return row;
			});
			find("tbody").replaceChildren(...rows);
			dialog.showModal();
		},
		updateResults({ isHost, players }) {
			next.hidden = !isHost;
			next.disabled = players.length < 2;
			nextStatus.textContent = players.length < 2
				? "Для следующего раунда нужны минимум два игрока."
				: isHost ? `Осталось игроков: ${players.length}.` : "Хост может запустить следующий раунд.";
		},
		remove() {
			document.removeEventListener("keydown", Shortcut);
			for (const timer of timers) clearTimeout(timer);
			host.remove();
		},
	};
}
