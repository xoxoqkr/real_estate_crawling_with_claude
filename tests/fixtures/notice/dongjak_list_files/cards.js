/**
 * ASADAL 카드(인터랙션) 렌더 모듈 — 레지스트리 기반
 *
 * 서버가 SSE 로 내려주는 interaction(ui.interaction.upsert) 을 DOM 카드로 그린다.
 * 기본 지원 component: choice | confirmation | notice | form
 *
 * ────────────────────────────────────────────────────────────────────────
 * FE 개발자 확장 방법 (카드 모듈 추가)
 *   // component 단위 커스텀 렌더러
 *   AsadalCards.register('notice', function (view, ctx, raw) { ... return HTMLElement; });
 *   // service 단위 커스텀 렌더러 (component 보다 우선 적용)
 *   AsadalCards.registerService('suwon_passport_party', function (view, ctx, raw) { ... });
 *
 *   - view  : presentInteraction() 으로 정규화된 객체 (아래 presentInteraction 참고)
 *   - raw   : 서버 원본 interaction (정규화 전 값이 더 필요할 때)
 *   - ctx   : {
 *       sendAction(clientAction) : Promise   // 버튼/폼 제출 → 서버로 ui.action 전송(새 응답 스트림)
 *       refreshInteraction(interaction) : Promise
 *     }
 *   공용 조각은 AsadalCards.helpers 로 재사용 (renderShell / wireControlButton / busy / addText ...)
 * ────────────────────────────────────────────────────────────────────────
 */
