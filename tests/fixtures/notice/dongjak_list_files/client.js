/**
 * ASADAL 에이전트 API 클라이언트
 *
 * 엔드포인트 (BASE = AsadalAgentConfig.API_BASE):
 *   POST {BASE}/api/sessions
 *        body {user_id, chat_bot_id} → {session_id}
 *   POST {BASE}/api/sessions/{id}/chat
 *        body {message, user_id, chat_bot_id, domain_context, client_action?} → SSE 스트림
 *   POST {BASE}/api/sessions/{id}/interactions/{iid}/refresh
 *
 * SSE 이벤트(type): token | citations.ready | reset_stream | tool_start | tool_info |
 *                   tool_end | thinking | ui.interaction.upsert | done | error
 */
(function (global) {
	"use strict";
	var CFG = global.AsadalAgentConfig;

	function base() { return (CFG.API_BASE || "").replace(/\/$/, ""); }
	function ep(action) { return base() + "?action=" + action; }

	function AsadalAgentClient(chatBotId, userId) {
		this.chatBotId = chatBotId;
		// 기존 페이지의 user_id(mb_id)를 그대로 사용. 못 넘겨받으면 config 폴백.
		this.userId = userId || (CFG.getUserId ? CFG.getUserId() : "");
		this.sessionId = null;
	}

	// 세션 1회 생성 후 재사용
	AsadalAgentClient.prototype.ensureSession = async function () {
		if (this.sessionId) return this.sessionId;
		var res = await fetch(ep("sessions"), {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({ user_id: this.userId, chat_bot_id: this.chatBotId })
		});
		if (!res.ok) throw new Error("세션 생성 실패 (" + res.status + ")");
		var data = await res.json();
		if (!data || typeof data.session_id !== "string") throw new Error("세션 응답 형식 오류");
		this.sessionId = data.session_id;
		return this.sessionId;
	};

	// 채팅 전송 + SSE 수신. callbacks 로 이벤트 전달.
	// opts: { message, clientAction?, callbacks }
	AsadalAgentClient.prototype.chat = async function (opts) {
		opts = opts || {};
		var cb = opts.callbacks || {};
		await this.ensureSession();

		var body = {
			session_id: this.sessionId,
			message: opts.message || "",
			user_id: this.userId,
			chat_bot_id: this.chatBotId,
			domain_id: window.location.hostname,
			user_name: CFG.getUserName ? CFG.getUserName() : "",
			contact_ip: CFG.getContactIp ? CFG.getContactIp() : "",
			device: CFG.getDevice ? CFG.getDevice() : ""
		};
		// PASS-NI 미설치(__PASSNI_ON === false) 시 domain_context 를 보내지 않는다.
		if (global.__PASSNI_ON !== false) body.domain_context = CFG.buildDomainContext();
		if (opts.clientAction) body.client_action = opts.clientAction;

		var res = await fetch(ep("chat"), {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify(body)
		});
		if (!res.ok) {
			var detail = await res.text().catch(function () { return ""; });
			throw new Error("채팅 요청 실패 (" + res.status + ") " + detail);
		}

		var reader = res.body.getReader();
		var decoder = new TextDecoder();
		var buffer = "";
		while (true) {
			var chunk = await reader.read();
			if (chunk.done) break;
			buffer += decoder.decode(chunk.value, { stream: true });
			var lines = buffer.split("\n");
			buffer = lines.pop();   // 미완성 조각은 다음 read 와 합침
			for (var i = 0; i < lines.length; i++) {
				var line = lines[i];
				if (line.indexOf("data: ") !== 0) continue;
				var event;
				try { event = JSON.parse(line.slice(6)); } catch (e) { continue; }
				this._dispatch(event, cb);
			}
		}
	};

	AsadalAgentClient.prototype._dispatch = function (event, cb) {
		switch (event.type) {
			case "token": cb.onToken && cb.onToken(event.content || ""); break;
			case "citations.ready": cb.onCitations && cb.onCitations(event.citations || []); break;
			case "reset_stream": cb.onReset && cb.onReset(); break;
			case "tool_start":
			case "tool_execution_start": cb.onToolStart && cb.onToolStart(event.name); break;
			case "tool_info": cb.onToolInfo && cb.onToolInfo(event.name, event.intent); break;
			case "tool_end": cb.onToolEnd && cb.onToolEnd(event.name); break;
			case "thinking": cb.onThinking && cb.onThinking(); break;
			case "ui.interaction.upsert": cb.onCard && cb.onCard(event.interaction); break;
			case "cited_answer": cb.onCitedAnswer && cb.onCitedAnswer(event); break;
			case "token_usage": cb.onTokenUsage && cb.onTokenUsage(event.tokens || event); break;
			case "done": cb.onDone && cb.onDone(event); break;
			case "error": cb.onError && cb.onError(event); break;
			default: break;
		}
		// 타임아웃 타이머 리셋용: 알 수 없는 이벤트도 포함해서 모든 이벤트에서 호출
		if (cb.onActivity) cb.onActivity(event);
	};

	// 카드 버튼/폼 제출: client_action 을 실어 재전송(다음 카드/답변이 스트림으로 옴)
	AsadalAgentClient.prototype.sendAction = function (clientAction, callbacks) {
		return this.chat({ message: "", clientAction: clientAction, callbacks: callbacks });
	};

	// 만료 카드 "다시 조회"
	AsadalAgentClient.prototype.refreshInteraction = async function (interaction) {
		await this.ensureSession();
		var rbody = {
			session_id: this.sessionId,
			interaction_id: interaction.id,
			user_id: this.userId,
			chat_bot_id: this.chatBotId
		};
		// PASS-NI 미설치(__PASSNI_ON === false) 시 domain_context 를 보내지 않는다.
		if (global.__PASSNI_ON !== false) rbody.domain_context = CFG.buildDomainContext();
		var res = await fetch(ep("refresh"), {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify(rbody)
		});
		if (!res.ok) throw new Error("다시 조회 실패 (" + res.status + ")");
		return res.json();
	};

	global.AsadalAgentClient = AsadalAgentClient;
})(window);
