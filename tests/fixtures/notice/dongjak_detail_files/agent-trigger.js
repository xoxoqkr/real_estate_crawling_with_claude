/* ===== 에이전트 모드 트리거 모듈 =====
   · 어디서나 class="agent-btn" 요소를 클릭하면 기존 #agent 버튼과 동일하게 에이전트 모드 진입.
     (Vue 바깥 / jQuery·PHP·v-html 로 나중에 삽입된 HTML 모두 동작 — document 위임)
   · 반드시 chatting 컴포넌트의 toggleAgentMode() 를 거치므로
     passni 가 있으면 window.__agentModeGate(SSO 로그인 게이트)도 그대로 적용된다.
   · 스크립트 호출: AgentTrigger.enter()  /  AgentTrigger.toggle()
   · 옵션: data-agent-action="toggle" → 켜기/끄기 토글 (기본은 진입만)
   · 상태 표시: 에이전트 모드가 켜지면 .agent-btn 에 .selected + aria-pressed="true" 자동 반영
   · 의존: window.vueApp.$refs.chattingRef (popup/index.htm), jQuery 불필요 */
(function () {
	if (window.AgentTrigger) return;   // 중복 로드 방지

	var SELECTOR = '.agent-btn';

	function getChatting() {
		if (typeof getChattingComponent === 'function') return getChattingComponent();
		var app = window.vueApp;
		return (app && app.$refs) ? app.$refs.chattingRef : null;
	}

	// 컴포넌트 마운트 전 클릭 대비: 최대 5초 대기 후 실행
	function withChatting(cb) {
		var c = getChatting();
		if (c) { cb(c); return; }
		var n = 0, id = setInterval(function () {
			c = getChatting();
			if (c) { clearInterval(id); cb(c); }
			else if (++n >= 50) { clearInterval(id); }
		}, 100);
	}

	function enter() {
		withChatting(function (c) {
			if (c.agent !== 'on') return;        // 해당 사이트에서 에이전트 미사용
			if (!c.isAgentMode) c.toggleAgentMode();   // → (passni 있으면) SSO 게이트 경유
		});
	}

	function toggle() {
		withChatting(function (c) {
			if (c.agent !== 'on') return;
			c.toggleAgentMode();
		});
	}

	// ── 클릭 위임 (동적 삽입 요소 포함) ──
	document.addEventListener('click', function (e) {
		var btn = e.target.closest ? e.target.closest(SELECTOR) : null;
		if (!btn) return;
		var c = getChatting();
		// chatting 컴포넌트 내부 버튼은 자체 @click 이 처리 → 중복 실행 방지
		if (c && c.$el && c.$el.contains && c.$el.contains(btn)) return;
		e.preventDefault();
		if (btn.getAttribute('data-agent-action') === 'toggle') toggle(); else enter();
	});

	// ── 상태 표시 동기화 (isAgentMode 변화 → .agent-btn 반영) ──
	function syncState(on) {
		var list = document.querySelectorAll(SELECTOR);
		for (var i = 0; i < list.length; i++) {
			list[i].classList.toggle('selected', !!on);
			list[i].setAttribute('aria-pressed', on ? 'true' : 'false');
		}
	}
	withChatting(function (c) {
		if (typeof c.$watch === 'function') {
			c.$watch('isAgentMode', syncState, { immediate: true });
		}
		// 나중에 삽입된 버튼도 현재 상태로 맞춤
		if (window.MutationObserver) {
			new MutationObserver(function () { syncState(c.isAgentMode); })
				.observe(document.body, { childList: true, subtree: true });
		}
	});

	window.AgentTrigger = { enter: enter, toggle: toggle };
})();
