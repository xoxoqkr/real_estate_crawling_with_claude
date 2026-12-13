/**
 * ASADAL 에이전트 테스트 설정 (전부 하드코딩 — 테스트 전용)
 *
 * ⚠️ 프로덕션 전환 시: 이 파일의 상수/함수만 교체하거나, 서버에서 값을 주입하도록 바꾸면 됩니다.
 *    나머지 모듈(cards/client/ui)은 이 설정만 참조합니다.
 *
 * 참고: user_key 는 채팅 팝업 로드시 CHAT_TEST 배너 스크립트가
 *       localStorage['user_key'] 와 window.__TEST_USER_KEY 에 저장한 값을 재사용합니다.
 */
(function (global) {
	"use strict";

	// 에이전트 API 베이스 (기존 aipro 에이전트와 같은 오리진 → CORS 추가설정 불필요)
	var API_BASE = "/ai/proxy/agent.php";

	// user_id — 기존 채팅 페이지에서 쓰던 값(전역 mb_id / user_id)을 그대로 사용.
	//   · popup.js 가 send() 호출 시 명시적으로 넘겨주고, 못 넘길 때만 아래 getUserId() 폴백.
	//   · user_key 와는 별개 값이다.
	var USER_ID_FALLBACK = "unknown";   // 전역을 전혀 못 찾을 때만 사용

	function getUserId() {
		try { if (typeof user_id !== "undefined" && user_id) return String(user_id); } catch (e) {}
		try { if (typeof mb_id !== "undefined" && mb_id) return String(mb_id); } catch (e) {}
		if (global.user_id) return String(global.user_id);
		if (global.mb_id) return String(global.mb_id);
		return USER_ID_FALLBACK;
	}

	// PASS-NI SSO 로그인으로 주입된 실제 사용자 정보.
	//   · popup/index.htm 이 PHP 세션($_SESSION["user_data"])에서 꺼내 window.__SSO_USER 로 주입한다.
	//   · 있으면 로그인 사용자 값으로 domain_context 를 채우고, 없으면 아래 테스트값으로 폴백한다.
	function getSsoUser() {
		var u = global.__SSO_USER;
		return (u && typeof u === "object") ? u : null;
	}

	function getUserKey() {
		var sso = getSsoUser();
		if (sso && sso.user_key) return String(sso.user_key).trim();
		try {
			return (global.__TEST_USER_KEY || localStorage.getItem("user_key") || "").trim();
		} catch (e) {
			return global.__TEST_USER_KEY || "";
		}
	}

	// asadal API 의 domain_context 규격
	// (interactions.js / index.html 의 suwon_passport_reservation 스키마를 그대로 따름)
	//   · SSO 로그인 사용자가 있으면 그 값으로 채운다.
	//   · 없으면 "없는 대로" — 빈 값으로 두고 is_login 도 false 로 둔다(하드코딩 폴백 없음).
	function buildDomainContext() {
		var sso = getSsoUser();
		return {
			suwon_passport_reservation: {
				data: {
					user_name: (sso && sso.user_name) ? String(sso.user_name) : "",
					user_tel: (sso && sso.user_tel) ? String(sso.user_tel) : "",
					user_birthday: (sso && sso.user_birthday) ? String(sso.user_birthday) : "",
					user_key: (sso && sso.user_key) ? String(sso.user_key).trim() : "",
					user_id: (sso && sso.user_id) ? String(sso.user_id) : "",
					is_login: !!sso
				}
			}
		};
	}

	global.AsadalAgentConfig = {
		API_BASE: API_BASE,
		getUserId: getUserId,
		getUserName: function () {
			try { if (typeof mb_name !== "undefined" && mb_name) return String(mb_name); } catch (e) {}
			try { if (typeof user_name !== "undefined" && user_name) return String(user_name); } catch (e) {}
			if (global.mb_name) return String(global.mb_name);
			if (global.user_name) return String(global.user_name);
			return "";
		},
		getContactIp: function () {
			try { if (typeof contact_ip !== "undefined" && contact_ip) return String(contact_ip); } catch (e) {}
			if (global.contact_ip) return String(global.contact_ip);
			return "";
		},
		getDevice: function () {
			try { if (typeof device !== "undefined" && device) return String(device); } catch (e) {}
			if (global.device) return String(global.device);
			try { return (global.navigator && global.navigator.userAgent) ? String(global.navigator.userAgent) : ""; } catch (e) { return ""; }
		},
		getUserKey: getUserKey,
		buildDomainContext: buildDomainContext
	};
})(window);
