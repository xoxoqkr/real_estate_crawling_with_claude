/* global search_web, TOAST_DURATION */
(function () {
	const VOICE_WEBRTC_MODEL = 'gpt-realtime-2.1';

	// === 음성 선택 설정 저장소 (기획서 V1.1) =========================
	// 유효값 = 사용자 선택(localStorage) > 관리자 초기값(조회 API) > 코드 기본.
	// 저장 키는 봇 단위 — AI 모델 설정(get_ai_model.php)과 같은 단위다.
	const VOICE_DEFAULT_NAME = 'cedar';
	const VOICE_MODELS = [
		{ id: 'gpt-realtime-2.1',      name: '오픈AI GPT 리얼타임 2.1 음성' },
		{ id: 'gpt-realtime-2.1-mini', name: '오픈AI GPT 리얼타임 2.1-mini 음성' },
		{ id: 'gpt-realtime-2',        name: '오픈AI GPT 리얼타임 2.0 음성' },
		{ id: 'gpt-realtime-1.5',      name: '오픈AI GPT 리얼타임 1.5 음성' }
	];
	const VOICE_NAMES = [
		{ id: 'cedar',   name: '시더' },   { id: 'echo',    name: '에코' },
		{ id: 'marin',   name: '마린' },   { id: 'ash',     name: '애시' },
		{ id: 'sage',    name: '세이지' }, { id: 'alloy',   name: '알로이' },
		{ id: 'shimmer', name: '시머' },   { id: 'verse',   name: '버스' },
		{ id: 'ballad',  name: '발라드' }, { id: 'coral',   name: '코랄' }
	];
	const _modelIds = new Set(VOICE_MODELS.map(m => m.id));
	const _voiceIds = new Set(VOICE_NAMES.map(v => v.id));

	const VoiceSettings = {
		MODELS: VOICE_MODELS,
		VOICES: VOICE_NAMES,
		_storageKey: '',
		_admin: { model: '', voice: '' },
		_user: { model: '', voice: '' },

		loadFor(dbName, chatBotId) {
			this._storageKey = `voice_settings:${dbName || ''}:${chatBotId || ''}`;
			try {
				const raw = window.localStorage.getItem(this._storageKey);
				const parsed = raw ? JSON.parse(raw) : {};
				// 화이트리스트 밖 저장값(구버전 잔재)은 버린다 — 422 방지
				this._user.model = _modelIds.has(parsed.model) ? parsed.model : '';
				this._user.voice = _voiceIds.has(parsed.voice) ? parsed.voice : '';
			} catch (_e) {
				this._user = { model: '', voice: '' };
			}
		},

		setAdminDefaults(config) {
			const model = config && config.voice_model;
			const voice = config && config.voice_name;
			this._admin.model = _modelIds.has(model) ? model : '';
			this._admin.voice = _voiceIds.has(voice) ? voice : '';
		},

		_persist() {
			try {
				window.localStorage.setItem(this._storageKey, JSON.stringify(this._user));
			} catch (_e) { /* 시크릿 모드 등 저장 불가 환경 — 세션 내에서만 유지 */ }
		},

		setModel(id) {
			if (!_modelIds.has(id)) return;
			this._user.model = id;
			this._persist();
		},

		setVoice(id) {
			if (!_voiceIds.has(id)) return;
			this._user.voice = id;
			this._persist();
		},

		get() {
			return {
				model: this._user.model || this._admin.model || VOICE_WEBRTC_MODEL,
				voice: this._user.voice || this._admin.voice || VOICE_DEFAULT_NAME
			};
		}
	};
	window.VoiceSettings = VoiceSettings;

	function toBooleanWebSearch(value) {
		return typeof value === 'string' ? value.toLowerCase() === 'on' : value === true;
	}

	function configureVoiceRuntime(options) {
		const config = options || {};
		const useRag = typeof config.useRag === 'boolean' ? config.useRag : true;
		const useWebSearch = typeof config.useWebSearch === 'boolean'
			? config.useWebSearch
			: toBooleanWebSearch(config.searchWebValue);

		VoiceSettings.loadFor(config.dbName, config.chatBotId);
		const effective = VoiceSettings.get();

		window.RAG_RT_CONFIG = {
			...(window.RAG_RT_CONFIG || {}),
			apiBaseUrl: config.apiBaseUrl,
			mode: 'conversation',
			webrtcModel: config.webrtcModel || effective.model,
			model: config.webrtcModel || effective.model,
			voice: effective.voice,
			rag_db: config.dbName,
			rag_chat_id: config.chatBotId,
			use_rag: useRag,
			use_web_search: useWebSearch,
			metadata: {
				...((window.RAG_RT_CONFIG && window.RAG_RT_CONFIG.metadata) || {}),
				source: config.source,
				use_rag: useRag
			}
		};

		window.VOICE_RUNTIME_CONFIG = {
			...(window.VOICE_RUNTIME_CONFIG || {}),
			mode: 'webrtc',
			allowSttFallback: false
		};

		window.useWebRTCVoice = window.VOICE_RUNTIME_CONFIG.mode === 'webrtc';
	}

	function registerVoicePlugin(app, options) {
		if (!window.VoiceInputPlugin) {
			return false;
		}

		const config = options || {};
		const runtimeConfig = window.RAG_RT_CONFIG || {};
		const runtimeVoiceMode = (window.VOICE_RUNTIME_CONFIG && window.VOICE_RUNTIME_CONFIG.mode) || 'webrtc';
		const resolvedVoiceModel = runtimeConfig.webrtcModel || runtimeConfig.model || VOICE_WEBRTC_MODEL;
		const useWebSearch = typeof runtimeConfig.use_web_search === 'boolean'
			? runtimeConfig.use_web_search
			: toBooleanWebSearch(config.searchWebValue || (typeof search_web !== 'undefined' ? search_web : false));
		const useRag = typeof runtimeConfig.use_rag === 'boolean' ? runtimeConfig.use_rag : true;

		app.use(window.VoiceInputPlugin, {
			mode: runtimeVoiceMode,
			sttApiUrl: config.sttApiUrl,
			webrtcApiUrl: config.webrtcApiUrl,
			webrtcModel: resolvedVoiceModel,
			webrtcVoice: runtimeConfig.voice || '',
			model: resolvedVoiceModel,
			ragDb: runtimeConfig.rag_db || runtimeConfig.db_name || config.dbName,
			ragChatId: runtimeConfig.rag_chat_id || runtimeConfig.chat_bot_id || config.chatBotId,
			useRag,
			use_rag: useRag,
			useWebSearch,
			webrtcMetadata: {
				...(runtimeConfig.metadata || {}),
				use_rag: useRag
			},
			autoSend: true,
			showTempMessage: false,
			autoThemeSync: true,
			watchSettings: false,
			...(config.containerSelector ? { containerSelector: config.containerSelector } : {}),
			...(config.themeColorSelector ? { themeColorSelector: config.themeColorSelector } : {}),
			getModeFromSettings: () => runtimeVoiceMode,
			onAudioStream: () => {},
			onError: (error) => {
				const errorMessage = error?.message || error || '음성 기능에서 오류가 발생했습니다.';
				// onVoiceError가 제공된 경우: 호출자가 에러 UI를 처리하므로 내부 토스트 표시 안함
				if (typeof config.onVoiceError === 'function') {
					config.onVoiceError(errorMessage);
				} else {
					// onVoiceError가 없는 경우: 런타임이 직접 토스트 표시
					if (window.toast) {
						const duration = window.TOAST_DURATION?.ERROR || (typeof TOAST_DURATION !== 'undefined' ? TOAST_DURATION.ERROR : 5000);
						window.toast.show(errorMessage, 'error', duration);
					} else {
						console.error('Voice 오류:', errorMessage);
					}
				}
			}
		});

		return true;
	}

	function waitForVoicePlugin(maxAttempts = 20, intervalMs = 100) {
		return new Promise(resolve => {
			if (window.VoiceInputPlugin) {
				resolve(true);
				return;
			}

			let attempts = 0;
			const intervalId = setInterval(() => {
				attempts += 1;
				if (window.VoiceInputPlugin) {
					clearInterval(intervalId);
					resolve(true);
				} else if (attempts >= maxAttempts) {
					clearInterval(intervalId);
					resolve(false);
				}
			}, intervalMs);
		});
	}

	window.VOICE_WEBRTC_MODEL = VOICE_WEBRTC_MODEL;
	window.configureVoiceRuntime = configureVoiceRuntime;
	window.registerVoicePluginRuntime = registerVoicePlugin;
	window.waitForVoicePluginRuntime = waitForVoicePlugin;
})();
