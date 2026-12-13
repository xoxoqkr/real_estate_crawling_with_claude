/**
 * ASADAL 에이전트 UI 글루
 *
 * 역할: 입력창(팝업 Vue 컴포넌트)에서 넘어온 메시지를, 전용 컨테이너(threadEl)에
 *       순수 DOM 으로 렌더한다. (Vue 가상DOM 과 분리 → 충돌 없음)
 *       - 사용자 말풍선 + 어시스턴트(스트리밍) 말풍선 + 도구상태 + 카드(AsadalCards)
 *       - 카드 버튼/폼 제출 → client_action 재전송 → 새 어시스턴트 응답 스트림
 *
 * 렌더러: popup.js 전역 함수 window.renderAgentContent 를 사용
 * 저장:   onDone 시 'asadal-stream-complete' CustomEvent 를 dispatch → popup.js 가 process_add.php 에 저장
 *
 * 사용(팝업 컴포넌트에서):
 *   AsadalAgentUI.send(messageText, {
 *     chatBotId : this.chat_bot_id,
 *     threadEl  : this.$refs.asadalThread,   // Vue 비관여 정적 컨테이너
 *     scrollEl  : this.$refs.chatbox          // 스크롤 영역
 *   });
 */
(function (global) {
	"use strict";

	var busy = false;
	var client = null;
	var clientBotId = null;
	var clientUserId = null;

	var TOOL_LABEL_MAP = {
		'generate_image': '그림을 그리는 중...',
		'generate_banner': '배너를 만드는 중...',
		'generate_music': '음악을 만드는 중...',
		'web_search': '웹 검색 중...',
		'search_web': '웹 검색 중...',
		'search_knowledge': '지식 검색 중...'
	};

	function toolLabel(name) {
		if (!name) return '';
		var lower = String(name).toLowerCase();
		for (var key in TOOL_LABEL_MAP) {
			if (lower.indexOf(key) !== -1 || key.indexOf(lower) !== -1) return TOOL_LABEL_MAP[key];
		}
		return name + ' 실행 중...';
	}

	function el(tag, cls, text) {
		var e = document.createElement(tag);
		if (cls) e.className = cls;
		if (text != null) e.textContent = text;
		return e;
	}

	function getClient(chatBotId, userId) {
		if (!client || clientBotId !== chatBotId || clientUserId !== userId) {
			client = new global.AsadalAgentClient(chatBotId, userId);
			clientBotId = chatBotId;
			clientUserId = userId;
		}
		return client;
	}

	function scrollDown(scrollEl) {
		if (scrollEl) scrollEl.scrollTop = scrollEl.scrollHeight;
	}

	function appendUser(threadEl, text) {
		var row = el("div", "asadal-msg asadal-user");
		row.appendChild(el("div", "asadal-bubble", text));
		threadEl.appendChild(row);
	}

	// 공유 렌더러 호출 — popup.js 전역 함수
	function renderBubble(bubble, text, citations) {
		if (!global.renderAgentContent) {
			bubble.textContent = text;
			return;
		}
		bubble.innerHTML = global.renderAgentContent(text || "", { citations: citations });
	}

	/**
	 * 어시스턴트 응답 1회(스트림) 렌더
	 * @param {Object} ctx - {threadEl, scrollEl, client, qText}
	 * @param {Function} starter - callbacks 를 인자로 실제 fetch 를 시작하는 함수
	 * @param {HTMLElement} [sourceCard] - 이 스트림을 유발한 카드 (갱신 시 제자리 교체용)
	 * @param {string} [qTextOverride] - 카드 액션/폼 제출 등으로 트리거된 새 스트림에서,
	 *                                   원래 ctx.qText 대신 쓸 사용자 입력 텍스트
	 */
	function runStream(ctx, starter, sourceCard, qTextOverride) {
		var threadEl = ctx.threadEl, scrollEl = ctx.scrollEl;
		var effectiveQ = (typeof qTextOverride === "string" && qTextOverride.trim())
			? qTextOverride.trim() : (ctx.qText || "").trim();

		var row = el("div", "asadal-msg asadal-assistant");
		var status = el("div", "asadal-status");
		var bubble = el("div", "asadal-bubble");
		var cards = el("div", "asadal-cards");
		row.appendChild(status);
		row.appendChild(bubble);
		row.appendChild(cards);
		threadEl.appendChild(row);
		scrollDown(scrollEl);

		var acc = "";
		var appended = 0;   // 이 말풍선에 새로 쌓인 카드 수
		var renderPending = false;
		var citations = null;   // 인용 데이터 (citations.ready 로 수신)
		var lastInteractionBody = "";   // 카드의 body (토큰 없이 카드만 오는 경우 aText fallback 용)
		var currentInteraction = null;  // 최신 interaction (fields 라벨 조회용)

		// 민감 필드 id → 값 마스킹
		var SENSITIVE_FIELD_IDS = {
			name: 1, phone: 1, mobile: 1, cell: 1,
			email: 1, password: 1, pwd: 1, passwd: 1,
			password_confirm: 1, pwd_confirm: 1, pwd2: 1, password2: 1, confirm_password: 1,
			id: 1, user_id: 1, username: 1, login_id: 1,
			account_id: 1, acc_name: 1, account_name: 1,
			birth: 1, birthdate: 1, birthday: 1,
			address: 1, addr: 1, zip: 1, postal: 1,
			ssn: 1, resident: 1, register_no: 1
		};
		function _maskSensitive(fieldId, value) {
			if (!SENSITIVE_FIELD_IDS[String(fieldId).toLowerCase()]) return String(value);
			var s = String(value);
			if (s.length <= 2) return "***";
			return s.charAt(0) + "***" + s.charAt(s.length - 1);
		}
		function _buildFieldLabelMap(interaction) {
			var map = {};
			if (!interaction || !Array.isArray(interaction.fields)) return map;
			interaction.fields.forEach(function (f) {
				if (f && f.id) map[String(f.id)] = f.label || String(f.id);
			});
			return map;
		}

		// 쓰로틀링된 렌더러
		function scheduleRender() {
			if (renderPending) return;
			renderPending = true;
			requestAnimationFrame(function () {
				renderPending = false;
				// renderBubble 이 citations 전달 → HTML 단계에서 <sup> 자동 생성
				// 툴팁 열기는 agent-shared.js 전역 click delegate 가 처리
				renderBubble(bubble, acc, citations);
				scrollDown(scrollEl);
			});
		}

		// 카드 액션 → 새 어시스턴트 응답 스트림으로 이어짐
		var cardCtx = {
			sendAction: function (clientAction, srcCard) {
				var qOverride = "";

				// 1️⃣ 폼 제출(inputs) → 한국어 라벨 + 민감값 마스킹
				if (clientAction && clientAction.inputs && typeof clientAction.inputs === "object") {
					var labelMap = _buildFieldLabelMap(currentInteraction);
					var pairs = [];
					Object.keys(clientAction.inputs).forEach(function (k) {
						var rawV = clientAction.inputs[k];
						if (rawV == null) return;
						var v = String(rawV).trim();
						if (!v) return;
						var label = labelMap[k] || k;
						pairs.push(label + " : " + _maskSensitive(k, v));
					});
					if (pairs.length) qOverride = pairs.join(", ");
				}

				// 2️⃣ choice 카드 클릭 → control_id 로 options 에서 라벨 조회
				if (!qOverride && clientAction && clientAction.control_id && currentInteraction) {
					var opts = Array.isArray(currentInteraction.options) ? currentInteraction.options : [];
					var chosenLabel = "";
					for (var i = 0; i < opts.length; i++) {
						if (String(opts[i].id) === String(clientAction.control_id)) {
							chosenLabel = String(opts[i].label || "");
							break;
						}
					}
					if (chosenLabel) {
						var cat = currentInteraction.title || currentInteraction.service || "";
						qOverride = (cat ? cat + " : " : "") + chosenLabel;
					}
				}

				// 3️⃣ fallback: clientAction.label
				if (!qOverride && clientAction && typeof clientAction.label === "string" && clientAction.label.trim()) {
					qOverride = clientAction.label.trim();
				}

				return runStream(ctx,
					function (cb) { return ctx.client.sendAction(clientAction, cb); },
					srcCard, qOverride);
			},
			refreshInteraction: function (interaction) { return ctx.client.refreshInteraction(interaction); }
		};

		var callbacks = {
			onToken: function (t) {
				acc += t;
				scheduleRender();
			},
			onToolStart: function (name) {
				status.textContent = toolLabel(name);
			},
			onToolInfo: function (name, intent) {
				if (intent) status.textContent = intent;
			},
			onToolEnd: function () {
				status.textContent = "";
			},
			onThinking: function () { status.textContent = "생각 중…"; },
			onReset: function () {
				acc = "";
				bubble.textContent = "";
				citations = null;
				lastInteractionBody = "";
			},
			onCitations: function (cits) {
				if (cits && cits.length) {
					citations = cits;
					// renderBubble 이 citations 포함한 HTML 재생성하게 → scheduleRender 재트리거
					scheduleRender();
				}
			},
			onCard: function (interaction) {
				currentInteraction = interaction;
				if (interaction && typeof interaction.body === "string" && interaction.body.trim()) {
					lastInteractionBody = interaction.body.trim();
				}
				var card = global.AsadalCards.render(interaction, cardCtx);
				if (!card) return;
				if (sourceCard && sourceCard.parentNode
					&& sourceCard.dataset.interactionId === String(interaction.id)) {
					sourceCard.replaceWith(card);
					sourceCard = card;
				} else {
					cards.appendChild(card);
					appended++;
				}
				bubble.textContent = "";  // 카드가 오면 무조건 bubble 비움 (텍스트는 renderBubble이 채움)
				scrollDown(scrollEl);
			},
			onDone: function () {
				// pending 렌더 마무리
				if (renderPending) {
					renderPending = false;
					renderBubble(bubble, acc, citations);
				}
				// onCitations 보다 먼저 done 이 오는 경우 대비 — 여기서도 한번 enhanceCitations
				if (citations && global.enhanceCitations) {
					try { global.enhanceCitations(bubble, citations); } catch (e) {}
				}
				if (!acc) bubble.textContent = "";
				status.textContent = "";
				if (!acc && appended === 0 && row.parentNode) row.remove();
				scrollDown(scrollEl);

				// Vue loading div 초기화 ("답변 내용을 작성하고 있습니다" 숨김)
				if (global.resetAgentToolLoading) global.resetAgentToolLoading();

				// === 대화기록 저장 이벤트 dispatch ===
				var qText = effectiveQ;
				// 토큰 없이 카드만 온 경우 → interaction.body 를 aText 로 사용
				var aText = (acc && acc.trim()) ? acc.trim() : lastInteractionBody;
				console.log("[AsadalAgentUI] onDone → dispatch asadal-stream-complete", { q: qText, a: aText });
				if (qText || aText) {
					try {
						document.dispatchEvent(new CustomEvent('asadal-stream-complete', {
							detail: { q: qText, a: aText }
						}));
					} catch (e) { console.error("[AsadalAgentUI] dispatch error:", e); }
				}
			},
			onError: function (ev) {
				if (ev && ev.code === "expired" && ev.message) {
					// 카드 만료: 서버의 안내 문구를 일반 답변처럼 그린다(⭮ → 아이콘, 줄바꿈 처리).
					renderBubble(bubble, ev.message);
				} else if (ev && ev.retryable === true && ev.message && sourceCard) {
					// 카드 선택을 서버가 거절했지만 카드는 그대로 유효(예: "최대 2명까지"):
					// 안내를 일반 답변처럼 보여 주고, 그 카드를 안내 아래로 옮겨 다시 선택할 수 있게 푼다.
					renderBubble(bubble, ev.message);
					if (typeof sourceCard._setBusy === "function") sourceCard._setBusy(false);
					else if (global.AsadalCards) global.AsadalCards.helpers.busy(sourceCard, false);
					cards.appendChild(sourceCard);
					scrollDown(scrollEl);
				} else {
					bubble.textContent = "오류: " + ((ev && ev.message) || "알 수 없는 오류");
				}
				status.textContent = "";
			}
		};

		return Promise.resolve()
			.then(function () { return starter(callbacks); })
			.catch(function (err) { bubble.textContent = "오류: " + ((err && err.message) || err); });
	}

	function send(message, options) {
		options = options || {};
		var threadEl = options.threadEl, scrollEl = options.scrollEl,
			chatBotId = options.chatBotId, userId = options.userId;

		if (!threadEl) { console.error("[AsadalAgentUI] threadEl 이 없습니다."); return; }
		if (!global.AsadalAgentConfig || !global.AsadalAgentClient || !global.AsadalCards) {
			console.error("[AsadalAgentUI] 모듈(config/client/cards)이 로드되지 않았습니다.");
			return;
		}
		if (busy) return;
		busy = true;

		// Vue 로딩 div 숨김 (에이전트 모드에서는 AsadalAgentUI 가 별도 렌더링하므로)
		var vueInst = global.__chattingVueInstance;
		if (vueInst) {
			vueInst.currentLoadingDiv = 0;
			vueInst.loadingChat = false;
			if (vueInst.loadingChatTimer) {
				clearTimeout(vueInst.loadingChatTimer);
				vueInst.loadingChatTimer = null;
			}
		}

		var c = getClient(chatBotId, userId);
		appendUser(threadEl, message);
		scrollDown(scrollEl);

		var ctx = { threadEl: threadEl, scrollEl: scrollEl, client: c, qText: message };
		runStream(ctx, function (cb) { return c.chat({ message: message, callbacks: cb }); })
			.then(function () { busy = false; }, function () { busy = false; });
	}

	global.AsadalAgentUI = { send: send };
})(window);