(function (global) {
	"use strict";

	function randomId() {
		if (global.crypto && global.crypto.randomUUID) return global.crypto.randomUUID();
		return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, function (ch) {
			var r = (Math.random() * 16) | 0;
			var v = ch === "x" ? r : (r & 0x3) | 0x8;
			return v.toString(16);
		});
	}

	function safeHttpsUrl(value) {
		try { var u = new URL(value); return u.protocol === "https:" ? u.href : null; }
		catch (e) { return null; }
	}

	// 관계 조합(relations) → 해당하는 control 찾기 (기존 interactions.js 로직 이식)
	//   relations: ["1001"(본인) | "1002"(자녀)] 배열. 본인은 최대 1명, 전체 1~4명.
	//   control.raw.value: 본인 포함 시 자녀수(number), 본인 미포함 시 "0:자녀수"(string)
	function participantControl(controls, relations) {
		if (!Array.isArray(relations) || relations.length < 1 || relations.length > 4
			|| relations.some(function (v) { return ["1001", "1002"].indexOf(v) === -1; })) return null;
		var own = relations.filter(function (v) { return v === "1001"; }).length;
		if (own > 1) return null;
		var children = relations.length - own;
		var target = own ? children : "0:" + children;
		return controls.find(function (c) { return c.raw && c.raw.value === target; }) || null;
	}

	// 서버 interaction → 렌더용 view 로 정규화
	function presentInteraction(it) {
		if (!it) return null;
		var comp = it.component;
		if (["choice", "confirmation", "notice", "form"].indexOf(comp) === -1) return null;
		var expired = it.status === "expired" || (it.expires_at && Date.parse(it.expires_at) <= Date.now());
		var actionable = it.status === "active" && it.resumable === true && !expired;
		var controlsRaw = comp === "choice"
			? (Array.isArray(it.options) ? it.options : [])
			: ((comp === "confirmation" || comp === "form") ? (Array.isArray(it.actions) ? it.actions : []) : []);
		return {
			id: String(it.id || ""),
			service: String(it.service || "SERVICE"),
			component: comp,
			title: String(it.title || ""),
			body: it.body == null ? null : String(it.body),
			severity: String(it.severity || "info"),
			expired: !!expired,
			actionable: actionable,
			// 인원(신청인) 선택 드롭다운 에디터 여부 + 초기 관계값
			participantEditor: it.service === "suwon_passport_party"
				&& it.metadata && it.metadata.editor === "suwon_participants",
			initialRelations: (it.metadata && Array.isArray(it.metadata.initial_relations))
				? it.metadata.initial_relations.map(String) : ["1001"],
			// 먼저 선택한 시간에 예약 가능한 최대 인원(서버가 시간별로 확인). 없으면 4명.
			maxPeople: (it.metadata && Number.isInteger(it.metadata.max_people))
				? Math.min(4, Math.max(1, it.metadata.max_people)) : 4,
			summaryLines: Array.isArray(it.summary_lines) ? it.summary_lines.map(String) : [],
			details: Array.isArray(it.details) ? it.details.map(String) : [],
			links: Array.isArray(it.links) ? it.links : [],
			fields: Array.isArray(it.fields) ? it.fields.map(function (f) {
				return {
					id: String(f.id || ""), label: String(f.label || ""), kind: String(f.kind || "password"),
					minLength: Number(f.min_length) || 0, maxLength: Number(f.max_length) || 128,
					options: Array.isArray(f.options) ? f.options.map(String) : [],
					// 답 전에는 미리 채운 값, 답 후에는 서버가 돌려준 입력값. 비밀번호는 보여주지 않음.
					value: (typeof f.value === "string" && f.kind !== "password") ? f.value : ""
				};
			}) : [],
			controls: controlsRaw.map(function (c) {
				var unavailable = c.state === "unavailable";
				var selected = c.state === "selected" || it.selected_action_id === c.id;
				return {
					raw: c, id: String(c.id || ""), label: String(c.label || "선택"), style: c.style, token: c.token,
					unavailable: unavailable, selected: selected,
					disabled: !actionable || !c.token || !!c.disabled || unavailable
				};
			})
		};
	}

	function addText(parent, cls, value) {
		var p = document.createElement("p");
		p.className = cls;
		p.textContent = String(value || "");
		parent.appendChild(p);
		return p;
	}

	// 카드 공통 골격(제목/본문/요약/링크/상태줄) 생성
	function renderShell(view) {
		var card = document.createElement("section");
		card.className = "asadal-card asadal-card--" + view.component + " asadal-card--" + view.severity;
		card.dataset.interactionId = view.id;
		if (view.title) addText(card, "asadal-card-title", view.title);
		if (view.body) addText(card, "asadal-card-body", view.body);
		view.summaryLines.forEach(function (l) { addText(card, "asadal-card-row", l); });
		view.details.forEach(function (l) { addText(card, "asadal-card-row", l); });
		var status = document.createElement("span");
		status.className = "asadal-card-status";
		card.appendChild(status);
		card._status = status;
		view.links.forEach(function (link) {
			var href = safeHttpsUrl(link && link.url);
			if (!href) return;
			var a = document.createElement("a");
			a.className = "asadal-card-link";
			a.href = href; a.target = "_blank"; a.rel = "noopener noreferrer";
			a.textContent = String(link.label || "열기");
			card.appendChild(a);
		});
		return card;
	}

	function busy(card, isBusy) {
		card.classList.toggle("is-busy", !!isBusy);
		card.querySelectorAll(".asadal-control").forEach(function (b) {
			b.disabled = !!isBusy || b.dataset.initiallyDisabled === "true";
		});
		if (card._status) card._status.textContent = isBusy ? "처리 중…" : "";
	}

	// control(선택지/확인 버튼) → 클릭 시 ctx.sendAction 전송
	function wireControlButton(view, control, card, ctx) {
		var btn = document.createElement("button");
		btn.type = "button";
		btn.className = "asadal-control";
		if (control.style === "primary") btn.classList.add("asadal-control--primary");
		if (control.selected) btn.classList.add("is-selected");
		btn.textContent = control.unavailable ? (control.label + " · 사용 불가") : control.label;
		btn.dataset.initiallyDisabled = String(control.disabled);
		btn.disabled = control.disabled;
		if (!control.disabled && typeof ctx.sendAction === "function") {
			btn.addEventListener("click", function () {
				if (btn.disabled) return;
				if (view.component === "choice") {
					card.querySelectorAll(".asadal-control").forEach(function (b) {
						b.disabled = true; b.classList.remove("is-selected");
					});
					btn.classList.add("is-selected");
				}
				busy(card, true);
				Promise.resolve(ctx.sendAction({
					type: "ui.action", interaction_id: view.id, control_id: control.id,
					token: control.token, idempotency_key: randomId()
				}, card)).catch(function () {
					busy(card, false);
					if (card._status) card._status.textContent = "처리하지 못했습니다. 다시 시도해 주세요.";
				});
			});
		}
		return btn;
	}

	// ── 기본 렌더러 ──────────────────────────────────────────────
	// choice / confirmation : 버튼 목록
	function renderControls(view, ctx) {
		var card = renderShell(view);
		if (view.controls.length) {
			var wrap = document.createElement("div");
			wrap.className = "asadal-controls";
			view.controls.forEach(function (c) { wrap.appendChild(wireControlButton(view, c, card, ctx)); });
			card.appendChild(wrap);
		}
		return card;
	}

	// notice : 안내만 (버튼 없음)
	function renderNotice(view) { return renderShell(view); }

	// form : 입력 필드 + 제출
	function renderForm(view, ctx) {
		var card = renderShell(view);
		var form = document.createElement("form");
		form.className = "asadal-form";
		form.setAttribute("autocomplete", "off");
		var inputs = {};
		view.fields.forEach(function (field) {
			var label = document.createElement("label");
			label.className = "asadal-field";
			label.textContent = field.label;
			var input = document.createElement("input");
			input.type = field.kind === "password" ? "password" : "text";   // text/email → 일반 텍스트, password 만 마스킹
			input.maxLength = field.maxLength;
			input.value = field.value || "";                                 // 서버 선입력값 복원(비밀번호는 "")
			input.autocomplete = field.kind === "password" ? "new-password" : "off";
			input.className = "asadal-control asadal-field-input";
			input.dataset.initiallyDisabled = String(!view.actionable);
			input.disabled = !view.actionable;
			label.appendChild(input);
			form.appendChild(label);
			inputs[field.id] = input;
		});
		var control = view.controls[0];
		var submit = document.createElement("button");
		submit.type = "submit";
		submit.className = "asadal-control asadal-control--primary";
		submit.textContent = control ? control.label : "제출";
		submit.dataset.initiallyDisabled = String(!control || control.disabled);
		submit.disabled = !control || control.disabled;
		form.appendChild(submit);
		form.addEventListener("submit", function (e) {
			e.preventDefault();
			if (!control || control.disabled || typeof ctx.sendAction !== "function") return;
			var values = {};
			Object.keys(inputs).forEach(function (id) { values[id] = inputs[id].value; });
			busy(card, true);
			Promise.resolve(ctx.sendAction({
				type: "ui.action", interaction_id: view.id, control_id: control.id,
				token: control.token, idempotency_key: randomId(), inputs: values
			}, card)).catch(function () { busy(card, false); });
		});
		card.appendChild(form);
		return card;
	}

	// ── 레지스트리 ──────────────────────────────────────────────
	var byComponent = {
		choice: renderControls,
		confirmation: renderControls,
		notice: renderNotice,
		form: renderForm
	};
	// suwon_passport_party : 인원(신청인) 선택 — 기존 드롭다운 방식 이식
	//   "관계 선택(관계 선택/본인/자녀)" 행을 추가·삭제(최대 4명)하고, 조합이 유효하면 확정 버튼 활성화.
	function renderParticipantEditor(view, ctx) {
		var card = renderShell(view);
		var editor = document.createElement("div");
		editor.className = "asadal-participant-editor";

		// 초기 관계 조합 계산 (선택 이력이 있으면 그 값으로 복원)
		var selected = view.controls.find(function (c) { return c.selected; });
		var relations;
		if (selected && selected.raw) {
			var v = selected.raw.value;
			if (typeof v === "number") {
				relations = ["1001"];
				for (var i = 0; i < v; i++) relations.push("1002");
			} else {
				var n = Number(String(v).split(":")[1]) || 0;
				relations = [];
				for (var j = 0; j < n; j++) relations.push("1002");
			}
		} else {
			relations = view.initialRelations.slice();
		}
		if (!relations.length || relations.length > 4
			|| relations.some(function (r) { return ["", "1001", "1002"].indexOf(r) === -1; })) {
			relations = [""];
		}
		var maxPeople = view.maxPeople || 4;
		if (relations.length > maxPeople) relations = relations.slice(0, maxPeople);

		var inactive = view.controls.length > 0 && view.controls.every(function (c) { return c.disabled; });
		var busyState = false;

		function setBusy(v) {
			busyState = v;
			draw();
			if (card._status) card._status.textContent = v ? "처리 중…" : "";
		}

		function draw() {
			editor.replaceChildren();

			relations.forEach(function (relation, index) {
				var row = document.createElement("div");
				row.className = "asadal-participant-row";

				var label = document.createElement("label");
				label.className = "asadal-field";
				label.textContent = "신청인과 관계";

				var select = document.createElement("select");
				select.className = "asadal-control asadal-participant-select";
				[["", "관계 선택"], ["1001", "본인"], ["1002", "자녀 (만 18세 미만)"]].forEach(function (pair) {
					var option = document.createElement("option");
					option.value = pair[0];
					option.textContent = pair[1];
					// 본인은 한 명만 — 다른 행이 이미 본인이면 비활성
					option.disabled = pair[0] === "1001"
						&& relations.some(function (item, at) { return at !== index && item === "1001"; });
					select.appendChild(option);
				});
				select.value = relation;
				select.disabled = inactive || busyState;
				select.addEventListener("change", function () { relations[index] = select.value; draw(); });
				label.appendChild(select);
				row.appendChild(label);

				if (relation === "1002") addText(row, "asadal-participant-note", "※ 만 18세 미만 자녀만 가능");

				var remove = document.createElement("button");
				remove.type = "button";
				remove.className = "asadal-control asadal-participant-remove";
				remove.textContent = "삭제";
				remove.disabled = inactive || busyState || relations.length === 1;
				remove.addEventListener("click", function () { relations.splice(index, 1); draw(); });
				row.appendChild(remove);

				editor.appendChild(row);
			});

			var add = document.createElement("button");
			add.type = "button";
			add.className = "asadal-control asadal-participant-add";
			add.textContent = "+ 신청인 추가";
			add.disabled = inactive || busyState || relations.length >= maxPeople;
			add.addEventListener("click", function () { if (relations.length < maxPeople) { relations.push("1002"); draw(); } });
			editor.appendChild(add);

			addText(editor, "asadal-participant-total", "총 " + relations.length + "명 / 최대 " + maxPeople + "명");
			if (maxPeople < 4) {
				addText(editor, "asadal-participant-note", "※ 선택하신 시간은 최대 " + maxPeople + "명까지 신청할 수 있습니다");
			}

			var submit = document.createElement("button");
			submit.type = "button";
			submit.className = "asadal-control asadal-control--primary asadal-participant-submit";
			submit.textContent = relations.indexOf("1002") !== -1
				? "자녀 만 18세 미만 확인 · 인원 확정" : "신청 인원 확정";
			var control = participantControl(view.controls, relations);
			submit.disabled = inactive || busyState || !control || control.disabled;
			submit.addEventListener("click", function () {
				if (submit.disabled || typeof ctx.sendAction !== "function") return;
				setBusy(true);
				Promise.resolve(ctx.sendAction({
					type: "ui.action", interaction_id: view.id, control_id: control.id,
					token: control.token, idempotency_key: randomId()
				}, card)).catch(function () {
					setBusy(false);
					if (card._status) card._status.textContent = "처리하지 못했습니다. 다시 시도해 주세요.";
				});
			});
			editor.appendChild(submit);
		}

		draw();
		// 서버가 선택을 거절하면(retryable 오류) ui.js 가 이 카드를 다시 쓸 수 있게 풀어 준다.
		card._setBusy = setBusy;
		card.appendChild(editor);
		return card;
	}

	// suwon_passport_party: 참가자 편집기 메타가 있으면 드롭다운 에디터, 아니면 component 기본 렌더로 위임
	function renderSuwonService(view, ctx, raw) {
		if (view.participantEditor) return renderParticipantEditor(view, ctx);
		var fn = byComponent[view.component] || renderControls;
		return fn(view, ctx, raw);
	}

	// service 별 커스텀(우선). FE 는 registerService() 로 추가/교체 가능.
	var byService = {
		suwon_passport_party: renderSuwonService
	};

	function render(interaction, ctx) {
		var view = presentInteraction(interaction);
		if (!view) return null;
		var fn = byService[view.service] || byComponent[view.component];
		if (!fn) return null;
		try { return fn(view, ctx || {}, interaction); }
		catch (e) { console.error("[AsadalCards] 렌더 실패:", e); return null; }
	}

	global.AsadalCards = {
		render: render,
		register: function (component, fn) { byComponent[component] = fn; },
		registerService: function (service, fn) { byService[service] = fn; },
		presentInteraction: presentInteraction,
		helpers: {
			renderShell: renderShell, busy: busy, addText: addText,
			randomId: randomId, safeHttpsUrl: safeHttpsUrl,
			wireControlButton: wireControlButton
		}
	};
})(window);
