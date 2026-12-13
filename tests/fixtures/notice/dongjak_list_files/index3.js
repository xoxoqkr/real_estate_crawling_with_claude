const Chatting = {
    template: `
<div :class="['chat-container chat-bot-box big', { talk: hasAskedQuestion }]" :style="theme.end_background_color">
	<div v-show="if_config.head" class="tp" :style="theme.begin_background_color">
		<div class="photo">
			<a :href="chat_hp_url" target="_blank" rel="noopener noreferrer" :title="!chat_hp_url || chat_hp_url === '#' ? '현재 채팅창 새 창으로 열림' : '새 창으로 열림'"><img :src="chat_window_logo || '/ai/default.png'" :alt="chat_window_logo_alt">
				<strong id="syncedName" :style="[theme.header_title_font_family, theme.header_title_font_size, theme.header_title_color]"><em>{{ chat_name }}</em> <i :style="[theme.header_desc_font_family, theme.header_desc_font_size, theme.header_desc_color]">{{ chat_desc }}</i></strong>
			</a>
		</div>

		<div class="baBar barTop">
			<button v-if="chatFontSize === 'on' && isAuth" id="tT" @click="toggleFontPanel" title="글자 크기">
				<svg t="1774319504982" class="icon" viewBox="0 0 1024 1024" version="1.1" xmlns="http://www.w3.org/2000/svg" p-id="5480" width="24" height="24"><path d="M0.56 438.936001h437.888535v146.127998H292.488354V1023.44H146.520181V585.063999H0.56V438.936001z m1021.737251-292.248003H735.235569V1023.44H579.57401V146.687998H292.512327V0.56h729.808898l-0.023974 146.127998z" p-id="5481" :fill="chatIconColor"></path></svg>
			</button>
			<div class="font-size-controls font-position" v-show="menuOptions.fontPanelVisible">
				<input type="range" class="fontSizeRange" min="12" max="24" v-model="currentFontSize" @input="updateFontSize">
				<span class="fontSizeValue">{{currentFontSize}}px</span>
				<div class="preset-buttons">
					<button @click="adjustFontSize('decrease')" style="display: none;" title="작게">작게</button>
					<strong><button @click="adjustFontSize('l1')" class="lever l1" title="아주 작은 글자"><span style="font-size:7px;">가</span></button></strong>
					<strong><button @click="adjustFontSize('l2')" class="lever l2" title="작은 글자"><span style="font-size:10px;">가</span></button></strong>
					<strong><button @click="adjustFontSize('l3')" class="lever l3" title="보통 글자"><span style="font-size:12px;">가</span></button></strong>
					<strong><button @click="adjustFontSize('l4')" class="lever l4" title="큰 글자"><span style="font-size:14px;">가</span></button></strong>
					<strong><button @click="adjustFontSize('l5')" class="lever l5" title="아주 큰 글자"><span style="font-size:16px;">가</span></button></strong>
					<button @click="adjustFontSize('increase')" style="display: none;" title="크게">크게</button>
				</div>
			</div>
			<button v-if="refresh === 'on'" id="refresh" title="새로 고침" @click="reloadPage">
				<svg t="1774319608233" class="icon" viewBox="0 0 1024 1024" version="1.1" xmlns="http://www.w3.org/2000/svg" p-id="7586" width="24" height="24"><path d="M962.074 490.554L647.271 355.638l125.831-89.881c-65.56-69.108-157.968-112.493-260.747-112.493-174.244 0-319.503 123.884-352.634 288.369l-83.949-34.777C123.56 209.825 300.628 63.32 512.355 63.32c132.973 0 252.063 58.09 334.393 149.833l115.326-82.375v359.776z m-710.47 269.773c65.556 69.108 157.973 112.488 260.752 112.488 174.918 0 320.546-124.873 352.931-290.307l83.868 35.874c-47.481 197.458-224.77 344.377-436.799 344.377-132.973 0-252.068-58.086-334.398-149.828l-115.322 82.37V535.525L377.44 670.441l-125.836 89.886z" :fill="chatIconColor" p-id="7587"></path></svg>
			</button>
			<button v-if="aiSummary === 'on'" id="aiSummary" title="AI 요약" @click="generateSummary" ref="aiSummary">
					<svg xmlns="http://www.w3.org/2000/svg" class="icon" viewBox="0 0 16 16" width="24" height="24">
						<path d="M14 1a1 1 0 0 1 1 1v8a1 1 0 0 1-1 1H4.414A2 2 0 0 0 3 11.586l-2 2V2a1 1 0 0 1 1-1zM2 0a2 2 0 0 0-2 2v12.793a.5.5 0 0 0 .854.353l2.853-2.853A1 1 0 0 1 4.414 12H14a2 2 0 0 0 2-2V2a2 2 0 0 0-2-2z" :fill="chatIconColor"/>
						<path d="M3 3.5a.5.5 0 0 1 .5-.5h9a.5.5 0 0 1 0 1h-9a.5.5 0 0 1-.5-.5M3 6a.5.5 0 0 1 .5-.5h9a.5.5 0 0 1 0 1h-9A.5.5 0 0 1 3 6m0 2.5a.5.5 0 0 1 .5-.5h5a.5.5 0 0 1 0 1h-5a.5.5 0 0 1-.5-.5" :fill="chatIconColor"/>
					</svg>
				</button>
			<button v-if="chatHistory === 'on'" id="history" title="히스토리" @click="getHistory">
				<svg t="1774319746722" class="icon" viewBox="0 0 1024 1024" version="1.1" xmlns="http://www.w3.org/2000/svg" p-id="9656" width="24" height="24"><path d="M512 959.7C265.2 959.7 64.3 758.9 64.3 512S265.2 64.3 512 64.3 959.7 265.1 959.7 512 758.8 959.7 512 959.7z m0-833.6c-212.8 0-385.9 173.1-385.9 385.9S299.2 897.9 512 897.9 897.9 724.8 897.9 512 724.8 126.1 512 126.1z" p-id="9657" :fill="chatIconColor"></path><path d="M774.4 589.2H434.8V265h61.8v262.4h277.8z" p-id="9658" :fill="chatIconColor"></path></svg>
			</button>
			<button v-if="study === 'on'" id="study" title="학습관리" @click="toStudy">
				<svg t="1775010415485" class="icon" viewBox="0 0 1024 1024" version="1.1" xmlns="http://www.w3.org/2000/svg" p-id="1733" width="24" height="24"><path d="M800 64l-192 0c-52.48 0-98.56 25.6-128 65.28C450.56 89.6 404.48 64 352 64l-192 0C106.88 64 64 106.88 64 160l0 512C64 725.12 106.88 768 160 768l192 0C405.12 768 448 810.88 448 864 448 881.92 462.08 896 480 896 497.92 896 512 881.92 512 864 512 810.88 554.88 768 608 768l192 0c53.12 0 96-42.88 96-96l0-512C896 106.88 853.12 64 800 64zM448 736C421.12 716.16 387.84 704 352 704l-192 0C142.08 704 128 689.92 128 672l0-512C128 142.08 142.08 128 160 128l192 0C405.12 128 448 170.88 448 224L448 736zM832 672c0 17.92-14.08 32-32 32l-192 0c-35.84 0-69.12 12.16-96 32l0-512C512 170.88 554.88 128 608 128l192 0C817.92 128 832 142.08 832 160L832 672z" p-id="1734" :fill="chatIconColor"></path></svg>
			</button>
			<button v-if="sysConfig.config === 'on'" id="tools" title="환경설정" @click="toggleMenu($event)">
				<svg t="1774319975035" class="icon" viewBox="0 0 1024 1024" version="1.1" xmlns="http://www.w3.org/2000/svg" p-id="12483" width="24" height="24"><path d="M645.5296 932.62336h-0.01024c-16.19968 0-31.9488-6.70208-42.12224-17.92512-13.86496-15.20128-57.7792-54.72256-93.73184-54.72256-35.70176 0-80.29696 39.75168-93.1072 53.67296-10.14784 11.02848-25.78944 17.61792-41.84064 17.61792-7.63904 0-14.85824-1.46944-21.44256-4.36224l-1.14688-0.50688-109.27616-61.1072-1.08032-0.75776c-19.89632-13.93152-27.45856-41.1648-17.60768-63.35488 0.0768-0.17408 10.07616-23.24992 10.07616-44.29824 0-63.86688-51.95264-115.82464-115.83488-115.82464h-3.8656l-0.71168 0.01024c-18.28864 0-33.18784-16.256-37.94944-41.41568-0.37376-1.99168-9.3184-49.69984-9.3184-87.29088 0-37.59104 8.94464-85.2992 9.3184-87.31648 4.81792-25.472 20.03968-41.83552 38.66112-41.38496h3.8656c63.87712 0 115.83488-51.968 115.83488-115.84 0-21.03296-9.98912-44.11904-10.09664-44.3392-9.84576-22.17984-2.2272-49.40288 17.74592-63.28832l1.13152-0.78336 115.32288-63.34976 1.19808-0.50688c6.49216-2.76992 13.60896-4.1728 21.14048-4.1728 16.01536 0 31.67744 6.44096 41.92256 17.23904 13.64992 14.28992 56.79616 51.456 91.7248 51.456 34.57536 0 77.45536-36.43392 91.06944-50.47296 10.17856-10.5728 25.74848-16.90624 41.6-16.90624 7.69024 0 14.93504 1.45408 21.5296 4.3264l1.16736 0.50688 111.3856 61.88544 1.1008 0.76288c19.92704 13.91104 27.50464 41.14432 17.65888 63.35488-0.08704 0.16384-10.08128 23.25504-10.08128 44.29312 0 63.872 51.95264 115.84 115.82464 115.84h3.87584c18.59072-0.42496 33.82784 15.90784 38.65088 41.38496 0.37888 2.01216 9.32864 49.72032 9.32864 87.31136 0 37.5808-8.94976 85.2992-9.32864 87.30112-4.81792 25.48224-20.06016 41.7792-38.65088 41.40544h-3.87584c-63.872 0-115.82464 51.95776-115.82464 115.82464 0 21.0432 9.99424 44.11392 10.09664 44.34944 9.8304 22.14912 2.24256 49.38752-17.70496 63.28832l-1.12128 0.77312-113.25952 62.60224-1.1776 0.50688c-6.48192 2.80064-13.57312 4.21376-21.06368 4.21376z m-3.44064-53.36576c0.51712 0.33792 1.94048 0.90112 3.44064 0.90112l0.16896-0.00512 105.8304-58.48576c-2.55488-5.9392-14.24384-34.72896-14.24384-64.768 0-89.84064 70.76352-163.47136 159.47776-168.06912 1.26976-7.05024 8.20224-46.70976 8.20224-76.47232 0-29.75744-6.93248-69.4016-8.20224-76.47232-88.71424-4.60288-159.47776-78.22848-159.47776-168.06912 0-30.08 11.71456-58.91072 14.25408-64.79872l-104.10496-57.84064c-0.11264-0.00512-0.27136-0.01536-0.4352-0.01536-1.77152 0-3.4304 0.64-3.97312 1.01376-1.75616 1.79712-16.8448 17.09568-38.51264 32.34816-32.09216 22.5792-62.42816 34.0224-90.17856 34.0224-28.032 0-58.624-11.6736-90.91072-34.69824-21.79584-15.54432-36.97152-31.13472-38.71232-32.96256-0.55808-0.37888-2.23232-1.03936-4.02432-1.03936l-0.37888 0.01024-107.8272 59.22304c2.58048 6.01088 14.22848 34.74944 14.22848 64.73728 0 89.84064-70.75328 163.46624-159.47264 168.07424-1.28 7.05536-8.21248 46.70976-8.21248 76.47232 0 29.75232 6.93248 69.39136 8.21248 76.47232 88.71936 4.59776 159.47264 78.21824 159.47264 168.05888 0 30.14656-11.76064 59.0336-14.26944 64.8448l102.05696 57.06752a7.1168 7.1168 0 0 0 3.63008-0.8704c1.90976-2.048 17.15712-18.18112 39.1168-34.26816 32.72192-23.9872 63.8208-36.1472 92.42624-36.1472 28.88192 0 60.22144 12.3904 93.1328 36.82816 22.08256 16.39936 37.39648 32.83968 39.28576 34.90816z" :fill="chatIconColor" p-id="12484"></path><path d="M510.03904 666.03008c-85.05344 0-154.25024-69.20192-154.25024-154.25536 0-85.05344 69.1968-154.25024 154.25024-154.25024 85.0688 0 154.26048 69.1968 154.26048 154.25024s-69.19168 154.25536-154.26048 154.25536z m0-256.04608c-56.12032 0-101.7856 45.66528-101.7856 101.7856 0 56.12544 45.66016 101.7856 101.7856 101.7856 56.13568 0 101.80096-45.66016 101.80096-101.7856 0-56.12032-45.66528-101.7856-101.80096-101.7856z" :fill="chatIconColor" p-id="12485"></path></svg>
			</button>
			<ul 
			v-if="sysConfig.sys_font_size === 'on' || sysConfig.sys_ai_model === 'on' || sysConfig.sys_search_range === 'on' || sysConfig.sys_expand === 'on' || sysConfig.sys_theme === 'on' ||
			sysConfig.sys_answer_instruction === 'on' || sysConfig.sys_download_chat === 'on' || sysConfig.sys_vioce === 'on' "
			class="tools-depth1" v-show="menuOptions.isMenuOpen"
			>
				<li v-if="sysConfig.sys_font_size === 'on'" @mouseenter="showSubmenu(0, $event)" @mouseleave="hideSubmenu()" @focusin="showSubmenu(0, $event)" @focusout="hideSubmenu">
					<button type="button" class="submenu-trigger" :aria-expanded="menuOptions.activeSubmenu === 0" aria-controls="fontSizePanel">글자 크기 설정</button>
					<div id="fontSizePanel" class="font-size-controls" v-show="menuOptions.activeSubmenu === 0" role="group" aria-label="글자 크기 설정">
						<label for="fontSizeRange" class="sr-only">글자 크기</label>
						<input id="fontSizeRange" type="range" class="fontSizeRange" min="12" max="24" v-model="currentFontSize" @input="updateFontSize" :aria-valuemin="12" :aria-valuemax="24" :aria-valuenow="Number(currentFontSize)" :aria-valuetext="currentFontSize + '픽셀'" aria-label="글자 크기">
						<span class="fontSizeValue" aria-live="polite">{{ currentFontSize }}px</span>
						<div class="preset-buttons" role="group" aria-label="글자 크기 선택">
							<button type="button" @click="adjustFontSize('l1')" class="lever l1" :aria-pressed="currentFontSize == 12" aria-label="아주 작은 글자"><span aria-hidden="true" style="font-size:7px;">가</span></button>
							<button type="button" @click="adjustFontSize('l2')" class="lever l2" :aria-pressed="currentFontSize == 14" aria-label="작은 글자"><span aria-hidden="true" style="font-size:10px;">가</span></button>
							<button type="button" @click="adjustFontSize('l3')" class="lever l3" :aria-pressed="currentFontSize == 16" aria-label="보통 글자"><span aria-hidden="true" style="font-size:12px;">가</span></button>
							<button type="button" @click="adjustFontSize('l4')" class="lever l4" :aria-pressed="currentFontSize == 20" aria-label="큰 글자"><span aria-hidden="true" style="font-size:14px;">가</span></button>
							<button type="button" @click="adjustFontSize('l5')" class="lever l5" :aria-pressed="currentFontSize == 24" aria-label="아주 큰 글자"><span aria-hidden="true" style="font-size:16px;">가</span></button>
						</div>
					</div>
				</li>
				<li v-if="sysConfig.sys_ai_model === 'on'" @mouseenter="showSubmenu(4, $event)" @mouseleave="hideSubmenu()" @focusin="showSubmenu(4, $event)" @focusout="hideSubmenu">
					<button type="button" class="submenu-trigger" :aria-expanded="menuOptions.activeSubmenu === 4" aria-controls="aiModelPanel">AI 모델 설정</button>
					<ul id="aiModelPanel" class="tools-depth2 aiModel" v-show="menuOptions.activeSubmenu === 4" role="group" aria-label="AI 모델 설정" @keydown="handleSettingsRadioKeydown">
						<li v-for="itemModel in modelList" :key="itemModel.model">
							<input type="radio" :id="'itemModel-' + itemModel.model" :value="itemModel.model" v-model="model.model"
							@change="selectModel(itemModel)" name="aiModelPanel-radio">
							<label :for="'itemModel-' + itemModel.model"><img loading="lazy" :src="itemModel.image" alt="">{{ itemModel.model_name }}</label>
							<span v-if="model.model === itemModel.model" class="hidden">선택됨</span>
						</li>
					</ul>
				</li>
				<li v-if="sysConfig.sys_search_range === 'on'" @mouseenter="showSubmenu(3, $event)" @mouseleave="hideSubmenu()" @focusin="showSubmenu(3, $event)" @focusout="hideSubmenu">
					<button type="button" class="submenu-trigger" :aria-expanded="menuOptions.activeSubmenu === 3" aria-controls="searchRangePanel">검색 범위 설정</button>
					<ul id="searchRangePanel" class="tools-depth2 aiBotselect" v-show="menuOptions.activeSubmenu === 3" role="group" aria-label="검색 범위 설정">
						<li v-for="itembot in botList" :key="itembot.bot">
							<input type="checkbox" :id="itembot.bot" v-model="itembot.type" true-value="Y" false-value="N">
							<label :for="itembot.bot">{{ itembot.bot_name }}</label>
						</li>
					</ul>
				</li>
				<li v-if="sysConfig.sys_expand === 'on'" @mouseenter="showSubmenu(5, $event)" @mouseleave="hideSubmenu()" @focusin="showSubmenu(5, $event)" @focusout="hideSubmenu">
					<button type="button" class="submenu-trigger" :aria-expanded="menuOptions.activeSubmenu === 5" aria-controls="expandPanel">펼침 설정</button>
					<ul id="expandPanel" class="tools-depth2 expandSetting" v-show="menuOptions.activeSubmenu === 5" role="group" aria-label="펼침 설정">
						<li class="expand-section">
							<h4>채팅창 펼침</h4>
							<div class="expand-radio-group">
								<label>
									<input type="radio" name="expandUse" value="on" v-model="pendingExpandUse">
									<span>사용</span>
								</label>
								<label>
									<input type="radio" name="expandUse" value="off" v-model="pendingExpandUse">
									<span>미사용</span>
								</label>
							</div>
						</li>
						<li class="border-section border-disabled">
							<h4>테두리</h4>
							<div class="border-radio-group">
								<label class="disabled">
									<input type="radio" name="borderType" value="color" v-model="pendingBorderType" disabled>
									<span>색상</span>
								</label>
								<input type="text" id="borderColorPicker" v-model="pendingBorderColor" class="color-input" aria-label="테두리 색상 선택" disabled>
								<div class="floor2-brg">
									<label class="disabled">
										<input type="radio" name="borderType" value="none" v-model="pendingBorderType" disabled>
										<span>없음</span>
									</label>
									<button type="button" @click="resetExpandSettings" class="reset-btn" aria-label="펼침 설정 초기화">초기화</button>
									<button type="button" @click="applyExpandSetting" class="apply-btn" :disabled="!hasPendingExpandChanges()">적용</button>
								</div>
							</div>
						</li>
					</ul>
				</li>
				<li v-if="sysConfig.sys_theme === 'on'" @mouseenter="showSubmenu(1, $event)" @mouseleave="hideSubmenu()" @focusin="showSubmenu(1, $event)" @focusout="hideSubmenu">
					<button type="button" class="submenu-trigger" :aria-expanded="menuOptions.activeSubmenu === 1" aria-controls="themePanel">테마 설정</button>
					<ul id="themePanel" class="tools-depth2" v-show="menuOptions.activeSubmenu === 1" role="group" aria-label="테마 설정" @keydown="handleSettingsRadioKeydown">
						<li v-for="itemTheme in themeList" :key="itemTheme.id">
							<input type="radio" :id="'itemTheme-' + itemTheme.id" :value="itemTheme.id" v-model="theme.id"
							@change="selectTheme(itemTheme)" name="themePanel-radio">
							<label :for="'itemTheme-' + itemTheme.id">{{ itemTheme.name }}</label>
							<span v-if="theme.id === itemTheme.id" class="hidden">선택됨</span>
						</li>
					</ul>
				</li>
				<li v-if="sysConfig.sys_answer_instruction === 'on'" @mouseenter="showSubmenu(2, $event)" @mouseleave="hideSubmenu()" @focusin="showSubmenu(2, $event)" @focusout="hideSubmenu">
					<button type="button" class="submenu-trigger" :aria-expanded="menuOptions.activeSubmenu === 2" aria-controls="instructionPanel">답변 지침 설정</button>
					<ul id="instructionPanel" class="tools-depth2" v-show="menuOptions.activeSubmenu === 2" role="group" aria-label="답변 지침 설정" @keydown="handleSettingsRadioKeydown">
						<li v-for="itemInstruction in instructionList" :key="itemInstruction.id">
							<input type="radio" :id="'itemInstruction-' + itemInstruction.id" :value="itemInstruction.id" v-model="instruction.id"
							@change="selectInstruction(itemInstruction)" name="instructionPanel-radio">
							<label :for="'itemInstruction-' + itemInstruction.id">{{ itemInstruction.name }}</label>
							<span v-if="instruction.id === itemInstruction.id" class="hidden">선택됨</span>
						</li>
					</ul>
				</li>
				<li class="relative" v-if="sysConfig.sys_vioce === 'on'" @mouseenter="showSubmenu(6, $event)" @mouseleave="hideVoiceSubmenu()" @focusin="showSubmenu(6, $event)" @focusout="hideVoiceSubmenu">
					<button type="button" class="submenu-trigger" :aria-expanded="menuOptions.activeSubmenu === 6 || menuOptions.activeSubmenu === 7">음성설정</button>
					<ul class="tools-depth2 voice-tts-menu" v-show="menuOptions.activeSubmenu === 6 || menuOptions.activeSubmenu === 7" role="group" aria-label="음성 TTS 설정" @keydown="handleSettingsRadioKeydown">
						<li v-for="itemVoiceTts in voiceTtsList" :key="itemVoiceTts">
							<input type="radio" name="voice-tts" :id="'itemVoiceTts-' + itemVoiceTts" 
								:value="itemVoiceTts" v-model="selectedVoiceTts" @change="selectVoiceTts(itemVoiceTts)">
							<label :for="'itemVoiceTts-' + itemVoiceTts">{{ getVoiceTtsLabel(itemVoiceTts) }}</label>
							<span v-if="selectedVoiceTts === itemVoiceTts" class="hidden">선택됨</span>
							<button v-if="voiceSampleOn" type="button" class="voice-sample-play" :aria-label="getVoiceTtsLabel(itemVoiceTts) + ' 미리 듣기'" :title="getVoiceTtsLabel(itemVoiceTts) + ' 미리 듣기'" @click.stop.prevent="playVoiceSample(itemVoiceTts, $event)"></button>
						</li>
					</ul>
				</li>
				<li v-if="sysConfig.sys_download_chat === 'on'">
					<button type="button" class="conInside" aria-expanded="false" aria-controls="downloadPanel">대화내역 다운</button>
					<div id="downloadPanel" class="conInside-box">
						<div class="conInside-con">
							<h3>대화 내역 다운로드</h3>
							<h4>기간설정</h4>
							<div class="conInsideTime">
								<div style="position: relative; display: inline-block;">
									<label for="downstartDate" class="sr-only">다운로드 시작일</label>
									<div id="downstartDate-hint" class="sr-only">입력예시: {{maxdate}}, 달력팝업: 키보드 방향키 ↑↓←→ 이동, Space/Enter 선택, ESC 닫기</div>
									<input type="date" id="downstartDate" class="date-input" style="position: relative; z-index: 1; opacity: 0.9;" :min="mindate" :max="maxdate" v-model="downStartDate" @change="downEndDate < downStartDate && (downEndDate = downStartDate)" aria-describedby="downstartDate-hint">
												<!-- <span class="placeholder-span" style="position: absolute; left: 6px; top: 4px; z-index: 2; font-size: 12px; height: calc(100% - 7px); pointer-events: none; color: #222; background: #fff;">
												{{mindate}}
												</span> -->
								  </div> ~ 
								  <div style="position: relative; display: inline-block;">
									<label for="downendDate" class="sr-only">다운로드 종료일</label>
									<div id="downendDate-hint" class="sr-only">입력예시: {{maxdate}}, 달력팝업: 키보드 방향키 ↑↓←→ 이동, Space/Enter 선택, ESC 닫기</div>
									<input type="date" id="downendDate" class="date-input" style="position: relative; z-index: 1; opacity: 0.9;" :min="downStartDate" :max="maxdate" v-model="downEndDate" aria-describedby="downendDate-hint">
												<!-- <span class="placeholder-span" style="position: absolute; left: 6px; top: 4px; z-index: 2; font-size: 12px; height: calc(100% - 7px); pointer-events: none; color: #222; background: #fff;">
												  YYYY – MM – DD
												</span> -->
								  </div>
							</div>
							<div class="download-box" style="
							  display: flex;
							  width: 100%;
							  margin: 10px 0;
							  gap: 5px; 
							  font-size: 14px;
							  height:26px;
							">

							  <!-- PDF -->
							  <label tabindex="0" role="radio" :aria-checked="selectedFormat === '.pdf'" style="
								flex: 1;
								text-align: center;
								padding: 1px 0;
								background: white;
								color: #222;
								border: 1px solid #ddd;
								border-radius: 4px;
								cursor: pointer;
								user-select: none;
								transition: all 0.2s;
							  "
							  :style="selectedFormat === '.pdf' ? {
								'background': '#000',
								'color': 'white'
							  } : {}"
							  @click="selectedFormat = '.pdf'"
							  @keydown.enter.prevent="selectedFormat = '.pdf'"
							  @keydown.space.prevent="selectedFormat = '.pdf'">
								<input type="radio" name="format" value=".pdf" v-model="selectedFormat" style="display:none;">
								.pdf
							  </label>

							  <!-- XLSX -->
							  <label tabindex="0" role="radio" :aria-checked="selectedFormat === '.xlsx'" style="
								flex: 1;
								text-align: center;
								padding: 1px 0;
								background: white;
								color: #222;
								border: 1px solid #ddd;
								border-radius: 4px;
								cursor: pointer;
								user-select: none;
								transition: all 0.2s;
							  "
							  :style="selectedFormat === '.xlsx' ? {
								'background': '#000',
								'color': 'white'
							  } : {}"
							  @click="selectedFormat = '.xlsx'"
							  @keydown.enter.prevent="selectedFormat = '.xlsx'"
							  @keydown.space.prevent="selectedFormat = '.xlsx'">
								<input type="radio" name="format" value=".xlsx" v-model="selectedFormat" style="display:none;">
								.xlsx
							  </label>

							  <!-- TXT -->
							  <label tabindex="0" role="radio" :aria-checked="selectedFormat === '.txt'" style="
								flex: 1;
								text-align: center;
								padding: 1px 0;
								background: white;
								color: #222;
								border: 1px solid #ddd;
								border-radius: 4px;
								cursor: pointer;
								user-select: none;
								transition: all 0.2s;
							  "
							  :style="selectedFormat === '.txt' ? {
								'background': '#000',
								'color': 'white'
							  } : {}"
							  @click="selectedFormat = '.txt'"
							  @keydown.enter.prevent="selectedFormat = '.txt'"
							  @keydown.space.prevent="selectedFormat = '.txt'">
								<input type="radio" name="format" value=".txt" v-model="selectedFormat" style="display:none;">
								.txt
							  </label>
							</div>
							<div class="conInsideBtn">
								<button type="button" class="conInsideDown" @click="downloadData">다운로드</button>
								<button type="button" class="conInsideCancel">취소하기</button>
							</div>
							<button type="button" class="conInsideClose" aria-label="대화 내역 다운로드 닫기"><span aria-hidden="true">×</span></button>
						</div>
					</div>
				</li>
				<li v-if="isLoggedIn" class="logout-menu-item"><button type="button" @click="logout">로그아웃</button></li>
			</ul>
			<button v-if="zoom === 'on'" @click="windowbs" id="windowbs" title="채팅창 크기 확대">
				<svg t="1774320071124" class="icon" viewBox="0 0 1024 1024" version="1.1" xmlns="http://www.w3.org/2000/svg" p-id="13594" width="20" height="20"><path d="M852.68743 966.232318 171.311547 966.232318c-62.714867 0-113.562988-50.846038-113.562988-113.558335L57.748558 171.324994c0-62.712297 50.848122-113.558335 113.562988-113.558335l681.376907 0c62.714867 0 113.562988 50.846038 113.562988 113.558335l0 681.348989C966.250418 915.38628 915.40332 966.232318 852.68743 966.232318zM909.469948 171.324994c0-31.356149-25.424061-56.779168-56.781494-56.779168L171.311547 114.545826c-31.357433 0-56.781494 25.423019-56.781494 56.779168l0 681.348989c0 31.357172 25.424061 56.779168 56.781494 56.779168l681.376907 0c31.358457 0 56.781494-25.423019 56.781494-56.779168L909.469948 171.324994zM824.297706 483.610416c-15.665413 0-28.390747-12.697183-28.390747-28.389584l0.887243-186.638771L604.102866 461.264479l-40.145947-40.144302 193.023924-193.016015L568.782006 228.104161c-15.693044 0-28.390747-12.697183-28.390747-28.389584s12.697704-28.389584 28.390747-28.389584l254.711349 0c7.929925 0 15.082105 3.27151 20.238756 8.53949 5.490263 4.657067 8.955319 11.449773 8.955319 19.850094l0 255.506255C852.68743 470.913233 839.989727 483.610416 824.297706 483.610416zM455.219017 852.673983 200.506645 852.673983c-7.929925 0-15.082105-3.270487-20.239779-8.538467-5.489239-4.65809-8.955319-11.423167-8.955319-19.850094L171.311547 568.779168c0-15.692401 12.726357-28.389584 28.390747-28.389584 15.69202 0 28.390747 12.697183 28.390747 28.389584l-0.887243 186.6664 192.690312-192.710047 40.173577 40.143279-193.050531 193.016015 188.198837 0c15.69202 0 28.390747 12.697183 28.390747 28.389584C483.608741 839.9768 470.911038 852.673983 455.219017 852.673983z" :fill="chatIconColor" p-id="13595"></path></svg>
			</button>
			<i class="tooltip"></i>
		</div>
	</div>

	<div v-if="showConfirmModal" class="confirm-modal-overlay" @click.self="closeConfirmModal">
		<div class="confirm-modal">
			<p class="confirm-modal-message">{{ confirmModalMessage }}</p>
			<div class="confirm-modal-buttons">
				<button class="confirm-btn-yes" @click="handleConfirmYes">예</button>
				<button class="confirm-btn-no" @click="handleConfirmNo">아니오</button>
			</div>
		</div>
	</div>

	<div v-if="showEndGuideModal" class="confirm-modal-overlay" @click.self="showEndGuideModal = false" ref="endGuideOverlay" tabIndex="-1">
		<div class="confirm-modal end-guide-modal">
			<div class="end-guide-header">
				<span class="end-guide-title">안내</span>
			</div>
			<div class="end-guide-content" v-html="decodeHtml(endGuideMsg)"></div>
			<div class="end-guide-buttons">
				<button class="end-guide-report-btn" @click="handleViewReport" :style="theme.btn_font_family + theme.btn_font_size + 'color:' + voiceButtonColor + ';' + 'border-color: currentColor;'">AI 요약 보기</button>
				<button class="end-guide-close-btn" @click="handleEndGuideClose" :style="theme.btn_background_color + theme.btn_font_family + theme.btn_font_size + theme.btn_color">종료하기</button>
			</div>
		</div>
	</div>

	<!-- 만족 평가 모달 (별도) -->
	<div v-if="showSatisfactionModal" class="confirm-modal-overlay" @click.self="showSatisfactionModal = false">
		<div class="confirm-modal end-guide-modal" ref="retryEndGuideModal" tabIndex="0">
			<div class="end-guide-header">
				<span class="end-guide-title">만족 평가</span>
			</div>
			<div class="satisfaction-modal-body">
				<div v-if="!satisfactionSubmitted" class="satisfaction-section">
					<h4 class="satisfaction-title">{{ satisfactionTitle || '오늘 챗봇과의 대화는 만족스러우셨나요?' }}</h4>
					<p class="satisfaction-guide">{{ satisfactionGuide || '소중한 의견 바탕으로, 더 정확하고 친절한 챗봇 서비스를 제공하겠습니다.' }}</p>
					<div class="satisfaction-stars">
						<span
							v-for="n in 5"
							:key="n"
							class="satisfaction-star"
							@click="satisfactionRating = n"
							@mouseenter="satisfactionHoverRating = n"
							@mouseleave="satisfactionHoverRating = 0"
						>
							<img
								:src="(satisfactionHoverRating || satisfactionRating) >= n ? satisfactionSelectedIcon : satisfactionUnselectedIcon"
								:alt="n + '점'"
								class="satisfaction-star-img"
							>
						</span>
					</div>
					<div class="satisfaction-comment-wrap">
						<label class="satisfaction-comment-label">의견</label>
						<textarea class="satisfaction-comment" v-model="satisfactionComment" placeholder="소중한 의견을 남겨주세요." rows="3"></textarea>
					</div>
				</div>
				<div v-else class="satisfaction-thanks">
					<p>소중한 평가 감사합니다!</p>
				</div>
			</div>
			<div class="end-guide-buttons">
				<button v-if="!satisfactionSubmitted" class="end-guide-close-btn" @click="submitSatisfaction" :style="theme.btn_background_color + theme.btn_font_family + theme.btn_font_size + theme.btn_color">제출하기</button>
				<button v-else class="end-guide-close-btn" @click="handleSatisfactionClose" :style="theme.btn_background_color + theme.btn_font_family + theme.btn_font_size + theme.btn_color">종료하기</button>
				<button v-if="!satisfactionSubmitted" class="end-guide-close-btn" @click="showSatisfactionModal = false; this.$nextTick(() => {if (this.$refs.aiSummary) {this.$refs.aiSummary.focus()}})" :style="theme.btn_background_color + theme.btn_font_family + theme.btn_font_size + theme.btn_color">닫기</button>
			</div>
		</div>
	</div>

	<div v-if="showSummaryModal" class="confirm-modal-overlay" @click.self="closeSummaryModal">
		<div class="confirm-modal ai-summary-modal" ref="retrySummaryModal" tabIndex="0">
			<div class="ai-summary-header">
				<span class="ai-summary-icon"><img src="./images/ai-technology.png" alt=""></span>
				<span class="ai-summary-title">AI 요약</span>
			</div>
			<div v-if="summaryLoading" class="ai-summary-loading">
				<div class="ai-summary-loading-big-text" :style="'color:' + voiceButtonColor + ';'">진행 중...</div>
				<p class="ai-summary-loading-text">AI가 채팅 내용을 분석하여 요약을 생성하고 있습니다.<br>잠시만 기다려 주세요.</p>
				<div class="ai-summary-spinner" :style="'border-top-color:' + voiceButtonColor + ';'"></div>
				<button class="ai-summary-cancel-btn" :style="theme.btn_font_family + theme.btn_font_size + 'border-color:' + voiceButtonBorderColor + ';' + 'color:' + voiceButtonColor + ';'" @click="cancelSummary">취소</button>
			</div>
			<div v-else class="ai-summary-result">
				<div class="ai-summary-area">
					<div class="ai-summary-field">
						<label>제목</label>
						<input type="text" v-model="summaryTitle" readonly tabIndex="-1">
					</div>
					<div class="ai-summary-field">
						<label>요약 내용</label>
						<div class="ai-summary-content" v-html="summaryContent" readonly></div>
					</div>
					<div class="ai-summary-buttons">
						<button class="ai-summary-retry-btn" :style="theme.btn_font_family + theme.btn_font_size + 'border-color:' + voiceButtonBorderColor + ';' + 'color:' + voiceButtonColor + ';'" @click="generateSummary">다시 요약</button>
						<button class="ai-summary-confirm-btn" :style="theme.btn_background_color + theme.btn_font_family + theme.btn_font_size + theme.btn_color" @click="closeSummaryModal">닫기</button>
					</div>
				</div>
			</div>
		</div>
	</div>

	<div id="chatbox" class="chatbox" ref="chatbox" :style="theme.index_background_color">
		<div v-if="chat_first_msg && !hasAskedQuestion" id="history_first" class="message bot" :style="[
		ads === 'on' ? { paddingBottom: '65px', minWidth: '280px' } : {},
		theme.ai_font_size + theme.ai_color + theme.ai_background_color
		]">
			<div class="hidden">챗봇</div>
			<p v-html="decodeHtml(chat_first_msg)"></p>
			<a v-if="ads === 'on'" href="https://chatty.kr/" target="_blank" class="advs no-copy" rel="noopener noreferrer"
			style="pointer-events: auto">
				<img src="https://admin.nara1.kr/images/adv/chattyb.png" alt="채팅" />
				<i style="font-size: 14px; color: #333333">나를 위한 맞춤형 AI</i>
			</a>
			<span class="times no-copy" :style="theme.ai_color">{{ formattedTime }}</span>
			<div class="eva-container">
				<div class="evaluate clearfix">			
					<a  v-if="re_tts === 'on' && re_tts_icon"
						class="ttsdiv no-copy"
						id="tts-chat-first-message"
						title="음성" href="#n"
						style="pointer-events: auto;background-color: transparent;"
						@click.prevent="toggleTTS({ id: 'chat-first-message', text_data: chat_first_msg })"
						:style="theme.btn_font_family + theme.btn_font_size + theme.ai_color"
					>
						<img class="re-icon" :src="re_tts_icon" alt="음성" />
					</a>
					<a v-if="re_copy === 'on' && re_copy_icon" href="#n" class="copydiv1 no-copy" rel="noopener noreferrer" style="pointer-events: auto" title="복사"
					:style="theme.btn_font_size + theme.ai_color">
						<img class="re-icon" :src="re_copy_icon" alt="복사" />
					</a>
				</div>
			</div>
		</div>
		<template v-for="(message, idx) in messageList" :key="message.id">
			<template v-if="message.type === 'q'">
				<div class="message user text-to-adjust"
				:id="'msgq_' + message.id"
				:style="theme.user_font_size + theme.user_color + theme.user_background_color">
				<div class="hidden">사용자</div>
				{{message.text_data}}
				</div>
				<p class="timer" :style="theme.ai_color">{{message.created_at}}</p>
			</template>
			
			<template v-if="message.type === 'user'">
				<div class="message user text-to-adjust"
				:class="{ 'stt-temp-message': message.isSTTTemp }"
				:style="theme.user_font_size + theme.user_color + theme.user_background_color">
				<div class="hidden">사용자</div>
				<span v-if="message.isSTTTemp" v-html="message.text_data"></span>
				<span v-else>{{message.text_data}}</span>
				</div>
				<p class="timer" :style="theme.ai_color">{{message.created_at}}</p>
			</template>

			<div class="message_bot_box" :id="'message_' + message.id" v-if="message.type === 'a' && (message.text_data != '' || message.interaction)">
				<div class="message bot text-to-adjust"
				style="padding-bottom: 65px; min-width: 280px"
				:style="theme.ai_font_size + theme.ai_color + theme.ai_background_color">
					<div class="hidden">챗봇</div>
					<span class="times no-copy" :style="theme.ai_color">{{message.created_at}}</span>
					<p v-if="message.toolStatus" class="asadal-status">{{ message.toolStatus }}</p>
					<p class="answer-content" v-html="formatMessage(message.text_data,message.source,message.citations)" @click="handleAClick"></p>
					<div :ref="'agentCard_' + message.id" class="agent-card-container" v-if="message.interaction"></div>

					<div class="ai-model-alls" v-if="sysConfig.ai_model === 'on'">
						<img v-if="message.model?.image" loading="lazy" :src="message.model.image" />
						<div class="ai-model-info" style="
						color: rgb(51, 51, 51);
						font-size: 12px;
						font-family: 'Pretendard GOV';
						" v-html="message.model?.name"></div>
					</div>
					<a v-if="if_config.memory && message.hasOwnProperty('is_memory') && false" class="memodiv no-copy"
					rel="noopener noreferrer" style="pointer-events: auto" @click.prevent="memory(message)"  :style="theme.btn_background_color + theme.btn_font_size + theme.btn_color">기억</a>
					<a v-if="ads === 'on'" href="https://chatty.kr/" target="_blank" class="advs no-copy">
						<img src="./images/adv/chattyb.png" alt="채팅" />
						<span style="font-size: 14px; color: #333333">나를 위한 맞춤형 AI</span>
					</a>
				</div>

				<div v-if="(eva === 'on' || re_tts === 'on' || re_copy === 'on' || snsShareOn) && message.isComplete && !message.isVoiceTransient" class="eva-container">
					<div class="evaluate clearfix">
						<a v-if="re_tts === 'on' && re_tts_icon " :class="['ttsdiv', 'no-copy']" :id="'tts-' + message.id" rel="noopener noreferrer" style="pointer-events: auto; background-color: transparent;" @click.prevent="toggleTTS(message)" :style=" theme.btn_font_size + theme.ai_color" title="음성" href="#n	">
							<img class="re-icon" :src="re_tts_icon" alt="음성" />
						</a>
						<a v-if="re_copy === 'on' && re_copy_icon" href="#n" class="copydiv2 no-copy"
						:style="theme.btn_font_size + theme.ai_color" title="복사">
							<img class="re-icon" :src="re_copy_icon" alt="복사" />
						</a>
						<a v-if="snsShareOn" href="#n" class="sns-share-btn sharediv2 no-copy" :style="theme.btn_font_size + theme.ai_color" title="공유" aria-haspopup="dialog" aria-expanded="false"
							@click="prepareShare($event, message, idx)">
							<img class="re-icon" :src="re_share_icon" alt="공유" />
						</a>
						<a v-if="eva === 'on'  && re_like === 'on' && re_like_icon" href="#n"
							:class="{ 
							'good': !re_like_icon, 
							'active': !re_like_icon && re_like_reverse === 'on' && message.eva_type === 'good', 
							'reverse': message.showMainEvalPanel && message.eva_type === 'good' 
							}"
							class="goodss"
							:style="theme.ai_color"
							@click.prevent="setEvaluation(message, 'good')"
							:title = "re_like_reverse === 'on' && message.eva_type === 'good' ? '좋아요 선택됨' : '좋아요' "
							>
							<img :id="'good-icon-' + message.id" class="re-icon" :src="re_like_reverse === 'on' && message.eva_type === 'good' ? re_like_reverse_icon : re_like_icon" :alt="re_like_reverse === 'on' && message.eva_type === 'good' ? '좋아요 선택됨' : '좋아요' ">
						</a>
						<a v-if="eva === 'on' && re_dislike === 'on' && re_dislike_icon" href="#n"
							:class="{ 'bad': !re_dislike_icon, 'active': !re_dislike_icon && re_dislike_reverse === 'on' && message.eva_type === 'bad', 'reverse': message.showMainEvalPanel && message.eva_type === 'bad' }"
							class="badss"
							:style="theme.ai_color"
							@click.prevent="setEvaluation(message, 'bad')"							
							:title="re_dislike_reverse === 'on' && message.eva_type === 'bad' ? '싫어요 선택됨' : '싫어요' " 
							>
							<img :id="'bad-icon-' + message.id" class="re-icon" :src="re_dislike_reverse === 'on' && message.eva_type === 'bad' ? re_dislike_reverse_icon : re_dislike_icon" :alt="re_dislike_reverse === 'on' && message.eva_type === 'bad' ? '싫어요 선택됨' : '싫어요' ">
						</a>
					</div>

					<div class="eval-panel" v-if="message.eva_type">
						<!-- 히스토리 평가 패널 -->
						<div v-if="message.isHistory && (message.eva_items !== '[]' || message.eva_comment)" class="history-eval-panel">
							<div class="history-eval-content"
									:class="{ 'good-class': message.eva_type === 'good',
												  'bad-class': message.eva_type === 'bad' }">
								<div class="history-items-container">
									<p class="ttxt">
										{{ message.eva_type === 'good' ? '답변이 마음에 들었습니다.' : '답변이 마음에 들지 않습니다.' }}
									</p>
									<!-- 평가 항목이 있는 경우에만 표시 -->
									<ul class="history-items-list" v-if="message.eva_items && message.eva_items !== '[]'">
										<li v-for="item in (message.eva_type === 'good' ? goodItems : badItems)" :key="item"
											:class="{ 'check': message.eva_items.includes(item) }">
											{{ item }}
										</li>
									</ul>
									<!-- 직접 입력한 경우 -->
									<p v-if="message.eva_comment" class="history-comment">{{ message.eva_comment }}</p>
								</div>
							</div>
						</div>

						<!-- 일반 평가 패널 -->
						<div v-if="!message.isHistory && message.eva_type && (message.showMainEvalPanel || message.showDirectInput)">
							<!-- 긍정 평가 패널 -->
							<div class="panel1" v-if="message.eva_type === 'good' && message.showMainEvalPanel"  :style="theme.ai_font_size" tabindex="0">
								<p class="ttxt"  :style="theme.ai_font_size">답변이 마음에 들었습니다.</p>
								<ul class="assess-list" v-if="goodItems.length > 0">
									<li v-for="(item, index) in goodItems" :key="item">
										<input type="checkbox"
														:id="'assessY' + message.id + index"
														name="assessY"
														:value="item"
														v-model="message.eva_items"
														@change="submitEva(message)">
										<label :for="'assessY' + message.id + index">
											<span  :style="theme.ai_font_size">{{ item }}</span>
										</label>
									</li>
									<li v-if="goodSubjective === '1'"><a href="#n" class="go-direct pos1" @click.prevent="showDirectInputPanel(message)" :style="theme.ai_font_size">직접입력</a></li>
								</ul>
								<div v-else-if="goodSubjective === '1'" class="ta-box">
									<textarea
										v-model="message.eva_comment"
										cols="30"
										rows="10"
										placeholder="구체적으로 입력해주세요." title="구체적으로 입력해주세요."></textarea>
									<a href="#n" class="send-btn" @click.prevent="submitEva(message)" :style="theme.ai_font_size">제출하기</a>
								</div>
								<a href="#n" class="close-btn" @click.prevent="closeEvaluationPanel(message)">
									<img src="https://chatty.kr/images/icon_close_res_bm_field.png" alt="좋아요 닫기">
								</a>
							</div>

							<!-- 부정 평가 패널 -->
							<div class="panel2" v-if="message.eva_type === 'bad' && message.showMainEvalPanel"  tabindex="0">
								<p class="ttxt" :style="theme.ai_font_size">답변이 마음에 들지 않습니다.</p>
								<ul class="assess-list" v-if="badItems.length > 0">
									<li v-for="(item, index) in badItems" :key="item">
										<input type="checkbox"
														:id="'assessN' + message.id + index"
														name="assessN"
														:value="item"
														v-model="message.eva_items"
														@change="submitEva(message)">
										<label :for="'assessN' + message.id + index">
											<span :style="theme.ai_font_size">{{ item }}</span>
										</label>
									</li>
									<li v-if="badSubjective === '1'"><a href="#n" class="go-direct pos2" @click.prevent="showDirectInputPanel(message)" :style="theme.ai_font_size">직접입력</a></li>
								</ul>
								<div v-else-if="badSubjective === '1'" class="ta-box">
									<textarea
										v-model="message.eva_comment"
										cols="30"
										rows="10"
										placeholder="구체적으로 입력해주세요." title="구체적으로 입력해주세요."></textarea>
									<a href="#n" class="send-btn" @click.prevent="submitEva(message)" :style="theme.ai_font_size">제출하기</a>
								</div>
								<a href="#n" class="close-btn" @click.prevent="closeEvaluationPanel(message)">
									<img src="https://chatty.kr/images/icon_close_res_bm_field.png" alt="싫어요 닫기">
								</a>
							</div>

							<!-- 직접입력 패널 -->
							<div class="direct-panel" v-if="message.showDirectInput">
								<p class="ttxt">직접입력</p>
								<div class="ta-box">
									<textarea
										v-model="message.eva_comment"
										cols="30"
										rows="10"
										placeholder="구체적으로 입력해주세요." title="구체적으로 입력해주세요."
										@change="updateEvaComment(message)"></textarea>
									<a href="#n" class="send-btn" @click.prevent="submitDirectInput(message)">제출하기</a>
								</div>
								<a href="#n" class="close-btn" @click.prevent="closeDirectInputPanel(message)">
									<img src="https://chatty.kr/images/icon_close_res_bm_field.png" alt="직접입력창 닫기">
								</a>
							</div>
						</div>
					</div>
				</div>

			</div>
		</template>
		<div
			v-if="sttTempMessageActive"
			class="message user stt-temp-message"
			:style="theme.user_font_size + theme.user_color + 'background-color:' + sttTempMessageColor + ';'">
			<div class="hidden">사용자</div>
			<span class="stt-temp-dots">...</span>
		</div>
		<div v-if="voiceToolStatusText" class="message bot" :style="theme.ai_background_color + theme.ai_color + theme.ai_font_size" style="width:auto;"><div class="hidden">챗봇</div><img src="/ai/images/floading.gif" class="floading2" alt=""> {{ voiceToolStatusText }}</div>
		<div v-show="currentLoadingDiv === 1" class="message bot"  :style="theme.ai_background_color + theme.ai_color + theme.ai_font_size" style="width: auto"><div class="hidden">챗봇</div><img src="/ai/images/floading.gif" class="floading2" alt=""> ...</div>
		<div v-show="currentLoadingDiv === 2" class="message bot" :style="theme.ai_background_color + theme.ai_color + theme.ai_font_size" style="width: auto"><div class="hidden">챗봇</div><img src="/ai/images/floading.gif" class="floading2" alt=""> 질문을 이해했습니다.</div>
		<div v-show="currentLoadingDiv === 3" class="message bot" :style="theme.ai_background_color + theme.ai_color + theme.ai_font_size" style="width: auto"><div class="hidden">챗봇</div><img src="/ai/images/floading.gif" class="floading2" alt=""> 관련 데이터를 검색하고 있습니다.</div>
		<div v-show="currentLoadingDiv === 4" class="message bot" :style="theme.ai_background_color + theme.ai_color + theme.ai_font_size" style="width: auto"><div class="hidden">챗봇</div><img src="/ai/images/floading.gif" class="floading2" alt=""> 답변 내용을 작성하고 있습니다.</div>
		<!-- Tool 실행 중 상태 표시 -->
		<div v-show="currentLoadingDiv === 5" class="message bot tool-loading-card" :style="theme.ai_background_color + theme.ai_color + theme.ai_font_size">
			<div class="hidden">챗봇</div>
			<div class="tool-card-icon">
				<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
					<rect x="3" y="3" width="18" height="18" rx="2" ry="2"/>
					<circle cx="8.5" cy="8.5" r="1.5"/>
					<polyline points="21 15 16 10 5 21"/>
				</svg>
			</div>
			<div class="tool-card-text"><b>이미지 준비 중</b><p>AI가 이미지를 생성하고 있어요</p></div>
		</div>
		<div v-show="currentLoadingDiv === 6" class="message bot tool-loading-card" :style="theme.ai_background_color + theme.ai_color + theme.ai_font_size">
			<div class="hidden">챗봇</div>
			<div class="tool-card-icon">
				<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
					<rect x="2" y="3" width="20" height="14" rx="2"/>
					<line x1="8" y1="21" x2="16" y2="21"/>
					<line x1="12" y1="17" x2="12" y2="21"/>
				</svg>
			</div>
			<div class="tool-card-text"><b>배너 준비 중</b><p>AI가 배너를 생성하고 있어요</p></div>
		</div>
		<div v-show="currentLoadingDiv === 7" class="message bot tool-loading-card" :style="theme.ai_background_color + theme.ai_color + theme.ai_font_size">
			<div class="hidden">챗봇</div>
			<div class="tool-card-icon">
				<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
					<path d="M9 18V5l12-2v13"/>
					<circle cx="6" cy="18" r="3"/>
					<circle cx="18" cy="16" r="3"/>
				</svg>
			</div>
			<div class="tool-card-text"><b>음악 준비 중</b><p>AI가 음악을 생성하고 있어요</p></div>
		</div>
		<div v-show="currentLoadingDiv === 8" class="message bot tool-loading-card" :style="theme.ai_background_color + theme.ai_color + theme.ai_font_size">
			<div class="hidden">챗봇</div>
			<div class="tool-card-icon">
				<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
					<circle cx="11" cy="11" r="8"/>
					<line x1="21" y1="21" x2="16.65" y2="16.65"/>
				</svg>
			</div>
			<div class="tool-card-text"><b>검색 중</b><p>AI가 데이터를 검색하고 있어요</p></div>
		</div>
		<div v-show="currentLoadingDiv === 9" class="message bot tool-loading-card" :style="theme.ai_background_color + theme.ai_color + theme.ai_font_size">
			<div class="tool-card-icon">
				<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
					<path d="M9 15h-3a3 3 0 0 1 -3 -3v-6a3 3 0 0 1 3 -3h6a3 3 0 0 1 3 3v3"/>
					<path d="M9 9m0 3a3 3 0 0 1 3 -3h6a3 3 0 0 1 3 3v6a3 3 0 0 1 -3 3h-6a3 3 0 0 1 -3 -3z"/>
					<path d="M3 12l2.296 -2.296a2.41 2.41 0 0 1 3.408 0l.296 .296"/>
					<path d="M14 13.5v3l2.5 -1.5z"/>
					<path d="M7 6v.01"/>
				</svg>
			</div>
			<div class="tool-card-text"><b>동영상 준비 중</b><p>AI가 동영상을 생성하고 있어요</p></div>
		</div>
	</div>

	<!-- 롤링 추천질문 영역 -->
	<div v-if="isRollingEnabled && rollingQuestions.length > 0" class="rolling-questions-container">
		<div class="hidden">추천질문</div>
		<!-- 20260527 -->
		<div class="rolling-content">
			<img :src="reRollQsIcon" alt="" class="rolling-ai-icon" />
			<div class="rolling-question-wrapper" title="추천질문" @click="handleRollingQuestionClick" @keyup.enter="handleRollingQuestionClick" tabIndex="0">
				<div class="rolling-question-track" :style="trackStyle">
					<span 
					v-for="(question, index) in loopRollingQuestions" 
					:key="index"
					class="rolling-question-item"
					>
					{{ question }}
					</span>
				</div>
			</div>
		</div>
		<div class="rolling-controls">
			<button class="rolling-btn rolling-prev" @click="prevRollingQuestion">
				<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2">
					 <title>이전</title>
					<path d="M15 19l-7-7 7-7" style="color: #333;" />
				</svg>
			</button>
			<button class="rolling-btn rolling-next" @click="nextRollingQuestion">
				<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2">
					<title>다음</title>
					<path d="M9 5l7 7-7 7" style="color: #333;" />
				</svg>
			</button>
			<button class="rolling-btn rolling-play-pause" @click="toggleRollingPlay">
				<svg v-if="isRollingPlaying" viewBox="0 0 24 24" width="20" height="20" fill="#333" stroke="none">
					<title>정지</title>
					<rect x="6" y="4" width="4" height="16" />
					<rect x="14" y="4" width="4" height="16" />
				</svg>
				<svg v-else viewBox="0 0 24 24" width="20" height="20" fill="#333" stroke="none">
					<title>재생</title>
					<polygon points="5 3 19 12 5 21 5 3" />
				</svg>
			</button>
		</div>
	</div>

	<!-- 카드형 추천질문 영역 -->
	<div v-if="isCardSuggestedEnabled && cardSlides.length > 0" class="card-questions-container">
		<div class="card-header">
			<span class="card-title">추천질문</span>
			<div class="card-dots">
				<span v-for="(slide, i) in cardSlides" :key="'dot-'+i" 
						class="card-dot" 
						:class="{ active: i === currentRollingIndex }">●</span>
			</div>
		</div>
		<div class="card-carousel">
			<a class="card-nav card-prev" @click.stop="prevRollingQuestion">
				<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="#666" stroke-width="2">
					<path d="M15 19l-7-7 7-7" />
				</svg>
			</a>
			<div class="card-track-wrapper">
				<div class="card-track" :style="trackStyle">
					<div 
						v-for="(slideGroup, index) in loopCardSlides" 
						:key="'card-slide-'+index"
						class="card-slide"
					>
						<div 
							class="card-item"
							@click="handleCardSlideClick(0)"
						>
							{{ slideGroup[0] }}
						</div>
						<div 
							class="card-item"
							:class="{ 'is-empty': !slideGroup[1] }"
							@click="slideGroup[1] ? handleCardSlideClick(1) : null"
						>
							{{ slideGroup[1] || '' }}
						</div>
					</div>
				</div>
			</div>
			<a class="card-nav card-next" @click.stop="nextRollingQuestion">
				<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="#666" stroke-width="2">
					<path d="M9 5l7 7-7 7" />
				</svg>
			</a>
		</div>
	</div>

	<div class="chat-upload-summary no-copy" :class="{ empty: !uploadedFiles.length }" v-if="uploadedFiles.length > 0">
		<div class="chat-upload-summary-meta">첨부 파일 {{ uploadedFileSummary }}</div>
		<ul>
			<li v-for="file in uploadedFiles" :key="file.attachment_id || file.url" :title="file.name">
				<span class="chat-upload-file-name">{{ file.name }} <span v-if="file.size">({{ formatUploadFileSize(file.size) }})</span></span>
				<span v-if="file.processing_status" class="chat-upload-status">{{ uploadStatusLabel(file) }}</span>
				<button type="button" class="chat-upload-remove-button" title="첨부 취소" @click="removeUploadedFile(file)">x</button>
			</li>
		</ul>
	</div>
	<div v-if="isAuth" class="input-container" :style="theme.end_background_color" :class="{ filedel: file_up === 'on' }">
		<div id="charLimitWarning" style="opacity: 0; transition: opacity 0.3s ease;"></div>
		<button v-if="file_up === 'on'" type="button" class="chat-upload-button" :class="{ 'is-uploading': fileUploading }" title="파일 첨부" @click="openChatFilePicker">+</button>
		<input ref="chatFileInput" type="file" multiple accept=".pdf,.hwp,.hwpx,.xls,.xlsx,.ppt,.pptx,.doc,.docx,.csv,.txt,.jpg,.jpeg,.png,.webp,.gif,.jfif" style="display:none" @change="handleChatFileSelect">
		<textarea
			id="userInput"
			ref="userInput"
			maxlength="10000"
			:style="theme.ai_font_family"
			:title="'질문을 입력하세요(' + chat_question_hint + ')'"
			v-model.trim="messageText"
			@keydown.enter="sendMessage"
			:placeholder="chat_question"
			oninput="autoResize(this)"></textarea>
		<div class="baBar baBar1" v-if="if_config.tools"></div>
		<div class="baBar baBar2">
			<button
				v-if="agent === 'on'"
				title="에이전트 모드"
				id="agent"
				:class="{ selected: isAgentMode }"
				:style="isAgentMode ? theme.btn_background_color + theme.btn_font_family + theme.btn_font_size + theme.btn_color :  'color:' + voiceButtonColor + ';'"
				:aria-pressed="isAgentMode ? 'true' : 'false'"
				@click.prevent="toggleAgentMode"
			>
				<svg version="1.0" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" x="0px" y="0px" viewBox="0 0 35 35" xml:space="preserve"
					:style="{
						width: '30px',
						fill: isAgentMode ? '#fff' : voiceButtonColor
					}"
				>
				<g>
					<g>
						<g>
							<g>
								<g>
									<path class="st0" d="M6.46,22.74c-1.83,0-3.33-1.65-3.33-3.67s1.49-3.67,3.33-3.67c0.12,0,0.99,0.03,0.99,0.03l-0.07,2
										c0,0-0.8-0.03-0.93-0.03c-0.73,0-1.33,0.75-1.33,1.67s0.6,1.67,1.33,1.67c0.09,0,0.7-0.02,0.7-0.02l0.05,2
										C7.21,22.72,6.55,22.74,6.46,22.74z"/>
								</g>
							</g>
							<g>
								<g>
									<path class="st0" d="M28.54,22.74c-0.16,0-0.33-0.01-0.48-0.04l0.32-1.97c0.76,0.12,1.49-0.66,1.49-1.65
										c0-0.92-0.6-1.67-1.33-1.67c-0.07,0-0.14,0.01-0.21,0.02l-0.39-1.96c0.2-0.04,0.4-0.06,0.6-0.06c1.83,0,3.33,1.65,3.33,3.67
										S30.37,22.74,28.54,22.74z"/>
								</g>
							</g>
							<g>
								<g>
									<path class="st0" d="M26.31,10.1c-1.5,0-2.73-1.22-2.73-2.73s1.22-2.73,2.73-2.73s2.73,1.22,2.73,2.73S27.81,10.1,26.31,10.1z
										 M26.31,6.64c-0.4,0-0.73,0.33-0.73,0.73c0,0.4,0.33,0.73,0.73,0.73c0.4,0,0.73-0.33,0.73-0.73
										C27.03,6.97,26.71,6.64,26.31,6.64z"/>
								</g>
							</g>
							<g>
								<g>
									<path class="st0" d="M17.55,30.36c-6.14,0-11.13-4.99-11.13-11.13S11.41,8.1,17.55,8.1s11.13,4.99,11.13,11.13
										S23.69,30.36,17.55,30.36z M17.55,10.1c-5.03,0-9.13,4.1-9.13,9.13c0,5.03,4.1,9.13,9.13,9.13c5.03,0,9.13-4.1,9.13-9.13
										C26.68,14.19,22.59,10.1,17.55,10.1z"/>
								</g>
							</g>
							<g>
								<g>
									<path class="st0" d="M21.13,22.7h-7.28c-2.25,0-4.08-1.83-4.08-4.08s1.83-4.08,4.08-4.08h7.28c2.25,0,4.08,1.83,4.08,4.08
										S23.38,22.7,21.13,22.7z M13.85,15.55c-1.7,0-3.08,1.38-3.08,3.08s1.38,3.08,3.08,3.08h7.28c1.7,0,3.08-1.38,3.08-3.08
										s-1.38-3.08-3.08-3.08H13.85z"/>
								</g>
							</g>
							<g>
								<g>
									<g>
										<path class="st0" d="M13.8,16.76c-1.04,0-1.89,0.85-1.89,1.89c0,1.04,0.85,1.89,1.89,1.89s1.89-0.84,1.89-1.89
											C15.69,17.61,14.84,16.76,13.8,16.76z M13.31,18.95c-0.42,0-0.77-0.34-0.77-0.77c0-0.42,0.34-0.77,0.77-0.77
											s0.77,0.34,0.77,0.77C14.07,18.61,13.73,18.95,13.31,18.95z"/>
									</g>
								</g>
							</g>
							<g>
								<g>
									<g>
										<path class="st0" d="M21.16,16.76c-1.04,0-1.89,0.85-1.89,1.89c0,1.04,0.85,1.89,1.89,1.89c1.04,0,1.89-0.84,1.89-1.89
											C23.05,17.61,22.2,16.76,21.16,16.76z M20.66,18.95c-0.42,0-0.77-0.34-0.77-0.77c0-0.42,0.34-0.77,0.77-0.77
											s0.77,0.34,0.77,0.77C21.43,18.61,21.09,18.95,20.66,18.95z"/>
									</g>
								</g>
							</g>
							<g>
								<g>
									<g>
										<path class="st0" d="M17.48,26.18c-0.88,0-1.74-0.33-2.34-0.9c-0.4-0.38-0.42-1.01-0.04-1.41c0.38-0.4,1.01-0.42,1.41-0.04
											c0.48,0.45,1.47,0.45,1.94-0.01c0.4-0.38,1.03-0.37,1.41,0.03c0.38,0.4,0.37,1.03-0.03,1.41
											C19.23,25.84,18.37,26.18,17.48,26.18z"/>
									</g>
								</g>
							</g>
						</g>
						<g>
							<rect x="25.31" y="8.63" class="st0" width="2" height="5.5"/>
						</g>
					</g>
				</g>
				</svg>
			</button>
			<VoiceMicButton
				v-if="mic === 'on'"
				:key="voiceButtonInstanceId"
				class="voice-mic-wrapper"
				:mode="voiceMode"
				:color="voiceButtonColor"
				size="34px"
				@stt-result="handleVoiceResult"
				@processing-start="handleVoiceProcessingStart"
				@processing-complete="handleVoiceProcessingComplete"
				@webrtc-audio="handleWebRTCAudioStream"
				@webrtc-error="handleWebRTCError"
			/>
			<button @click="sendMessage" :disabled="loadingChat"  :class="{ loading: loadingChat }" id="sendMessagea"
			:style="theme.btn_background_color + theme.btn_font_family + theme.btn_font_size + theme.btn_color">
			{{ btn_name }}
			</button>
		</div>
	</div>

	<div v-else class="no-auth-box">
		<p>💡 채팅 권한이 없습니다.<br>관리자에게 문의해 주세요.</p>
	</div>

	<div v-if="cc === 'on'" class="bt" :style="theme.cc_background_color">
		<a href="http://chatty.kr/" target="_blank">Copyright ⓒ chatty.kr</a>
	</div>
	<a href="#n" class="close-this" id="closeCurrentButton" @click="closeWindow" title="채팅창 닫기" style="pointer-events: auto;width: 25px;height: 25px;position: absolute;top: 18px;right: 10px;"><svg width="24" height="24" viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg" style="transform: translate(0, 6);"><path d="M6.2 4.8L8 3L16 11L24 3L25.8 4.8L17.8 12.8L25.8 20.8L24 22.6L16 14.6L8 22.6L6.2 20.8L14.2 12.8Z" :fill="chatIconColor" style="transform: translate(0px, 4px);"></path></svg></a>
</div>
    `,
    props: [
		"chat_bot_id","study", "chatHistory", "chat_hp_url", "cwl", "chat_window_logo", "chat_window_logo_alt", "chat_name", "chat_desc", "refresh", "zoom", "agent",
		"chat_first_msg", "agent_first_msg", "ads", "chat_question", "chat_question_hint","if_config","btn_name","cc","study_url","staffwhere", "file_up", "mic",
		"re_tts_icon","re_copy_icon","re_share_icon","re_like_icon","re_dislike_icon","re_like_reverse_icon","re_dislike_reverse_icon",
		"re_icon_conf","re_tts","re_copy","re_share","re_like","re_dislike","re_like_reverse","re_dislike_reverse",
		"themeList", "instructionList","model","sysConfig","isChattingAuth",
		"eva", "goodItems", "badItems", "goodSubjective", "badSubjective",
		"chatFontSize","modelidList","init_model",
		"state_play_icon","state_pause_icon","state_stopped_icon",
		"chatExpand", "chatIconColor",
		"reRollQs", "reRollQsIcon", "keywordItems", "useSuggestedCount", "useSuggestedQuestionType", "chatUseAiQr",
		"chatColorAuto", "chatNameColor", "chatDescColor",
		"aiSummary", "summaryGuide", "summaryMinChars", "summaryLength", "endGuideMsg",
		"satisfactionUse", "satisfactionTitle", "satisfactionGuide", "satisfactionSelectedIcon", "satisfactionUnselectedIcon",
		"isLogin", "voiceAiModel", "voiceTts", "voiceModelLabels",
	],
    data() {
		const today = new Date();
		const oneYearAgo = new Date(today);
		oneYearAgo.setFullYear(today.getFullYear() - 1);
		const year = oneYearAgo.getFullYear();
		const month = String(oneYearAgo.getMonth() + 1).padStart(2, '0'); // 월은 0~11 이므로 +1
		const day = String(oneYearAgo.getDate()).padStart(2, '0');
		const minmin = `${year}-${month}-${day}`;
		const currentYear = today.getFullYear();
		const currentMonth = String(today.getMonth() + 1).padStart(2, '0'); // 월: 0~11 → +1
		const currentDay = String(today.getDate()).padStart(2, '0');
		const maxmax = `${currentYear}-${currentMonth}-${currentDay}`;
		const thismonth = `${currentYear}-${currentMonth}-01`;
		const filteredModels = modelList.filter(item => item.type === "Y")
		.map(item => ({
			model: item.ai_id,
			model_name: item.name,
			image: item.image
		}));
		const filteredBots = botList.map(item => ({
			bot: item.bot_id,
			bot_name: item.name,
			type: item.type
		}));
        return {
			currentFontSize: 18,
			messageText : '',
			messageList : [],
			currentLoadingDiv: -1,
			loadpagetime : '',
			model_name_from_api : '',
			source_from_api : '',
			ttsPlayers: {},
			currentPlayingMessageId: null,
			showVoiceButton: true,
			voiceMode: (typeof window !== 'undefined' && window.VOICE_RUNTIME_CONFIG && window.VOICE_RUNTIME_CONFIG.mode) || 'webrtc',
			voiceButtonColor: '#007aff',
			voiceButtonInstanceId: 0,
			// 음성설정 관련 데이터
			selectedVoiceTts: (typeof window !== 'undefined' && window.VOICE_RUNTIME_CONFIG && window.VOICE_RUNTIME_CONFIG.voice_tts) || 'Cedar',
			voiceTtsList: window.VOICE_TTS_LIST || ['Cedar', 'Echo', 'Marin', 'Ash', 'Sage', 'Alloy', 'Shimmer', 'Verse', 'Ballad', 'Coral'],
			voiceSampleOn: typeof window.playVoiceSample === 'function',
			sttTempMessageActive: false,
			sttTempMessageColor: '#007aff',
			isVoiceProcessing: false,
			isSTTInput: false,
			activeWebRTCStream: null,
			isWebRTCActive: false,
			loadingChat: false,
			loadingChatTimer: null,
			currentAbortController: null,
			_chatRequestSeq: 0,
			voiceChatBridge: null,
			voiceBridgeAssistantMessageIdByResponse: {},
			voiceStreamRenderStateByMessage: {},
			voiceStreamRenderIntervalMs: 28,
			voiceStreamChunkSize: 1,
			voiceScrollScheduled: false,
			voiceToolStatusText: '',
			voiceToolStatusClearTimer: null,
			voiceToolStatusDelayTimer: null,
			voiceToolStatusPendingText: '',
			theme: {
				// header
				header_title_font_family: 'font-family : Pretendard GOV',
				header_title_font_size: 'font-size : 13px',
				header_title_color: 'color : #070707',
				header_title_background_color: '',
				header_desc_font_family: 'font-family : Pretendard GOV',
				header_desc_font_size: 'font-size : 11px',
				header_desc_color: 'color : #070707',
				header_desc_background_color: '',
				// user
				user_font_family: 'font-family : Pretendard GOV',
				user_font_size : 'font-size : 18px',
				user_color : 'color : #ffffff',
				user_background_color : 'background-color : #007aff',
				// ai
				ai_font_family : 'font-family : Pretendard GOV',
				ai_font_size : 'font-size : 18px',
				ai_color : 'color : #000000',
				ai_background_color : 'background-color : #f8f8f8',
				// background
				begin_background_color : 'background-color : #ffffff',
				index_background_color : 'background-color : #ffffff',
				end_background_color : 'background-color : #ffffff',
				cc_background_color : 'background-color : #ffffff',
				// btn
				btn_font_family : 'font-family : Pretendard GOV',
				btn_font_size : 'font-size : 18px',
				btn_color : 'color : #ffffff',
				btn_background_color : 'background-color : #007aff',
				id: null,
			},
			instruction: {id: null},
			menuOptions: {
				isHeadMenuOpen: false,
				isMenuOpen: false,
				activeSubmenu: null,
				fontPanelVisible: false
			},
			modelList:filteredModels,
			botList:filteredBots,
			textareaIsFocus : false,
			scrollState : true,
			lastScrollTop: 0,
			currentSessionId: null,// session_id 저장 (페이지 새로고침 시 초기화됨)
			hasAskedQuestion: false,// 사용자가 질문을 했는지 여부
			// 롤링 추천질문 관련
			rollingQuestions: [],           // 롤링 질문 목록
			currentRollingIndex: 0,         // 현재 표시 인덱스
			isRollingPlaying: true,         // 재생 상태
			marqueeInterval: null,          // 자동 롤링 타이머
			aiSuggestedQuestions: [],        // AI 동적 추천 질문
			IntervalSpeed : 5000,         // 자동 롤링 속도
			mindate: minmin,
			maxdate: maxmax,
			valuedate: thismonth,
			// 대화내역 다운로드 기간
			downStartDate: thismonth,
			downEndDate: maxmax,
			selectedFormat: '.pdf',
			chatWidgetFullScreen: false,
			hideTimeout: null,
			// 펼침 설정 (priority: URL 매개변수 > localStorage > props > default, localStorage는 오늘 23:59:59까지 유지)
			expandUse: (() => {
				if (typeof window === 'undefined') return 'off';
				// URL 매개변수에서 chatExpandFromURL 전역 변수 읽기
				const expandFromURL = typeof chatExpandFromURL !== 'undefined' ? chatExpandFromURL : null;
				if (expandFromURL) {
					return expandFromURL;
				}
				const expireTime = localStorage.getItem('chat_expand_expire');
				const isExpired = expireTime ? Date.now() > parseInt(expireTime) : true;
				if (isExpired) {
					localStorage.removeItem('chat_expand');
					localStorage.removeItem('chat_border');
					localStorage.removeItem('chat_border_color');
					localStorage.removeItem('chat_expand_expire');
					// Vue data()에서 this.chatExpand는 undefined일 수 있으므로, props가 있으면 사용, 없으면 'off'
					return (typeof chatExpand !== 'undefined' ? chatExpand : 'off');
				}
				return localStorage.getItem('chat_expand') || (typeof chatExpand !== 'undefined' ? chatExpand : 'off');
			})(),
			borderType: (() => {
				if (typeof window === 'undefined') return 'none';
				// URL 매개변수에서 chatBorderFromURL 전역 변수 읽기
				const borderFromURL = typeof chatBorderFromURL !== 'undefined' ? chatBorderFromURL : null;
				if (borderFromURL === 'on') return 'color';
				const expireTime = localStorage.getItem('chat_expand_expire');
				const isExpired = expireTime ? Date.now() > parseInt(expireTime) : true;
				if (isExpired) return this.chat_border === 'on' ? 'color' : 'none';
				return (localStorage.getItem('chat_border') === 'on' || this.chat_border === 'on') ? 'color' : 'none';
			})(),
			borderColor: (() => {
				if (typeof window === 'undefined') return '#000000';
				// URL 매개변수에서 chatBorderColorFromURL 전역 변수 읽기
				const borderColorFromURL = typeof chatBorderColorFromURL !== 'undefined' ? chatBorderColorFromURL : null;
				if (borderColorFromURL) return borderColorFromURL;
				const expireTime = localStorage.getItem('chat_expand_expire');
				const isExpired = expireTime ? Date.now() > parseInt(expireTime) : true;
				if (isExpired) return this.chat_border_color || '#000000';
				return localStorage.getItem('chat_border_color') || this.chat_border_color || '#000000';
			})(),
			// pending (적용 전 임시값)
			pendingExpandUse: 'on',
			pendingBorderType: 'color',
			pendingBorderColor: '#000000',
			originalChatBorder: false,
			originalChatBorderColor: '',
			// pickr 관련
			pickrInstance: null,
			_isSyncingPickr: false,
			_pickrChangeClosing: false,
			_pickrTabHandler: null,
			selectVoiceTtsTimer: null,
			submenuTabIndex: -1,
			// confirm modal
			showConfirmModal: false,
			confirmModalMessage: '',
			confirmModalCallback: null,
			confirmModalOldValue: null,
			isConfirming: false,
			// 초기화 플래그 (초기 데이터 로딩 중에는 watcher가 동작하지 않음)
			isInitializing: true,
			isSliding: false,  // 20260527
			isTransitionDisabled: false, // 20260527
			isAgentMode: false,
			hasShownAgentGuide: false,
			agentSessionId: null,
			// search_knowledge RAG 인용 목록
			activeCitations: [],
			uploadedFiles: [],
			fileUploading: false,
			chatAttachmentStatusRetryAttempt: 0,
			// AI 요약 모달
			showSummaryModal: false,
			summaryLoading: false,
			summaryTitle: '',
			summaryContent: '',
			// 종료시 안내 모달
			showEndGuideModal: false,
			summaryId: null,
			// 만족 평가 상태
			showSatisfactionModal: false,
			satisfactionRating: 5,
			satisfactionHoverRating: 0,
			satisfactionComment: '',
			satisfactionSubmitted: false,
			satisfactionError: '',
			// 안내 모달 중복 표시 방지 플래그
			_endGuideShownOnce: false,
			_endGuideMessageCount: 0,
        }
    },
	computed: {
		snsShareOn() {
			return this.re_share === 'on' && typeof window.sns_channels === 'string' && window.sns_channels !== '' && !!window.SnsShare && !!this.re_share_icon;
		},
		formattedTime: function() {
			return dayjs().format(this.loadpagetime);
		},
		isAuth() {
			return this.isChattingAuth === true || this.isChattingAuth === 'true';
		},
		isLoggedIn(){
			// prop이 전달된 경우 우선 사용 (반응형)
			if (this.isLogin !== undefined && this.isLogin !== null) {
				return this.isLogin === true || this.isLogin === 'true';
			}
			// 폴백: localStorage 체크
			if (typeof window.getAuthToken === 'function') {
				return window.getAuthToken() !== null;
			}
			try {
				if (window.parent && window.parent !== window && window.parent.localStorage) {
					return window.parent.localStorage.getItem('chatload_token') !== null;
				}
			} catch (e) {}
			return localStorage.getItem('chatload_token') !== null;
		},
		isRollingEnabled() {
			// Card 타입은 자체 카드 캐러셀 사용하므로 marquee 롤링 비활성
			if (this.useSuggestedQuestionType === 'Card') return false;
			// AI 추천 질문 또는 기본 keyword_items 존재 시 표시
			return this.reRollQs === 'on' &&
			(
				(
					this.aiSuggestedQuestions && Array.isArray(this.aiSuggestedQuestions) &&
					this.aiSuggestedQuestions.length > 0
				) ||

				(
					this.keywordItems && Array.isArray(this.keywordItems) &&
					this.keywordItems.length > 0
				)
			);
		},
		// 카드형 추천질문 활성화
		isCardSuggestedEnabled() {
			return this.useSuggestedQuestionType === 'Card' &&
				this.rollingQuestions &&
				this.rollingQuestions.length > 0;
		},
		// 20260527
		loopRollingQuestions() {
			const list = this.rollingQuestions;
			if (!list || list.length <= 1) return list;
			return [list[list.length - 1], ...list, list[0]];
		},
		// 카드형: 2개씩 묶은 슬라이드 배열
		cardSlides() {
			const list = this.rollingQuestions;
			if (!list || list.length === 0) return [];
			const slides = [];
			for (let i = 0; i < list.length; i += 2) {
				slides.push([list[i], list[i + 1] || null]);
			}
			return slides;
		},
		// 카드형 무한 루프 슬라이드 (첫/마지막 복제)
		loopCardSlides() {
			const slides = this.cardSlides;
			if (!slides || slides.length <= 1) return slides;
			return [slides[slides.length - 1], ...slides, slides[0]];
		},
		trackStyle() {
			const slides = (this.useSuggestedQuestionType === 'Card') ? this.cardSlides : this.rollingQuestions;
			const total = slides.length;
			if (total <= 1) {
				return {
					transform: 'translateX(0%)',
					transition: 'none'
				};
			}
			return {
				transform: `translateX(-${(this.currentRollingIndex + 1) * 100}%)`,
				transition: this.isTransitionDisabled ? 'none' : 'transform 0.3s ease'
			};
		},
		uploadedFileSummary() {
			const files = this.uploadedFiles || [];
			const totalBytes = files.reduce((total, file) => total + Number(file.size || 0), 0);
			return `${files.length}개 · ${this.formatUploadFileSize(totalBytes)} / 300MB`;
		},
	},
	watch: {
		botList: {
			handler() {
				this.updateVoiceModeFromSettings();
			},
			deep: true,
			immediate: true
		},
		theme: {
			handler() {
				this.updateVoiceButtonColor();
				this.updateFontColors();
			},
			deep: true,
			immediate: true
		},
		chatColorAuto: {
			handler() {
				this.updateFontColors();
			},
			immediate: true
		},
		chatNameColor: {
			handler() {
				this.updateFontColors();
			},
			immediate: true
		},
		chatDescColor: {
			handler() {
				this.updateFontColors();
			},
			immediate: true
		},
		voiceMode(newMode, oldMode) {
			if (oldMode === 'webrtc' && newMode !== 'webrtc') {
				this.cleanupWebRTCSession();
			}
		},
		voiceTts(newVal) {
			if (newVal && this.selectedVoiceTts !== newVal) {
				this.selectedVoiceTts = newVal;
			}
		},
		borderColor(newColor) {
			this.updateBorderColor(newColor);
		},
		borderType(newType, oldType) {
			this.updateBorderType(newType);
		},
		pendingBorderColor(newColor) {
			// 저장은 applyAllSettings에서. DOM 업데이트도 적용 시점에만.
		},
		pendingBorderType(newType, oldType) {
			// index3.js에서는 border section이 disabled라 pickr 초기화/동기화 불필요
		},
		expandUse(newVal, oldVal) {
			// 초기화 시점(isInitializing이 true 또는 oldVal이 undefined)에는 동작하지 않음
			if (this.isInitializing || oldVal === undefined) return;
			
			if (newVal !== oldVal) {
				if (this.isConfirming) {
					this.isConfirming = false;
					return;
				}
				
				const message = newVal === 'on' 
					? '채팅창 펼침 기능을 사용하시겠습니까?' 
					: '채팅창 펼침 기능을 미사용하시겠습니까?';
				
				this.isConfirming = true;
				this.showConfirmForExpand(message, newVal);
			}
		},
		messageList: {
			handler() {
				this.$nextTick(() => this.renderAgentCards());
			},
			deep: true
		}
	},
	methods: {
		// 환경설정 라디오 그룹: 방향키는 초점만 이동하고, Space/Enter/클릭으로만 설정 변경
		handleSettingsRadioKeydown(event) {
			const radio = event.target.closest('input[type="radio"]');
			if (!radio) return;
			if (event.key === 'Enter') {
				event.preventDefault();
				radio.click();
				return;
			}
			const deltaMap = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 };
			const delta = deltaMap[event.key];
			if (!delta) return;
			event.preventDefault();
			const radios = Array.from(event.currentTarget.querySelectorAll('input[type="radio"]'));
			const currentIndex = radios.indexOf(radio);
			if (currentIndex === -1 || radios.length < 2) return;
			radios[(currentIndex + delta + radios.length) % radios.length].focus();
		},
		syncPickrButtonColor(hex) {
			const btn = document.querySelector('.pcr-button');
			if (btn) {
				const rgba = this.hexToRgba(hex);
				btn.style.setProperty('--pcr-color', rgba);
			}
		},
		hexToRgba(hex) {
			if (!hex || !hex.startsWith('#')) return 'rgba(0,0,0,1)';
			let h = hex.replace('#', '');
			if (h.length === 3) {
				h = h.split('').map(c => c + c).join('');
			}
			const r = parseInt(h.substring(0, 2), 16);
			const g = parseInt(h.substring(2, 4), 16);
			const b = parseInt(h.substring(4, 6), 16);
			const a = h.length === 8 ? parseInt(h.substring(6, 8), 16) / 255 : 1;
			return `rgba(${r}, ${g}, ${b}, ${a})`;
		},
		hasPendingExpandChanges() {
			return this.pendingExpandUse !== this.expandUse;
		},
		// 펼침 설정만 적용 (테두리는 UI 전용이라 저장 안 함)
		applyExpandSetting() {
			const expandChanged = this.pendingExpandUse !== this.expandUse;
			this.expandUse = this.pendingExpandUse;

			if (!expandChanged) return;

			const today = new Date();
			const expireTime = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1, 0, 0, 0, 0).getTime() - 1;

			const settingsData = {
				type: 'chatSettingsSave',
				chat_expand: this.expandUse,
				chat_border: this.borderType === 'color' ? 'on' : 'off',
				chat_border_color: this.borderColor,
				chat_expand_expire: expireTime.toString()
			};

			if (window.parent && window.parent !== window) {
				window.parent.postMessage(settingsData, '*');
				window.parent.postMessage({ type: 'chatExpandChanged', value: this.expandUse }, '*');
			} else if (window.opener) {
				window.opener.postMessage(settingsData, '*');
				window.opener.postMessage({ type: 'chatExpandChanged', value: this.expandUse }, '*');
			}

			// 펼침 값이 바뀌었으면 채팅창을 닫아서 새 모드로 다시 열리게 함
			window.close();
		},
		// 펼침 설정만 UI 초기화 (pendingExpandUse → 현재 expandUse로 복원)
		resetExpandSettings() {
			this.pendingExpandUse = this.expandUse;
		},
		openChatFilePicker() {
			if (this.fileUploading) return;
			this.$refs.chatFileInput?.click();
		},
		async handleChatFileSelect(event) {
			const files = Array.from(event.target.files || []);
			if (!files.length) return;
			await this.uploadChatFiles(files);
			event.target.value = '';
		},
		getActiveChatAttachmentIds() {
			return (this.uploadedFiles || [])
				.map(file => file.attachment_id)
				.filter(Boolean);
		},
		syncActiveChatAttachmentIds() {
			window.__chatUploadActiveAttachmentIds = this.getActiveChatAttachmentIds();
		},
		mergeUploadedFiles(files) {
			const mergedByName = new Map();
			(this.uploadedFiles || []).forEach(file => {
				if (file && file.name) mergedByName.set(file.name, file);
			});
			(files || []).forEach(file => {
				if (file && file.name) mergedByName.set(file.name, file);
			});
			this.uploadedFiles = Array.from(mergedByName.values());
			this.syncActiveChatAttachmentIds();
		},
		async removeUploadedFile(file) {
			const targetKey = file && (file.attachment_id || file.url);
			if (file?.attachment_id && ['queued', 'processing'].includes(file.processing_status)) {
				const cancelled = await this.cancelChatAttachment(file.attachment_id);
				if (!cancelled) return;
			}
			this.uploadedFiles = (this.uploadedFiles || []).filter(item => {
				return (item.attachment_id || item.url) !== targetKey;
			});
			this.syncActiveChatAttachmentIds();
		},
		async cancelChatAttachment(attachmentId) {
			const formData = new FormData();
			formData.append('attachment_cancel_only', '1');
			formData.append('chat_bot_id', this.chat_bot_id);
			formData.append('db_name', db_name);
			formData.append('mb_id', user_id);
			formData.append('session_id', this.useChatSessionId());
			formData.append('attachment_ids[]', attachmentId);
			try {
				const response = await fetch('/ai/chat_attachment_add.php', { method: 'POST', body: formData });
				const result = JSON.parse(await response.text());
				if (!response.ok || result.status !== 'success') {
					throw new Error(result.message || '첨부파일 취소 요청에 실패했습니다.');
				}
				return true;
			} catch (error) {
				console.error('chat attachment cancel failed:', error);
				this.showChatUploadMessage('첨부파일 취소 요청에 실패했습니다.', 'error');
				return false;
			}
		},
		async uploadChatFiles(files) {
			const maxUploadFiles = 10;
			const maxUploadBytes = 300 * 1024 * 1024;
			const existingFiles = this.uploadedFiles || [];
			const requestTotalBytes = existingFiles.reduce((total, file) => total + Number(file.size || 0), 0) + files.reduce((total, file) => total + file.size, 0);
			if (existingFiles.length + files.length > maxUploadFiles || requestTotalBytes > maxUploadBytes) {
				this.showChatUploadMessage('\uc6a9\ub7c9\uc744 \ucd08\uacfc\ud588\uc2b5\ub2c8\ub2e4.', 'error');
				return;
			}
			const allowedExtensions = ['pdf', 'hwp', 'hwpx', 'xls', 'xlsx', 'ppt', 'pptx', 'doc', 'docx', 'csv', 'txt', 'jpg', 'jpeg', 'png', 'webp', 'gif', 'jfif'];
			const invalidFile = files.find(file => {
				const extension = (file.name.split('.').pop() || '').toLowerCase();
				return !allowedExtensions.includes(extension);
			});
			if (invalidFile) {
				this.showChatUploadMessage('업로드할 수 없는 파일 형식입니다.', 'error');
				return;
			}

			const formData = new FormData();
			formData.append('chat_bot_id', this.chat_bot_id);
			formData.append('db_name', db_name);
			formData.append('mb_id', user_id);
			formData.append('session_id', this.useChatSessionId());
			files.forEach(file => formData.append('files[]', file));

			this.fileUploading = true;
			try {
				const response = await fetch('/ai/chat_attachment_add.php', {
					method: 'POST',
					body: formData
				});
				const responseText = await response.text();
				let result;
				try {
					result = JSON.parse(responseText);
				} catch (parseError) {
					console.error('chat attachment upload invalid response:', {
						status: response.status,
						statusText: response.statusText,
						body: responseText
					});
					throw new Error(`파일 업로드 응답을 확인할 수 없습니다. 상태: ${response.status}`);
				}
				if (!response.ok || result.status !== 'success') {
					console.error('chat attachment upload failed response:', {
						status: response.status,
						statusText: response.statusText,
						result
					});
					throw new Error(result.message || '파일 업로드에 실패했습니다.');
				}
				const newFiles = (result.file_references || []).map((file, index) => ({
					attachment_id: file.attachment_id,
					name: file.subject || file.name,
					size: Number(file.size) || Number(files[index]?.size) || 0,
					url: file.content,
					status: file.status,
					processing_status: file.processing_status || file.status || 'queued',
					progress: Number.isFinite(Number(file.progress)) ? Number(file.progress) : 0,
					progress_stage: file.progress_stage || file.processing_status || file.status || 'queued',
					chunk_count: file.chunk_count
				}));
				this.mergeUploadedFiles(newFiles);
				this.refreshChatAttachmentStatuses();
				this.$nextTick(() => this.scrollToBottom());
			} catch (error) {
				console.error('chat file upload failed:', error);
				this.showChatUploadMessage(error.message || '파일 업로드에 실패했습니다.', 'error');
			} finally {
				this.fileUploading = false;
			}
		},
		showChatUploadMessage(message, type) {
			if (window.toast && typeof window.toast.show === 'function') {
				const durations = typeof TOAST_DURATION !== 'undefined' ? TOAST_DURATION : {};
				const duration = type === 'success' ? durations.SUCCESS : durations.ERROR;
				window.toast.show(message, type, duration || 3000);
				return;
			}
			alert(message);
		},
		formatUploadFileSize(size) {
			const bytes = Number(size) || 0;
			if (bytes >= 1024 * 1024) return `${(bytes / 1024 / 1024).toFixed(1)}MB`;
			if (bytes >= 1024) return `${Math.ceil(bytes / 1024)}KB`;
			return `${bytes}B`;
		},
		uploadStatusLabel(file) {
			const status = typeof file === 'string' ? file : file?.processing_status;
			if (status === 'processing') {
				return '파일 분석 중';
			}
			const labels = {
				queued: '분석 대기 중',
				ready: '파일 첨부 완료',
				error: '처리 실패'
			};
			return labels[status] || '';
		},
		scheduleChatAttachmentStatusRefresh(delayMs = 1000) {
			window.setTimeout(() => this.refreshChatAttachmentStatuses(), delayMs);
		},
		async refreshChatAttachmentStatuses() {
			const attachmentIds = this.getActiveChatAttachmentIds();
			if (!attachmentIds.length) return;
			const formData = new FormData();
			formData.append('attachment_status_only', '1');
			formData.append('chat_bot_id', this.chat_bot_id);
			formData.append('db_name', db_name);
			formData.append('mb_id', user_id);
			formData.append('session_id', this.useChatSessionId());
			attachmentIds.forEach(id => formData.append('attachment_ids[]', id));
			try {
				const response = await fetch('/ai/chat_attachment_add.php', { method: 'POST', body: formData });
				const responseText = await response.text();
				let result;
				try {
					result = JSON.parse(responseText);
				} catch (parseError) {
					console.error('chat attachment status returned non-JSON response:', {
						url: response.url,
						status: response.status,
						statusText: response.statusText,
						body: responseText.slice(0, 500)
					});
					throw new Error('attachment status response was not JSON');
				}
				if (!response.ok || result.status !== 'success') {
					console.error('chat attachment status failed response:', {
						url: response.url,
						status: response.status,
						result
					});
					throw new Error(result.message || 'attachment status response failed');
				}
				this.chatAttachmentStatusRetryAttempt = 0;
				const byId = new Map((result.attachments || []).map(file => [file.attachment_id, file]));
				const completedFiles = [];
				this.uploadedFiles = (this.uploadedFiles || []).map(file => {
					const status = byId.get(file.attachment_id);
					if (status?.processing_status === 'ready' && file.processing_status !== 'ready') {
						completedFiles.push(status.name || file.name);
					}
					return status ? {
						...file,
						processing_status: status.processing_status,
						progress: Number.isFinite(Number(status.progress)) ? Number(status.progress) : file.progress,
						progress_stage: status.progress_stage || status.processing_status
					} : file;
				});
				if (completedFiles.length) {
					const completedLabel = completedFiles.length === 1
						? `${completedFiles[0]} 파일 첨부가 완료되었습니다.`
						: `${completedFiles.length}개 파일 첨부가 완료되었습니다.`;
					this.showChatUploadMessage(completedLabel, 'success');
				}
				if ((result.attachments || []).some(file => ['queued', 'processing'].includes(file.processing_status))) {
					this.scheduleChatAttachmentStatusRefresh(1000);
				}
				return true;
			} catch (error) {
				console.warn('chat attachment status refresh failed:', error);
				const delays = [1000, 2000, 4000, 8000, 15000];
				const attempt = Math.min(this.chatAttachmentStatusRetryAttempt || 0, delays.length - 1);
				this.chatAttachmentStatusRetryAttempt = attempt + 1;
				this.scheduleChatAttachmentStatusRefresh(delays[attempt]);
			}
		},
		updateFontColors() {
			if (this.chatColorAuto === 'off') {
				if (this.chatNameColor) {
					this.theme.header_title_color = 'color : ' + this.chatNameColor;
				}
				if (this.chatDescColor) {
					this.theme.header_desc_color = 'color : ' + this.chatDescColor;
				}
			}
		},
		// 펼침 설정 confirm modal 처리 함수
		showConfirmForExpand(message, newVal) {
			this.showConfirm(message, () => {
				const today = new Date();
				const expireTime = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1, 0, 0, 0, 0).getTime() - 1;
				
				// ✅ postMessage로 설정값 전달 (부모 창에서 localStorage 저장)
				const settingsData = {
					type: 'chatSettingsSave',
					chat_expand: newVal,
					chat_border: this.borderType === 'color' ? 'on' : 'off',
					chat_border_color: this.borderColor,
					chat_expand_expire: expireTime.toString()
				};
				
				if (window.parent && window.parent !== window) {
					window.parent.postMessage(settingsData, '*');
					window.parent.postMessage({ type: 'chatExpandChanged', value: newVal }, '*');
				} else if (window.opener) {
					window.opener.postMessage(settingsData, '*');
					window.opener.postMessage({ type: 'chatExpandChanged', value: newVal }, '*');
				}
			}, newVal === 'on' ? 'off' : 'on');
		},
		resolveVoiceRuntimeMode() {
			if (typeof window === 'undefined') {
				return 'webrtc';
			}
			const configuredMode = window.VOICE_RUNTIME_CONFIG && window.VOICE_RUNTIME_CONFIG.mode;
			return configuredMode === 'stt' ? 'stt' : 'webrtc';
		},
		closeWindow() {
			const needSummary = this.summaryGuide === 'on';
			const needSatisfaction = this.satisfactionUse === 'on';
			if (!needSummary && !needSatisfaction) {
				this.forceCloseWindow();
				return;
			}
			const messages = this.messageList.filter(m => m.type === 'q' || m.type === 'a');
			const totalChars = messages.reduce((sum, m) => sum + (m.text_data ? m.text_data.length : 0), 0);
			const minChars = parseInt(this.summaryMinChars) || 300;

			if (needSummary) {
				if (this._endGuideShownOnce && messages.length <= this._endGuideMessageCount) {
					if (needSatisfaction) {
						this.showSatisfactionModal = true;
					} else {
						this.forceCloseWindow();
					}
					return;
				}
				if (messages.length >= 2 && totalChars >= minChars) {
					this.showEndGuideModal = true;
					this._endGuideShownOnce = true;
					this._endGuideMessageCount = messages.length;
					this.$nextTick(() => {
						const overlayEl = this.$refs.endGuideOverlay;
						if (overlayEl) overlayEl.focus();
					});
					return;
				}
			}
			if (needSatisfaction) {
				if (messages.length >= 2) {
					this.showSatisfactionModal = true;
				} else {
					this.forceCloseWindow();
				}
			} else {
				this.forceCloseWindow();
			}
		},
		forceCloseWindow() {
			// chatLoader.htm에 정리 작업 트리거 → removeClassAabbccdd 전송 및 정리 로직 실행
			window.postMessage('chatForceClose', '*');
			const wbsbtn = document.getElementById('windowbs');
			if (wbsbtn) {
				wbsbtn.classList.remove('on');
				wbsbtn.title = '채팅창 크기 확대';
			}
		},
		showConfirm(message, callback, oldValue) {
			this.confirmModalMessage = message;
			this.confirmModalCallback = callback;
			this.confirmModalOldValue = oldValue;
			this.showConfirmModal = true;
		},
		handleConfirmYes() {
			this.showConfirmModal = false;
			if (this.confirmModalCallback) {
				this.confirmModalCallback();
			}
		},
		handleConfirmNo() {
			this.$nextTick(() => {
				this.showConfirmModal = false;
				if (this.confirmModalOldValue !== null) {
					this.expandUse = this.confirmModalOldValue;
				}
			});
		},
		closeConfirmModal() {
			this.showConfirmModal = false;
			if (this.confirmModalOldValue !== null) {
				this.expandUse = this.confirmModalOldValue;
			}
		},
		updateBorderColor(color) {
			const popcon = document.getElementById('popcon');
			if (popcon && this.borderType === 'color') {
				popcon.style.backgroundColor = color;
			}
		},
		updateBorderType(type) {
			const popcon = document.getElementById('popcon');
			if (popcon) {
				if (type === 'color') {
					popcon.style.backgroundColor = this.borderColor;
					popcon.classList.remove('iframe-style');
				} else {
					popcon.style.backgroundColor = '#ffffff';
					popcon.classList.add('iframe-style');
					this.borderColor = this.chat_border_color || '#000000';
				}
			}
			if (this.pickrInstance) {
				try {
					this.pickrInstance.setOptions({ disabled: type !== 'color' });
				} catch (e) {}
			}
			if (type === 'none') {
				this.syncPickrButtonColor(this.chat_border_color || '#000000');
			}
			this.$emit('update:chat_border', type === 'color' ? 'on' : 'off');
		},
		syncVoiceWebSearchFromSettings() {
			const sourceList = Array.isArray(this.botList)
				? this.botList
				: (window.vueApp?.botList || []);

			const webBot = sourceList.find((bot) => {
				const botId = (bot.bot || '').toLowerCase();
				const botName = (bot.bot_name || '').toLowerCase();
				return (
					botId === 'use_websearch' ||
					botId === 'use_web_search' ||
					botId === 'use_web' ||
					botId.includes('web') ||
					botName.includes('웹')
				);
			});

			const ragBot = sourceList.find((bot) => {
				const botId = (bot.bot || '').toLowerCase();
				const botName = (bot.bot_name || '').toLowerCase();
				return botId === 'use_rag' || botId.includes('rag') || botName.includes('rag') || botName.includes('검색');
			});

			const useWebSearch = webBot ? webBot.type === 'Y' : false;
			const useRag = ragBot ? ragBot.type === 'Y' : true;
			if (typeof window !== 'undefined') {
				window.RAG_RT_CONFIG = {
					...(window.RAG_RT_CONFIG || {}),
					use_rag: useRag,
					use_web_search: useWebSearch,
					metadata: {
						...((window.RAG_RT_CONFIG && window.RAG_RT_CONFIG.metadata) || {}),
						use_rag: useRag,
						use_web_search: useWebSearch
					}
				};
				window.use_rag = useRag ? 'on' : 'off';
				window.search_web = useWebSearch ? 'on' : 'off';
			}
		},
		updateVoiceModeFromSettings() {
			this.syncVoiceWebSearchFromSettings();
			const nextMode = this.resolveVoiceRuntimeMode();
			if (this.voiceMode !== nextMode) {
				this.voiceMode = nextMode;
			}
			if (typeof window !== 'undefined') {
				window.useWebRTCVoice = nextMode === 'webrtc';
			}
		},
		updateVoiceButtonColor() {
			const parsedColor = this.extractColorFromTheme(this.theme && this.theme.btn_background_color);
			if (parsedColor) {
				this.voiceButtonColor = parsedColor;
				this.sttTempMessageColor = parsedColor;
				return;
			}

			if (typeof window !== 'undefined') {
				const sendButton = document.querySelector('.baBar #sendMessagea') ||
					document.querySelector('#sendMessagea');
				if (sendButton) {
					const computedColor = window.getComputedStyle(sendButton).backgroundColor;
					if (computedColor) {
						this.voiceButtonColor = computedColor;
						this.sttTempMessageColor = computedColor;
					}
				}
			}
		},
		extractColorFromTheme(styleText) {
			if (!styleText || typeof styleText !== 'string') {
				return null;
			}

			const hexMatch = styleText.match(/#[0-9a-fA-F]{3,8}/);
			if (hexMatch) {
				return hexMatch[0];
			}

			const rgbMatch = styleText.match(/rgba?\([^)]+\)/);
			if (rgbMatch) {
				return rgbMatch[0];
			}

			const parts = styleText.split(':');
			if (parts.length > 1) {
				return parts[1].replace(/;/g, '').trim();
			}

			return null;
		},
		handleVoiceResult(text) {
			this.insertVoiceText(text);
		},
		async handleVoiceProcessingStart() {
			if (this.voiceMode !== 'stt') {
				return;
			}
			this.isVoiceProcessing = true;
			this.showSttTempMessage();
			this.setSTTInputFlag(false);
		},
		handleVoiceProcessingComplete() {
			this.isVoiceProcessing = false;
			this.hideSttTempMessage();
		},
		showSttTempMessage() {
			if (this.voiceMode !== 'stt') {
				return;
			}
			const color = this.voiceButtonColor || this.getSendButtonColor() || this.sttTempMessageColor;
			this.sttTempMessageColor = color;
			this.sttTempMessageActive = true;
		},
		hideSttTempMessage() {
			this.sttTempMessageActive = false;
		},
		getSendButtonColor() {
			if (typeof window === 'undefined') {
				return null;
			}
			const sendButton = document.querySelector('.baBar #sendMessagea') ||
				document.querySelector('#sendMessagea');
			if (sendButton) {
				const computedColor = window.getComputedStyle(sendButton).backgroundColor;
				if (computedColor && computedColor !== 'rgba(0, 0, 0, 0)' && computedColor !== 'transparent') {
					return computedColor;
				}
			}
			return null;
		},
		setSTTInputFlag(value) {
			this.isSTTInput = value;
			if (typeof window !== 'undefined') {
				window.isSTTInput = value;
			}
		},
		async checkChatLimitsSafe(contextLabel) {
			try {
				const response = await axios.post('check_chat_limits.php', {
					mb_id,
					chat_bot_id
				});
				const data = response?.data;
				if (data && typeof data === 'object' && Object.prototype.hasOwnProperty.call(data, 'status')) {
					return data;
				}
				console.error('[check_chat_limits] Invalid response payload:', {
					context: contextLabel,
					payload: data
				});
				return { status: 'ok', fallback: true, message: '' };
			} catch (error) {
				console.error('[check_chat_limits] Request failed:', {
					context: contextLabel,
					error
				});
				return { status: 'ok', fallback: true, message: '' };
			}
		},
		insertVoiceText(text) {
			if (typeof window !== 'undefined' && window.ttsPlayer) {
				window.ttsPlayer.stop();
			}
			this.messageText = text || '';
			this.hideSttTempMessage();
			this.setSTTInputFlag(true);
			this.$nextTick(() => {
				const textarea = this.$refs.userInput;
				if (textarea) {
					textarea.dispatchEvent(new Event('input', { bubbles: true }));
					textarea.dispatchEvent(new Event('change', { bubbles: true }));
					textarea.focus();
				}
			});
		},
		sendMessageFromSTT() {
			this.setSTTInputFlag(true);
			this.triggerSendButtonFromVoice();
		},
		triggerSendButtonFromVoice() {
			const fakeEvent = {
				preventDefault() {},
				shiftKey: false
			};
			this.sendMessage(fakeEvent);
		},
		triggerAutoTTS() {
			if (!this.isSTTInput) {
				return false;
			}

			const tryFindTTSButton = () => {
				const visibleBotMessages = Array.from(document.querySelectorAll('.message.bot')).filter(msg =>
					msg.style.display !== 'none' && msg.offsetParent !== null
				);

				if (visibleBotMessages.length === 0) {
					console.log('표시된 AI 답변 메시지를 찾을 수 없습니다.');
					return;
				}

				const lastMessage = visibleBotMessages[visibleBotMessages.length - 1];
				const ttsButton = lastMessage.querySelector('[id^="tts-"]') ||
					lastMessage.querySelector('button.ttsdiv') ||
					lastMessage.querySelector('.ttsdiv') ||
					lastMessage.querySelector('.tts-button') ||
					lastMessage.querySelector('button[onclick*="tts"]');

				if (ttsButton) {
					const messageId = ttsButton.id?.replace('tts-', '') ||
						lastMessage.getAttribute('data-message-id') ||
						Date.now().toString();

					if (window._sttTtsTriggeredForMessageId === messageId) {
						console.log('이미 TTS가 트리거된 메시지입니다:', messageId);
						return;
					}
					window._sttTtsTriggeredForMessageId = messageId;
					ttsButton.click();
					console.log('🎵 STT 자동 TTS 트리거 성공:', messageId);
				} else {
					console.warn('TTS 버튼을 찾을 수 없습니다.');
				}
			};

			setTimeout(tryFindTTSButton, 100);
			this.setSTTInputFlag(false);
			return true;
		},
		handleWebRTCAudioStream(stream) {
			if (!stream) {
				if (window.toast) {
					window.toast.show('음성채팅이 종료되었습니다.', 'info', 3000);
				}
				this.cleanupWebRTCSession();
				return;
			}

			this.stopAllTTS();
			this.cleanupWebRTCSession();
			this.activeWebRTCStream = stream;
			this.isWebRTCActive = true;
			if (window.toast) {
				window.toast.show('음성채팅이 시작되었습니다.', 'info', 3000);
			}

			if (typeof stream.getTracks === 'function') {
				stream.getTracks().forEach(track => {
					const onTrackEnded = () => {
						this.handleWebRTCStreamEnded();
					};
					track.__voiceOnEnded = onTrackEnded;
					track.addEventListener('ended', onTrackEnded);
					track.addEventListener('inactive', onTrackEnded);
				});
			}
		},
		handleWebRTCStreamEnded() {
			this.cleanupWebRTCSession();
		},
		handleWebRTCError(error) {
			const message = error?.message || error || '음성 채팅 중 오류가 발생했습니다.';
			console.warn('Voice WebRTC error handled:', message);
			this.cleanupWebRTCSession();
		},
		initPickrColorPicker() {
			const el = document.getElementById('borderColorPicker');
			if (!el) return;

			const init = () => {
				if (typeof window.Pickr === 'undefined') {
					setTimeout(init, 100);
					return;
				}

				// 이미 초기화된 적 있으면 재사용 (show만 호출)
				if (this.pickrInstance) {
					this.showPickrColorPicker();
					return;
				}

				const PICKR_I18N = {
					save: '색상 적용',
					cancel: '색상 선택 취소',
					clear: '색상 초기화',
					palette: '색상 팔레트',
					hue: '색상조',
					opacity: '투명도'
				};

				this.pickrInstance = window.Pickr.create({
					el: '#borderColorPicker',
					theme: 'nano',
					default: this.borderColor || '#000000',
					defaultRepresentation: 'HEXA',
					disabled: this.pendingBorderType !== 'color',
					autoClose: false,
					closeOnScroll: true,
					closeWithKey: ['Escape'],
					appendTo: document.body,
					i18n: {
						'btn:save': PICKR_I18N.save,
						'btn:cancel': PICKR_I18N.cancel,
						'btn:clear': PICKR_I18N.clear,

						'aria:btn:save': PICKR_I18N.save,
						'aria:btn:cancel': PICKR_I18N.cancel,
						'aria:btn:clear': PICKR_I18N.clear,
						'aria:input': '색상 입력',
						'aria:palette': PICKR_I18N.palette,
						'aria:hue': PICKR_I18N.hue,
						'aria:opacity': PICKR_I18N.opacity
					},
					swatches: [
						'#000000', '#ffffff', '#808080',
						'#007aff', '#ff0000', '#ffff00', '#008000'
					],
					components: {
						preview: false,
						opacity: false,
						hue: true,
						interaction: {
							hex: false,
							rgba: false,
							hsla: false,
							hsva: false,
							cmyk: false,
							input: true,
							clear: false,
							save: true
						}
					}
				});

				this.pickrInstance.on('show', () => {
					setTimeout(() => {
						const app = document.querySelector('.pcr-app.visible');
						if (!app) return;

						const focusableEls = app.querySelectorAll(
							'.pcr-palette, .pcr-hue, .pcr-opacity, ' +
							'.pcr-swatches button, ' +
							'.pcr-input, .pcr-save, [tabindex]:not([tabindex="-1"])'
						);
						const focusables = Array.from(focusableEls).filter(el => !el.disabled && el.offsetParent !== null);

						if (focusables.length === 0) return;

						// 첫 번째 포커스 가능 요소에 포커스
						focusables[0].focus();

						// Tab 경계 처리: 첫 번째에서 Shift+Tab → pickr 닫고 trigger로
						//               마지막에서 Tab → pickr 닫고 다음 메뉴로
						this._pickrTabHandler = (e) => {
							if (e.key !== 'Tab') return;
							const activeEl = document.activeElement;

							if (e.shiftKey) {
								// Shift+Tab: 첫 번째 요소에 포커스가 있으면 pickr 닫고 trigger로
								if (focusables[0] === activeEl || !app.contains(activeEl)) {
									e.preventDefault();
									this.hidePickrColorPicker();
									this.$nextTick(() => {
										const input = document.getElementById('borderColorPicker');
										if (input) input.focus();
									});
								}
								// 아니면 기본 Tab 동작 허용 (pickr 내부 역방향 이동)
							} else {
								// Tab: 마지막 요소에 포커스가 있으면 pickr 닫고 다음 메뉴로
								if (focusables[focusables.length - 1] === activeEl) {
									e.preventDefault();
									this.hidePickrColorPicker();
									this.$nextTick(() => {
										const nextTrigger = document.querySelector(
											'.tools-depth1 li .submenu-trigger[aria-controls="themePanel"]'
										);
										if (nextTrigger) {
											nextTrigger.focus();
										}
									});
								}
								// 아니면 기본 Tab 동작 허용 (pickr 내부 순방향 이동)
							}
						};
						app.addEventListener('keydown', this._pickrTabHandler, true);
					}, 50);
				});

				this.pickrInstance.on('change', (color) => {
					if (!color) return;
					const hex = color.toHEXA().toString();
					if (this._isSyncingPickr) return;
					this.pendingBorderColor = hex;
					this.syncPickrButtonColor(hex);
					// change에서는 pickr을 닫지 않음 (사용자가 마음대로 조작하게)
				});

				// SAVE 버튼 클릭 시: 색상 확정 + 포커스 서브메뉴로 이동 + pickr 닫기
				this.pickrInstance.on('save', () => {
					this._pickrChangeClosing = true;
					const resetBtn = document.querySelector('.reset-btn');
					if (resetBtn) resetBtn.focus();
					this.hidePickrColorPicker();
					setTimeout(() => { this._pickrChangeClosing = false; }, 350);
				});

				// 초기 색상 동기화
				if (this.borderColor) {
					this.pickrInstance.setColor(this.borderColor, true);
					this.syncPickrButtonColor(this.borderColor);
				}

				// 초기화만 하고 show는 하지 않음 (클릭했을 때만 show)
			};

			if (document.readyState === 'complete') {
				init();
			} else {
				window.addEventListener('load', init);
			}
		},
		showPickrColorPicker() {
			if (!this.pickrInstance) return;
			this.pickrInstance.show();
		},
		hidePickrColorPicker() {
			if (this.pickrInstance) {
				const app = document.querySelector('.pcr-app');
				if (app && this._pickrTabHandler) {
					app.removeEventListener('keydown', this._pickrTabHandler, true);
					this._pickrTabHandler = null;
				}
				this.pickrInstance.hide();
			}
		},
		initializeVoiceChatBridge() {
			if (this.voiceChatBridge || typeof window === 'undefined' || typeof window.VoiceChatBridge === 'undefined') {
				return;
			}

			this.voiceChatBridge = new window.VoiceChatBridge({
				partialThrottleMs: 80,
				persistDebounceMs: 3000,
				onUserFinal: (payload) => this.handleVoiceBridgeUserFinal(payload),
				onAssistantPartial: (payload) => this.handleVoiceBridgeAssistantPartial(payload),
				onAssistantFinal: (payload) => this.handleVoiceBridgeAssistantFinal(payload),
				onResponseDone: (payload) => this.handleVoiceBridgeResponseDone(payload)
			});

			this.voiceChatBridge.start();
		},
		destroyVoiceChatBridge() {
			if (!this.voiceChatBridge) {
				return;
			}
			this.voiceChatBridge.stop();
			this.voiceChatBridge = null;
			this.voiceBridgeAssistantMessageIdByResponse = {};
			this.clearAllVoiceStreamRenderers();
		},
		scheduleVoiceScrollToBottom() {
			if (this.voiceScrollScheduled) {
				return;
			}
			this.voiceScrollScheduled = true;
			requestAnimationFrame(() => {
				this.voiceScrollScheduled = false;
				this.scrollToBottom();
			});
		},
		ensureVoiceStreamRenderer(messageId) {
			if (!messageId) {
				return null;
			}
			if (!this.voiceStreamRenderStateByMessage[messageId]) {
				this.voiceStreamRenderStateByMessage[messageId] = {
					targetText: '',
					timerId: null
				};
			}
			return this.voiceStreamRenderStateByMessage[messageId];
		},
		startVoiceStreamRenderer(messageId) {
			const state = this.ensureVoiceStreamRenderer(messageId);
			if (!state || state.timerId) {
				return;
			}
			state.timerId = setInterval(() => {
				const targetMessage = this.messageList.find((msg) => msg.id === messageId);
				if (!targetMessage) {
					this.stopVoiceStreamRenderer(messageId);
					return;
				}

				const targetText = state.targetText || '';
				const currentText = targetMessage.text_data || '';
				if (currentText === targetText) {
					if (targetMessage.isComplete) {
						this.stopVoiceStreamRenderer(messageId);
					}
					return;
				}

				if (targetText.length < currentText.length) {
					targetMessage.text_data = targetText;
					this.scheduleVoiceScrollToBottom();
					return;
				}

				const appendText = targetText.slice(
					currentText.length,
					currentText.length + Math.max(1, this.voiceStreamChunkSize)
				);
				targetMessage.text_data = currentText + appendText;
				this.scheduleVoiceScrollToBottom();
			}, Math.max(16, this.voiceStreamRenderIntervalMs));
		},
		setVoiceStreamTarget(messageId, text) {
			const state = this.ensureVoiceStreamRenderer(messageId);
			if (!state) {
				return;
			}
			state.targetText = text || '';
			this.startVoiceStreamRenderer(messageId);
		},
		stopVoiceStreamRenderer(messageId, flush = false) {
			const state = this.voiceStreamRenderStateByMessage[messageId];
			if (!state) {
				return;
			}
			if (state.timerId) {
				clearInterval(state.timerId);
				state.timerId = null;
			}
			if (flush) {
				const targetMessage = this.messageList.find((msg) => msg.id === messageId);
				if (targetMessage) {
					targetMessage.text_data = state.targetText || targetMessage.text_data || '';
				}
			}
			delete this.voiceStreamRenderStateByMessage[messageId];
		},
		clearAllVoiceStreamRenderers() {
			Object.keys(this.voiceStreamRenderStateByMessage).forEach((messageId) => {
				this.stopVoiceStreamRenderer(messageId, false);
			});
			this.voiceStreamRenderStateByMessage = {};
		},
		createVoiceTransientMessage(type, text = '') {
			const now = Date.now();
			return {
				id: `voice_${type}_${now}_${Math.random().toString(36).slice(2, 8)}`,
				type,
				text_data: text,
				created_at: dayjs().format('YYYY-MM-DD HH:mm:ss'),
				eva_type: null,
				eva_items: [],
				eva_comment: '',
				showDirectInput: false,
				showMainEvalPanel: false,
				isComplete: type === 'q',
				isVoiceTransient: true
			};
		},
		handleVoiceBridgeUserFinal(payload = {}) {
			const text = (payload.text || '').trim();
			if (!text) {
				return;
			}

			if (!this.hasAskedQuestion) {
				this.hasAskedQuestion = true;
			}

			const message = this.createVoiceTransientMessage('q', text);
			// 질문 전사는 별도 전사 모델이 보내 이 질문의 답보다 늦게 올 수 있다. 답 말풍선이 먼저 섰으면 그 앞에 끼운다.
			const answerIndex = payload.itemId
				? this.messageList.findIndex((msg) => msg.voiceQuestionItemId === payload.itemId)
				: -1;
			if (answerIndex >= 0) {
				this.messageList.splice(answerIndex, 0, message);
			} else {
				this.messageList.push(message);
			}
			this.$nextTick(() => this.scheduleVoiceScrollToBottom());
		},
		handleVoiceBridgeAssistantPartial(payload = {}) {
			const responseId = payload.responseId || '';
			const text = payload.text || '';
			if (!responseId) {
				return;
			}

			let messageId = this.voiceBridgeAssistantMessageIdByResponse[responseId];
			let targetMessage = messageId
				? this.messageList.find((msg) => msg.id === messageId)
				: null;

			if (!targetMessage) {
				targetMessage = this.createVoiceTransientMessage('a', '');
				targetMessage.isComplete = false;
				targetMessage.voiceResponseId = responseId;
				targetMessage.voiceQuestionItemId = payload.questionItemId || '';
				this.messageList.push(targetMessage);
				this.voiceBridgeAssistantMessageIdByResponse[responseId] = targetMessage.id;
			}

			targetMessage.isComplete = false;
			this.setVoiceStreamTarget(targetMessage.id, text);
			this.$nextTick(() => this.scheduleVoiceScrollToBottom());
		},
		handleVoiceBridgeAssistantFinal(payload = {}) {
			const responseId = payload.responseId || '';
			if (!responseId) {
				return;
			}

			this.handleVoiceBridgeAssistantPartial(payload);
			const messageId = this.voiceBridgeAssistantMessageIdByResponse[responseId];
			const targetMessage = messageId
				? this.messageList.find((msg) => msg.id === messageId)
				: null;

			if (targetMessage) {
				const finalText = (payload.text || '').trim();
				if (finalText) {
					this.setVoiceStreamTarget(targetMessage.id, finalText);
				}
				targetMessage.isComplete = true;
			}
			this.$nextTick(() => this.scheduleVoiceScrollToBottom());
		},
		handleVoiceBridgeResponseDone(payload = {}) {
			const responseId = payload.responseId || '';
			if (!responseId) {
				return;
			}

			const messageId = this.voiceBridgeAssistantMessageIdByResponse[responseId];
			const targetMessage = messageId
				? this.messageList.find((msg) => msg.id === messageId)
				: null;

			if (targetMessage && !targetMessage.isComplete) {
				targetMessage.isComplete = true;
			}

			if (messageId) {
				this.stopVoiceStreamRenderer(messageId, true);
			}

			delete this.voiceBridgeAssistantMessageIdByResponse[responseId];
			this.$nextTick(() => this.scheduleVoiceScrollToBottom());
		},
		setVoiceToolStatus(text) {
			if (this.voiceToolStatusClearTimer) {
				clearTimeout(this.voiceToolStatusClearTimer);
				this.voiceToolStatusClearTimer = null;
			}
			this.voiceToolStatusText = text || '';
		},
		scheduleVoiceToolStatus(text, delayMs = 3000) {
			const nextText = text || '';
			if (!nextText) {
				return;
			}

			if (this.voiceToolStatusText) {
				this.setVoiceToolStatus(nextText);
				return;
			}

			this.voiceToolStatusPendingText = nextText;
			if (this.voiceToolStatusDelayTimer) {
				clearTimeout(this.voiceToolStatusDelayTimer);
			}
			this.voiceToolStatusDelayTimer = setTimeout(() => {
				this.voiceToolStatusDelayTimer = null;
				if (this.voiceToolStatusPendingText) {
					this.setVoiceToolStatus(this.voiceToolStatusPendingText);
				}
			}, Math.max(0, Number(delayMs) || 0));
		},
		clearVoiceToolStatus(delayMs = 0) {
			if (this.voiceToolStatusDelayTimer) {
				clearTimeout(this.voiceToolStatusDelayTimer);
				this.voiceToolStatusDelayTimer = null;
			}
			this.voiceToolStatusPendingText = '';

			if (this.voiceToolStatusClearTimer) {
				clearTimeout(this.voiceToolStatusClearTimer);
				this.voiceToolStatusClearTimer = null;
			}
			if (delayMs > 0) {
				this.voiceToolStatusClearTimer = setTimeout(() => {
					this.voiceToolStatusText = '';
					this.voiceToolStatusClearTimer = null;
				}, delayMs);
				return;
			}
			this.voiceToolStatusText = '';
		},
		handleVoiceRealtimeEvent(event) {
			const detail = event?.detail;
			if (!detail || typeof detail !== 'object') {
				return;
			}

			const raw = detail.raw || {};
			const eventType = detail.type || raw.type || '';
			if (eventType !== 'voice.tool.status') {
				return;
			}

			const state = raw.state || detail.state || '';
			const toolName = raw.tool_name || detail.tool_name || '';
			const message = (raw.message || detail.message || detail.text || '').trim();

			if (state === 'tool_running') {
				const fallback = toolName === 'search_web' ? '외부에서 찾는 중...' : '근거 찾는 중...';
				this.scheduleVoiceToolStatus(message || fallback, 3000);
				return;
			}

			if (state === 'answering') {
				if (this.voiceToolStatusText) {
					this.setVoiceToolStatus('답변 정리 중...');
				}
				return;
			}

			if (state === 'done') {
				this.clearVoiceToolStatus(400);
			}
		},
		stopAllTTS() {
			try {
				Object.values(this.ttsPlayers || {}).forEach(player => {
					if (player && typeof player.stop === 'function') {
						player.stop();
					}
				});
				this.currentPlayingMessageId = null;
				if (typeof window !== 'undefined' && window.ttsPlayer && typeof window.ttsPlayer.stop === 'function') {
					window.ttsPlayer.stop();
				}
			} catch (error) {
				console.warn('TTS 정지 중 오류:', error);
			}
		},
		cleanupWebRTCSession() {
			const hadStream = !!this.activeWebRTCStream;
			const wasActive = this.isWebRTCActive;

			if (this.activeWebRTCStream && typeof this.activeWebRTCStream.getTracks === 'function') {
				this.activeWebRTCStream.getTracks().forEach(track => {
					if (track.__voiceOnEnded) {
						track.removeEventListener('ended', track.__voiceOnEnded);
						track.removeEventListener('inactive', track.__voiceOnEnded);
						delete track.__voiceOnEnded;
					}
					if (typeof track.stop === 'function' && track.readyState !== 'ended') {
						try {
							track.stop();
						} catch (e) {
							console.warn('WebRTC track stop error:', e);
						}
					}
				});
			}

			this.activeWebRTCStream = null;
			this.isWebRTCActive = false;

			if (hadStream || wasActive) {
				this.resetVoiceMicButton();
			}

			if (this.voiceChatBridge && typeof this.voiceChatBridge.reset === 'function') {
				this.voiceChatBridge.reset();
			}

			this.clearAllVoiceStreamRenderers();
		},
		resetVoiceMicButton() {
			this.voiceButtonInstanceId += 1;
		},
		/**
		 * 고유한 session_id 생성
		 */
		generateSessionId() {
			const s = "session_";
		  return s + 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
			  const r = (Math.random() * 16) | 0
			  const v = c === 'x' ? r : (r & 0x3) | 0x8
				
			  return v.toString(16)
			})
		},
		/**
		 * 현재 session_id 반환
		 * - 처음 호출 시: 생성
		 * - 이후: 기존 값 유지
		 */
		// 채팅 전송 시 session_id (다운로드 목록에 기록)
		useChatSessionId() {
			const sessionId = this.getSessionId();
			this.rememberSessionId(sessionId);
			return sessionId;
		},
		// 대화내역 다운로드용: 이 브라우저에서 생성한 session_id 목록 (1년, 최대 300개)
		rememberSessionId(sessionId) {
			if (!sessionId) return;
			try {
				const ids = this.getSavedSessionIds().filter(id => id !== sessionId);
				ids.push(sessionId);
				localStorage.setItem('chat_session_ids', JSON.stringify({
					value: ids.slice(-300),
					expiry: Date.now() + 365 * 24 * 60 * 60 * 1000
				}));
			} catch (e) {}
		},
		getSavedSessionIds() {
			try {
				const data = JSON.parse(localStorage.getItem('chat_session_ids') || 'null');
				if (!data || !Array.isArray(data.value) || (data.expiry && Date.now() > data.expiry)) return [];
				return data.value.filter(id => typeof id === 'string');
			} catch (e) {
				return [];
			}
		},
		getSessionId() {
		  if (!this.currentSessionId) {
			this.currentSessionId = this.generateSessionId()
		  }
		  return this.currentSessionId
		},
		/**
		* session_id 를 localStorage 에 저장
		*/
		saveSessionIdToLocalStorage(sessionId) {
			const data = {
				value: sessionId,
				expiry: Date.now() + 365 * 24 * 60 * 60 * 1000 // 1년
			};
			localStorage.setItem('previous_session_id', JSON.stringify(data));
		},
		/**
		 * localStorage에서 이전 session_id 읽기
		 * @returns {string|null} 이전 session_id 또는 null
		 */
		getPreviousSessionIdFromLocalStorage() {
		  const stored = localStorage.getItem('previous_session_id');
			if (!stored) return null;

			try {
				const data = JSON.parse(stored);
				if (data.expiry && Date.now() > data.expiry) {
					localStorage.removeItem('previous_session_id');
					return null;
				}
				return data.value;
			} catch {
				return null;
			}
		},
		/**
		* 새고로침 /페이지 닫기 전에 현재 session_id 를 localStorage 에 저장
		*/
		handleBeforeUnload() {
			if (this.currentSessionId) {
				this.saveSessionIdToLocalStorage(this.currentSessionId);
			}
		},
		toggleHeadMenu() {
			this.menuOptions.isHeadMenuOpen = !this.menuOptions.isHeadMenuOpen;
        },
		toggleMenu(event) {
			if (event && event.stopPropagation) {
				event.stopPropagation();
			}
			this.menuOptions.isMenuOpen = !this.menuOptions.isMenuOpen;
			this.menuOptions.activeSubmenu = null;
			this.menuOptions.fontPanelVisible = false;
			if (this.selectVoiceTtsTimer) {
				clearTimeout(this.selectVoiceTtsTimer);
				this.selectVoiceTtsTimer = null;
			}
			// 메뉴 닫힐 때 색상선택기도 같이 닫기
			if (!this.menuOptions.isMenuOpen) {
				this.hidePickrColorPicker();
			}
		},
		showSubmenu(index, event) {
			if (event) event.stopPropagation();
			// 메뉴가 닫혔을 때나 막 열린 직후에는 무시 - 열림과 동시에 mouseenter로 서브메뉴가 자동 펼쳐지는 것 방지
			if (!this.menuOptions.isMenuOpen) return;
			if (this.hideTimeout) {
				clearTimeout(this.hideTimeout);
				this.hideTimeout = null;
			}
			if (this.selectVoiceTtsTimer) {
				clearTimeout(this.selectVoiceTtsTimer);
				this.selectVoiceTtsTimer = null;
			}
			if (index === 4) {
				this.menuOptions.fontPanelVisible = false;
			}
			// 항상 요청된 index로 설정 — 3차 메뉴(TTS)는 activeSubmenu가 6/7일 때만 보이므로
			// 다른 index로 바꾸면 자연스럽게 닫힘 (v-show 조건에 따라)
			this.menuOptions.activeSubmenu = index;
		},

		// focusout: 포커스가 현재 li 내부에 있으면 무시, 밖으로 나갔을 때만 닫기
		hideSubmenu(e) {
			// pickr change 이벤트에서 pickr 닫는 중이면 무시 (메뉴까지 닫히지 않게)
			if (this._pickrChangeClosing) return;
			// 포커스가 여전히 현재 li 내부 → 서브메뉴 안에서 Tab 이동 중 → 닫지 않음
			if (e && e.relatedTarget && e.currentTarget && e.currentTarget.contains(e.relatedTarget)) {
				return;
			}
			// 포커스가 pickr 패널 내부로 이동한 경우 → 닫지 않음
			if (e && e.relatedTarget && e.relatedTarget.closest('.pcr-app')) {
				return;
			}
			if (this.hideTimeout) {
				clearTimeout(this.hideTimeout);
			}
			const liEl = e && e.currentTarget;
			this.hideTimeout = setTimeout(() => {
				if (liEl && liEl.contains(document.activeElement)) {
					this.hideTimeout = null;
					return;
				}
				// 지금 포커스가 pickr 패널 내부에 있으면 아무것도 닫지 않음
				if (document.activeElement && document.activeElement.closest('.pcr-app')) {
					this.hideTimeout = null;
					return;
				}
				this.menuOptions.activeSubmenu = null;
				this.hideTimeout = null;
				this.hidePickrColorPicker();
			}, 300);
		},
		// 음성 설정 전용 숨김 (마우스 리브 + focusout 모두 처리)
		hideVoiceSubmenu(e) {
			// 마우스 리브: 3차 메뉴(TTS)가 활성화된 경우 숨기지 않음
			if (!e && this.menuOptions.activeSubmenu === 7) {
				return;
			}
			// focusout: 포커스가 여전히 음성설정 li 내부 → 무시
			if (e && e.relatedTarget && e.currentTarget && e.currentTarget.contains(e.relatedTarget)) {
				return;
			}
			if (this.hideTimeout) {
				clearTimeout(this.hideTimeout);
			}
			// 음성 TTS 선택 후 지연 닫힘 타이머가 남아 있으면 취소
			if (this.selectVoiceTtsTimer) {
				clearTimeout(this.selectVoiceTtsTimer);
				this.selectVoiceTtsTimer = null;
			}
			const liEl = e && e.currentTarget;
			this.hideTimeout = setTimeout(() => {
				// relatedTarget이 null이었던 경우: 지금 activeElement로 재확인
				if (liEl && liEl.contains(document.activeElement)) {
					this.hideTimeout = null;
					return;
				}
				if (this.menuOptions.activeSubmenu === 6 || this.menuOptions.activeSubmenu === 7) {
					this.menuOptions.activeSubmenu = null;
				}
				this.hideTimeout = null;
			}, 300);
		},
		// 음성 TTS 선택
		selectVoiceTts(tts) {
			if (!tts) return;
			this.selectedVoiceTts = tts;
			// 선택된 TTS를 전역 설정에 반영
			if (window.VOICE_RUNTIME_CONFIG) {
				window.VOICE_RUNTIME_CONFIG.voice_tts = tts.toLowerCase();
			}
			// 선택 후 500ms 뒤 메뉴 닫기 — 키보드 방향키 이동으로 change가 계속 발생하면 타이머 재설정됨
			if (this.selectVoiceTtsTimer) clearTimeout(this.selectVoiceTtsTimer);
			this.selectVoiceTtsTimer = setTimeout(() => {
				this.selectVoiceTtsTimer = null;
				// 500ms 사이에 메뉴가 닫혔거나 다른 서브메뉴로 옮겨갔으면 무시
				if (this.menuOptions.activeSubmenu === 7 && this.menuOptions.isMenuOpen) {
					this.toggleMenu();
				}
			}, 500);
		},
		// TTS 라벨 가져오기
		getVoiceTtsLabel(tts) {
			if (window.VOICE_TTS_LABELS && window.VOICE_TTS_LABELS[tts]) {
				return window.VOICE_TTS_LABELS[tts];
			}
			if (this.voiceModelLabels && this.voiceModelLabels[tts]) {
				return this.voiceModelLabels[tts] + ' (' + tts + ')';
			}
			return tts;
		},
		// 음성 미리 듣기 — fun.js 의 재생 함수를 부른다
		playVoiceSample(tts, event) {
			window.playVoiceSample(tts, event.currentTarget);
		},
		// 음성 오류 처리
		handleVoiceError(errorMessage) {
			const message = (typeof errorMessage === 'string' && errorMessage) ? errorMessage : '음성 기능에서 오류가 발생했습니다.';
			console.error('Voice error:', message);
			if (typeof window !== 'undefined' && window.toast) {
				window.toast.show(message, 'error', 5000);
			}
			this.cleanupWebRTCSession();
		},

		closeSetMenu(){
			const wbsbtn = document.getElementById('windowbs');
			this.menuOptions.isMenuOpen = false;
			setTimeout(function(){
				wbsbtn.classList.remove('on');
			}, 500);


		},

		showApiErrorMessage(message) {
			const fallbackMessage = message || "잠시 서비스 이용이 원활하지 않습니다. 잠시 후 다시 시도해주세요.";
			const errorMessage = {
				id: `error-${Date.now()}`,
				type: 'a',
				text_data: fallbackMessage,
				eva_type: null,
				eva_items: [],
				eva_comment: '',
				showDirectInput: false,
				showMainEvalPanel: false,
				isComplete: true,
				isErrorMessage: true,
				created_at: dayjs().format('YYYY-MM-DD HH:mm:ss')
			};
			this.messageList.push(errorMessage);
			this.$nextTick(() => {
				this.scrollToBottom();
			});
		},
		// 인용 팝오버 관련 전역 리스너 제거
		removeCitationListeners() {
			document.removeEventListener('click', this.handleCitationClick);
			document.removeEventListener('keydown', this.handleCitationKeydown);
			window.removeEventListener('resize', this.repositionVisibleCitationTooltips);
			if (this.$refs.chatbox) {
				this.$refs.chatbox.removeEventListener('scroll', this.repositionVisibleCitationTooltips);
			}
			// body에 남은 툴팁 정리
			document.querySelectorAll('.citation-tooltip').forEach((tooltip) => tooltip.remove());
		},
		// http/https 스킴만 허용하는 URL 검증
		citationUrl(value) {
			try {
				const url = new URL(value);
				return ['http:', 'https:'].includes(url.protocol) ? url : null;
			} catch (_) {
				return null;
			}
		},
		// 열려 있는 모든 인용 팝오버를 닫는다. except로 지정한 툴팁은 유지.
		closeCitationPopovers(except = null, restoreFocus = false) {
			document.querySelectorAll('.citation-tooltip.is-open').forEach((tooltip) => {
				if (tooltip === except) return;
				const trigger = document.querySelector(`[data-tooltip-id="${tooltip.id}"]`);
				const containedFocus = restoreFocus && trigger === document.activeElement;
				tooltip.classList.remove('is-open');
				if (trigger) {
					trigger.classList.remove('is-open');
					if (containedFocus) trigger.focus();
					trigger.setAttribute('aria-expanded', 'false');
				}
			});
		},
		// 툴팁이 뷰포트 안에 머무르도록 위치 보정
		positionCitationTooltip(trigger, tooltip) {
			const VIEWPORT_INSET = 12;
			const TOOLTIP_GAP = 8;
			const triggerRect = trigger.getBoundingClientRect();
			const tooltipRect = tooltip.getBoundingClientRect();
			const minimumCenter = VIEWPORT_INSET + tooltipRect.width / 2;
			const maximumCenter = Math.max(
				minimumCenter,
				window.innerWidth - VIEWPORT_INSET - tooltipRect.width / 2,
			);
			const triggerCenter = triggerRect.left + triggerRect.width / 2;
			const resolvedCenter = Math.min(
				Math.max(triggerCenter, minimumCenter),
				maximumCenter,
			);
			const aboveTop = triggerRect.top - tooltipRect.height - TOOLTIP_GAP;
			const belowTop = triggerRect.bottom + TOOLTIP_GAP;
			const preferredTop = aboveTop >= VIEWPORT_INSET ? aboveTop : belowTop;
			const maximumTop = Math.max(
				VIEWPORT_INSET,
				window.innerHeight - VIEWPORT_INSET - tooltipRect.height,
			);
			const resolvedTop = Math.min(
				Math.max(preferredTop, VIEWPORT_INSET),
				maximumTop,
			);
			tooltip.style.setProperty('--citation-tooltip-left', `${resolvedCenter}px`);
			tooltip.style.setProperty('--citation-tooltip-top', `${resolvedTop}px`);
		},
		// 스크롤/리사이즈 시 보이는 툴팁 위치 재계산
		repositionVisibleCitationTooltips() {
			document.querySelectorAll('.citation-tooltip.is-open').forEach((tooltip) => {
				const trigger = document.querySelector(`[data-tooltip-id="${tooltip.id}"]`);
				if (trigger) this.positionCitationTooltip(trigger, tooltip);
			});
		},
		// 단일 인용 참조(<sup class="citation-ref">) 생성
		createCitationReference(item) {
			const ref = document.createElement('sup');
			ref.className = 'citation-ref';
			ref.setAttribute('role', 'presentation');

			const trigger = document.createElement('button');
			trigger.type = 'button';
			trigger.className = 'citation-trigger';
			trigger.textContent = `[${item.index}]`;
			trigger.setAttribute('aria-label', `[${item.index}], 출처 인용 참조`);
			trigger.setAttribute('aria-expanded', 'false');

			const tooltip = document.createElement('span');
			tooltip.className = 'citation-tooltip';
			tooltip.setAttribute('role', 'note');
			tooltip.id = `citation-tooltip-${++this._citationTooltipSequence}`;
			trigger.setAttribute('aria-controls', tooltip.id);
			trigger.setAttribute('data-tooltip-id', tooltip.id);

			const title = document.createElement('span');
			title.className = 'citation-tooltip-title';
			title.id = `${tooltip.id}-title`;
			title.textContent = item.title || `출처 ${item.index}`;
			tooltip.setAttribute('aria-labelledby', title.id);
			tooltip.appendChild(title);

			const url = this.citationUrl(item.url);
			if (url) {
				const source = document.createElement('span');
				source.className = 'citation-tooltip-source';
				source.textContent = url.hostname.replace(/^www\./, '');
				tooltip.appendChild(source);

				const link = document.createElement('a');
				link.className = 'citation-tooltip-link';
				link.href = url.href;
				link.target = '_blank';
				link.setAttribute('rel', 'noopener noreferrer');
				link.textContent = '출처 열기 ↗';
				var hostLabel = url.hostname ? ', ' + url.hostname.replace(/^www\./, '') : '';
				var titleLabel = item.title ? item.title : ('출처 ' + item.index);
				link.setAttribute('aria-label', '출처 열기: ' + titleLabel + hostLabel + ', 새 창에서 열기');
				link.setAttribute('title', '출처 열기: ' + titleLabel + hostLabel + ' (새 창에서 열림)');
				link.addEventListener('click', () => {
					closeTooltip();
					trigger.focus();
				});
				tooltip.appendChild(link);
			} else {
				const source = document.createElement('span');
				source.className = 'citation-tooltip-source';
				source.textContent = '파일 출처';
				tooltip.appendChild(source);
			}

			const openTooltip = () => {
				this.closeCitationPopovers(tooltip);
				this.positionCitationTooltip(trigger, tooltip);
				tooltip.classList.add('is-open');
				trigger.classList.add('is-open');
				trigger.setAttribute('aria-expanded', 'true');
			};
			const closeTooltip = () => {
				tooltip.classList.remove('is-open');
				trigger.classList.remove('is-open');
				trigger.setAttribute('aria-expanded', 'false');
			};

			const closeButton = document.createElement('button');
			closeButton.type = 'button';
			closeButton.className = 'citation-tooltip-close';
			closeButton.textContent = '×';
			closeButton.title = '닫기';
			closeButton.setAttribute('aria-label', '인용 툴팁 닫기');
			closeButton.addEventListener('click', (event) => {
				event.stopPropagation();
				closeTooltip();
				trigger.focus();
			});
			tooltip.appendChild(closeButton);

			trigger.addEventListener('click', (event) => {
				event.stopPropagation();
				const willOpen = !tooltip.classList.contains('is-open');
				if (willOpen) {
					openTooltip();
				} else {
					closeTooltip();
				}
			});

			ref.appendChild(trigger);
			// 툴팁을 body로 이동 — 부모 요소의 transform/filter 영향 차단
			document.body.appendChild(tooltip);
			return ref;
		},
		// 본문의 [n] 텍스트 노드를 찾아 인용 참조 요소로 치환
		enhanceCitations(container, citations) {
			if (!citations?.length) return;
			// 이전에 body에 append 했던 고아 툴팁 정리 (container가 v-html로 교체된 경우 대비)
			container.querySelectorAll('.citation-trigger[data-tooltip-id]').forEach((trigger) => {
				const oldTooltip = document.getElementById(trigger.getAttribute('data-tooltip-id'));
				if (oldTooltip) oldTooltip.remove();
			});
			const byIndex = new Map(citations.map((item) => [Number(item.index), item]));
			const walker = document.createTreeWalker(container, NodeFilter.SHOW_TEXT);
			const nodes = [];
			while (walker.nextNode()) {
				const node = walker.currentNode;
				if (!node.parentElement?.closest('A, CODE, PRE, BUTTON, .citation-ref')
					&& /\[\d+\]/.test(node.nodeValue || '')) {
					nodes.push(node);
				}
			}
			nodes.forEach((node) => {
				const text = node.nodeValue || '';
				const pattern = /\[(\d+)\]/g;
				const fragment = document.createDocumentFragment();
				let lastIndex = 0;
				let changed = false;
				let match;
				while ((match = pattern.exec(text)) !== null) {
					const item = byIndex.get(Number(match[1]));
					if (!item) continue;
					fragment.appendChild(document.createTextNode(text.slice(lastIndex, match.index)));
					fragment.appendChild(this.createCitationReference(item));
					lastIndex = pattern.lastIndex;
					changed = true;
				}
				if (!changed) return;
				fragment.appendChild(document.createTextNode(text.slice(lastIndex)));
				node.replaceWith(fragment);
			});
		},
		handleAskApiError(error) {
			// 의도된 abort는 에러 UI를 표시하지 않음
			if (error && (error.name === 'AbortError' || error.code === 20)) return;
			console.error('Fetch error:', error);
			this.currentLoadingDiv = -1;
			this.loadingChat = false;
			if (this.loadingChatTimer) {
				clearTimeout(this.loadingChatTimer);
				this.loadingChatTimer = null;
			}
			if (this.currentAbortController) {
				this.currentAbortController.abort();
				this.currentAbortController = null;
			}
			const fallbackMessage = "잠시 서비스 이용이 원활하지 않습니다. 잠시 후 다시 시도해주세요.";
			const lastMessage = this.messageList[this.messageList.length - 1];
			if (lastMessage && lastMessage.type === 'a' && !lastMessage.isComplete && !lastMessage.text_data) {
				// A 메시지가 push됐지만 스트림 시작 전 에러
				lastMessage.text_data = fallbackMessage;
				lastMessage.isComplete = true;
				lastMessage.isErrorMessage = true;
				lastMessage.created_at = dayjs().format('YYYY-MM-DD HH:mm:ss');
				lastMessage.showMainEvalPanel = false;
				lastMessage.showDirectInput = false;
				lastMessage.eva_items = [];
				lastMessage.eva_comment = '';
				this.$forceUpdate();
				this.$nextTick(() => this.scrollToBottom());
			} else if (lastMessage && lastMessage.type === 'q') {
				// Q만 렌더된 상태에서 에러 (throw가 try 안에서 발생한 경우)
				// 에러 A 메시지를 새로 push해서 사용자에게 상황 알림
				let errorA = {
					type: 'a',
					text_data: fallbackMessage,
					eva_type: null,
					eva_items: [],
					eva_comment: '',
					showDirectInput: false,
					showMainEvalPanel: false,
					isComplete: true,
					isErrorMessage: true,
					citations: [],
					created_at: dayjs().format('YYYY-MM-DD HH:mm:ss')
				};
				this.messageList.push(errorA);
				this.$forceUpdate();
				this.$nextTick(() => this.scrollToBottom());
			} else {
				this.showApiErrorMessage(fallbackMessage);
			}
		},
		handleAskApiLimits(str) {
			this.currentLoadingDiv = -1;
			this.loadingChat = false;
			if (this.loadingChatTimer) {
				clearTimeout(this.loadingChatTimer);
				this.loadingChatTimer = null;
			}
			if (this.currentAbortController) {
				this.currentAbortController.abort();
				this.currentAbortController = null;
			}
			const fallbackMessage = str;
			const lastMessage = this.messageList[this.messageList.length - 1];
			if (lastMessage && lastMessage.type === 'a' && !lastMessage.isComplete && !lastMessage.text_data) {
				lastMessage.text_data = fallbackMessage;
				lastMessage.isComplete = true;
				lastMessage.isErrorMessage = true;
				lastMessage.created_at = dayjs().format('YYYY-MM-DD HH:mm:ss');
				lastMessage.showMainEvalPanel = false;
				lastMessage.showDirectInput = false;
				lastMessage.eva_items = [];
				lastMessage.eva_comment = '';
				this.$forceUpdate();
				this.$nextTick(() => this.scrollToBottom());
			} else {
				this.showApiErrorMessage(fallbackMessage);
			}
		},
		hideAllMenus() {
			this.menuOptions.isMenuOpen = false;
			this.menuOptions.activeSubmenu = null;
			this.menuOptions.fontPanelVisible = false;
		},

		toggleFontPanel(event) {
			if (event) {
				event.stopPropagation();
			}
			// 만약 열려 있는 것이 상단 폰트 패널이라면, 도구 메뉴의 폰트 패널을 닫도록 설정
			if (!this.menuOptions.fontPanelVisible) {
				this.menuOptions.isMenuOpen = false;
				this.menuOptions.activeSubmenu = null;
			}
			this.menuOptions.fontPanelVisible = !this.menuOptions.fontPanelVisible;
		},
		  handleEnter(event) {
			event.preventDefault();
			this.toggleFontPanel(event);
		  },
		
		updateFontSize(event) {
			const size = this.currentFontSize;
			this.theme.user_font_size = `font-size:${size}px;`;
			this.theme.ai_font_size = `font-size:${size}px;`;
			this.$forceUpdate();

			// localStorage에 저장
			localStorage.setItem('chatFontSize', size);
			
			// 서버에 저장
			this.saveFontSizeToServer(size);
		},

		// 붙이기 로그인시
		updateFontSizeForLogin(size) {
			this.theme.user_font_size = `font-size:${size}px;`;
			this.theme.ai_font_size = `font-size:${size}px;`;
			this.$forceUpdate();
		},
		
		adjustFontSize(action) {
			const step = 1;
			const min = 12;
			const max = 24;
			
			let newSize = this.currentFontSize;

			switch (action) {
				case 'l1':
					newSize = 12; 
					break;
				case 'l2':
					newSize = 15; 
					break;
				case 'l3':
					newSize = 18;
					break;
				case 'l4':
					newSize = 21; 
					break;
				case 'l5':
					newSize = 24;
					break;
				case 'decrease':
					newSize = Math.max(min, this.currentFontSize - step);
					break;
				case 'increase':
					newSize = Math.min(max, this.currentFontSize + step);
					break;
				default:
					newSize = this.currentFontSize;
			}
			
			this.currentFontSize = newSize; 
			this.updateFontSize(); 
		},

		// 글꼴 크기를 서버에 저장
		async saveFontSizeToServer(fontSize) {
			// 사용자가 로그인했는지 확인
			if (!mb_id) return;
			
			try {
				await requestInstance.post('./api/public/save_font_size.php', {
					mb_id,
					chat_bot_id,
					font_size: fontSize
				});
			} catch (error) {
				console.error('글꼴 크기 서버 저장 실패:', error);
			}
		},

		handleGlobalClick(event) {
			const toolsButton = document.getElementById('tools');
			const toolsMenu = document.querySelector('.tools-depth1');
			const fontPanel = document.querySelector('.font-size-controls');
			const fontButton = document.getElementById('tT');
			if (fontPanel && fontButton) {
				if (!fontButton.contains(event.target) && !fontPanel.contains(event.target)) {
					this.menuOptions.fontPanelVisible = false;
				}
			}
			if (toolsButton && toolsMenu) {
				const isClickInsideTools = toolsButton.contains(event.target) || event.target.closest('#tools') !== null;
				// pickr 패널 내부 클릭도 메뉴 닫기 제외
				const isClickInsidePickr = event.target.closest('.pcr-app') !== null;
				if (!isClickInsideTools && !toolsMenu.contains(event.target) && !isClickInsidePickr) {
					this.hideAllMenus();
				}
			}
		},

		reloadPage(){
			// 진행 중인 AI 응답 스트림 강제 종료
			if (this.currentAbortController) {
				this.currentAbortController.abort();
				this.currentAbortController = null;
			}
			this.loadingChat = false;
			this.isSending = false;
			if (this.loadingChatTimer) {
				clearTimeout(this.loadingChatTimer);
				this.loadingChatTimer = null;
			}
			// 현재 세션아이디를 LocalStorage에 저장 
			if (this.currentSessionId) {
				this.saveSessionIdToLocalStorage(this.currentSessionId);
			}
			this.currentSessionId = null;// 세션아이디를 없앰.
			// 채팅 데이터 초기화
			this.messageText = '';
			this.messageList = [];
			this.hasAskedQuestion = false;
			this.currentLoadingDiv = -1;
			this.model_name_from_api = '';
			this.source_from_api = '';
			this.isAgentMode = false;
			this.hasShownAgentGuide = false;
			// 에이전트 세션 초기화 (F5와 동일하게 새 대화로 시작)
			this._agentClient = null;
			this._agentSessionId = null;
			// 파일 첨부 초기화
			this.uploadedFiles = [];
			this.fileUploading = false;
			this.chatAttachmentStatusRetryAttempt = 0;
			this.activeCitations = [];
			this.syncActiveChatAttachmentIds();
			if (this.$refs.chatFileInput) {
				this.$refs.chatFileInput.value = '';
			}
			// TTS 플레이어 정리
			Object.values(this.ttsPlayers).forEach(player => {
				if (player) {
					player.destroy();
				}
			});
			this.ttsPlayers = {};
			this.currentPlayingMessageId = null;
			
			// 메뉴 상태 초기화
			this.hideAllMenus();

			// 시간 다시 로드
			requestInstance.get('./api/public/select_time_from_db.php')
			.then(response_time => {
				this.loadpagetime = dayjs(response_time.data.data).format('YYYY-MM-DD HH:mm:ss');
			})
			.catch(error => {
				console.error('시간 갱신 실패:', error);
			});
			//this.loadpagetime = dayjs().format('YYYY-MM-DD HH:mm:ss');
			
			// 첫 번째 메시지 다시 표시
			this.$nextTick(() => {
				const historyFirst = document.getElementById('history_first');
				if (historyFirst) {
					historyFirst.style.display = 'block';
				}
				this.scrollToBottom();
			});
		},
		
		async generateSummary() {
			const isFailedAnswer = m => m.type === 'a' && (
				m.isErrorMessage === true
				|| m.isComplete === false
				|| !m.text_data
				|| String(m.text_data).includes('오류:')
			);
			// DB에 실제 저장된 메시지만 요약 대상으로 사용 (가이드/에러/임시 ID 제외)
			const getSummaryMessageId = m => {
				const candidate = (m.db_id != null && m.db_id !== '') ? m.db_id : m.id;
				if (candidate == null || candidate === '') return null;
				return /^\d+$/.test(String(candidate).trim()) ? Number(candidate) : null;
			};
			const messages = this.messageList.filter(
				m => (m.type === 'q' || m.type === 'a') && !isFailedAnswer(m) && getSummaryMessageId(m) != null
			);

			if (messages.length < 2) {
				window.toast.show('대화 내용이 부족하여 요약할 수 없습니다.', 'error', 3000);
				return;
			}

			const totalChars = messages.reduce(
				(sum, m) => sum + (m.text_data ? m.text_data.length : 0),
				0
			);

			const minChars = parseInt(this.summaryMinChars) || 300;

			if (totalChars < minChars) {
				window.toast.show(`채팅 내용이 ${minChars}자 이상일 때 AI 요약이 가능합니다.`, 'error', 3000);
				return;
			}

			this.showSummaryModal = true;
			this.summaryLoading = true;
			this.summaryTitle = '';
			this.summaryContent = '';

			try {
				if (!url1) {
					throw new Error('채팅 API base_url 설정이 없습니다.');
				}
				const summaryUrl = '/ai/proxy/summarize.php';
				const timestamp = Date.now();

				const messageIds = [...new Set(
					messages
						.filter(m => m.type === 'a')
						.map(m => getSummaryMessageId(m))
						.filter(id => id != null)
				)];

				if (messageIds.length === 0) {
					this.summaryLoading = false;
					this.showSummaryModal = false;
					if (window.toast) window.toast.show('요약할 대화가 없습니다.', 'info', 3000);
					return;
				}

				const bodyData = {
					timestamp,
					message_ids: messageIds,
					length: this.summaryLength || 'medium'
				};

				// 재요약인 경우에만 summary_id 추가
				if (this.summaryId) {
					bodyData.summary_id = this.summaryId;
				}

				const response = await requestInstance.post(
					summaryUrl,
					bodyData,
					{
						headers: {
							"Content-Type": "application/json"
						}
					}
				);

				const data = response.data;

				if (data && data.status === 'ok') {
					// 새로 생성된 요약 행의 ID 저장
					this.summaryId = data.id || this.summaryId;
					this.summaryTitle = data.title || 'AI 요약';
					this.summaryContent = marked.parse(data.summary || '요약 결과가 없습니다.');
				} else {
					this.summaryTitle = 'AI 요약';
					this.summaryContent = data && data.message? data.message : '요약에 실패했습니다.';
				}
			} catch (error) {
				console.error('AI 요약 실패:', error);
				this.summaryTitle = 'AI 요약';
				this.summaryContent ='요약 생성에 실패했습니다. 다시 시도해 주세요.';
			} finally {
				this.summaryLoading = false;
			}

			if(this.showSummaryModal ){
				this.$nextTick(() => {
					//console.log(this.$refs.retrySummaryModal);
					if (this.$refs.retrySummaryModal) {
						this.$refs.retrySummaryModal.focus()
					}
				})
			}
		},
		closeSummaryModal() {
			this.showSummaryModal = false;
			if (this.satisfactionUse === 'on') {
				this.showSatisfactionModal = true;
				this.$nextTick(() => {
					if (this.$refs.retryEndGuideModal) {
						this.$refs.retryEndGuideModal.focus()
					}
				})
			}else{
				this.$nextTick(() => {
					if (this.$refs.aiSummary) {
						this.$refs.aiSummary.focus()
					}
				})
			}
		},
		cancelSummary() {
			this.showSummaryModal = false;
			this.summaryLoading = false;
			if (this.satisfactionUse === 'on') {
				this.showSatisfactionModal = true;
			}
			/*this.$nextTick(() => {
				const btn = document.getElementById('closeCurrentButton');
				if (btn) btn.focus();
			});*/
			this.$nextTick(() => {
				if (this.$refs.retryEndGuideModal) {
					this.$refs.retryEndGuideModal.focus()
				}
			})
		},
		handleEndGuideClose() {
			this.showEndGuideModal = false;
			if (this.satisfactionUse === 'on') {
				this.showSatisfactionModal = true;
				this.$nextTick(() => {
					if (this.$refs.retryEndGuideModal) {
						this.$refs.retryEndGuideModal.focus()
					}
				})
			} else {
				this.forceCloseWindow();
			}
		},
		handleSatisfactionClose() {
			this.showSatisfactionModal = false;
			this.reloadPage();
			this.forceCloseWindow();
		},
		// 만족 평가 제출
		async submitSatisfaction() {
			this.satisfactionError = '';
			const timestamp = Date.now();
			const sessionId = this.useChatSessionId();
			const ratingScore = parseInt(this.satisfactionRating, 10);
			if (!Number.isInteger(ratingScore) || ratingScore < 0 || ratingScore > 5) {
				this.satisfactionError = '평가 점수가 유효하지 않습니다.';
				if (window.toast) window.toast.show(this.satisfactionError, 'error', 3000);
				return;
			}
			const opinion = (this.satisfactionComment || '').slice(0, 1000);
			const bodyData = {
				timestamp: timestamp,
				contact_ip: (typeof contact_ip !== 'undefined' && contact_ip) ? String(contact_ip) : '',
				device: (typeof device !== 'undefined' && device) ? String(device) : 'p',
				model_name: String(this.model_name_from_api || this.model?.model || ''),
				session_id: sessionId,
				rating_score: ratingScore,
				rating_opinion: opinion
			};
			try {
				const response = await fetch('/ai/proxy/rating.php', {
					method: 'POST',
					headers: { 'Content-Type': 'application/json' },
					body: JSON.stringify(bodyData)
				});
				if (response.status === 409) {
					this.satisfactionSubmitted = true;
					return;
				}
				if (!response.ok) {
					let errorMsg = `평가 제출에 실패했습니다. (${response.status})`;
					try {
						const errData = await response.json();
						if (errData) errorMsg = errData.detail || errData.message || errorMsg;
					} catch (e) {}
					this.satisfactionError = errorMsg;
					if (window.toast) window.toast.show(errorMsg, 'error', 3000);
					return;
				}
				this.satisfactionSubmitted = true;
			} catch (error) {
				this.satisfactionError = '네트워크 오류로 평가 제출에 실패했습니다.';
				if (window.toast) window.toast.show(this.satisfactionError, 'error', 3000);
			}

			this.$nextTick(() => {
				if (this.$refs.aiSummary) {
					this.$refs.aiSummary.focus()
				}
			})
		},
		handleViewReport() {
			this.showEndGuideModal = false;
			this.generateSummary();
		},

		selectTheme(theme) {
			const selectedTheme = this.themeList.find(theme => theme.id === this.theme.id);
			const theme_omit = _.omit(selectedTheme, ['id', 'name', 'description', 'author', 'created_at']);
			this.theme = Object.keys(theme_omit).reduce((acc, key) => {
				let cssKey = "";
				if (key.endsWith("_background_color")) {
					cssKey = "background-color";
				} else if (key.endsWith("_font_family")) {
					cssKey = "font-family";
				} else if (key.endsWith("_font_size")) {
					cssKey = "font-size";
				} else if (key.endsWith("_color")) {
					cssKey = "color";
				}
				const cssValue = `${cssKey}: ${theme_omit[key]};`;
				acc[key] = cssValue;
				return acc;
			}, {});
			this.theme.id = theme.id;
			//this.toggleMenu();
			
        },
		selectInstruction(instruction) {
			this.instruction.id = instruction.id;
			//this.toggleMenu();
        },
		selectModel(model) {
			this.$emit("selectModel", model);
			//this.toggleMenu();
        },
		formatMessage(textData, source, citations) {
			return window.renderAgentContent(textData, { source: source, citations: citations });
		},
		toStudy() {
			window.open(this.study_url, '_blank');
		},

		textareaFocus(){
			if(!this.textareaIsFocus){
				this.textareaIsFocus = true;
				window.parent.postMessage('abcd', '*');
				window.parent.postMessage({ type: 'disable-scroll','abcd':'abcd'}, '*');
			}
		},
		textareaBlur(){
			this.textareaIsFocus = false;
			window.parent.postMessage('abcdBlur', '*');
		},
		/**
		 * 사용자의 AI 기능 사용 가능 여부를 서버에서 확인합니다.
		 * 도배 방지 정책에 따라 차단 여부를 실시간으로 체크합니다.
		 * 
		 * @param {string} mb_id - 사용자 ID
		 * @param {string} chat_bot_id - 챗봇 ID
		 * @param {string} action_type - 작업 유형 ('chat', 'translate', 'search')
		 * @returns {Promise<boolean>} - true: 사용 가능, false: 차단됨 (또는 오류)
		 */
		 async checkSpamPrevention(mb_id, chat_bot_id, action_type) {
			const url = '/ai/spam_prevention.php'; // 백엔드 스팸 체크 API 경로
			try {
				const response = await axios.post(url, {
					mb_id: mb_id,
					chat_bot_id: chat_bot_id,
					action_type: action_type
				}, {
					headers: {
						'Content-Type': 'application/x-www-form-urlencoded'
					}
				});

				const data = response.data;

				// 백엔드 응답 예시: { status: "success", message: "사용 가능" }
				// 또는: { status: "error", message: "10분간 사용 제한" }

				if (!data.is_blocked) {
					console.log(data.message);
					return true; // ✅ 사용 허용
				} else {
					alert(data.message);
					return false; // ❌ 차단됨
				}

			} catch (error) {
				console.error('도배 방지 체크 실패:', error);

				// 네트워크 오류 등으로 체크 불가 → 안전하게 차단
				alert('일시적으로 사용 확인이 불가능합니다. 다시 시도해 주세요.');
				return false;
			}
		},
		toggleAgentMode() {
			// 외부 진입 게이트(선택): 등록돼 있고 false 를 반환하면 진입 보류(게이트가 처리).
			// 게이트 미등록 사이트는 영향 없음 — 기존 동작 그대로 유지(공용 컴포넌트 비오염).
			if (!this.isAgentMode && typeof window.__agentModeGate === 'function') {
				if (window.__agentModeGate() === false) return;
			}
			this.isAgentMode = !this.isAgentMode;
			if (this.isAgentMode) {
				this.showAgentGuideOnce();
			} else {
				this.hasShownAgentGuide = false;
			}
		},
		showAgentGuideOnce() {
			if (this.hasShownAgentGuide) {
				return;
			}
			this.hasShownAgentGuide = true;
			const rawAgentMsg = this.agent_first_msg;
			const agentMsg = this.decodeHtml(rawAgentMsg);
			this.messageList.push({
				id: `schedule_guide_${Date.now()}`,
				type: 'a',
				text_data: agentMsg,
				eva_type: null,
				eva_items: [],
				eva_comment: '',
				showDirectInput: false,
				showMainEvalPanel: false,
				isComplete: true
			});
			if (!this.hasAskedQuestion) {
				this.hasAskedQuestion = true;
			}
			this.$nextTick(() => this.scrollToBottom());
		},
		async sendAgentMessage(messageText, clientAction, qTextOverride) {
			if (this.loadingChat) return;
			if (!window.AsadalAgentConfig || !window.AsadalAgentClient) {
				alert('에이전트 기능이 준비되지 않았습니다.');
				return;
			}

			// sendMessage가 시작한 일반 모드 20초 타이머를 취소 (에이전트 모드는 자체 타임아웃 없이 진행)
			if (this.loadingChatTimer) { clearTimeout(this.loadingChatTimer); this.loadingChatTimer = null; }

			this.loadingChat = true;
			this.currentLoadingDiv = 3;
			this.changeCurrentLoadingDiv();

			var isCardAction = !!clientAction;
			var ts = Date.now() + '_' + Math.random().toString(36).slice(2, 8);

			let agentQ = null;
			if (!isCardAction) {
				agentQ = { id: 'aq_' + ts, type: 'q', text_data: String(messageText || '').trim(), eva_type: null, eva_items: [], eva_comment: '', showDirectInput: false, showMainEvalPanel: true, created_at: dayjs().format('YYYY-MM-DD HH:mm:ss') };
				this.messageList.push(agentQ);
			}

			let agentA = { id: 'aa_' + ts, type: 'a', text_data: '', eva_type: null, eva_items: [], eva_comment: '', showDirectInput: false, showMainEvalPanel: true, isComplete: false, citations: [], created_at: dayjs().format('YYYY-MM-DD HH:mm:ss'), interaction: null, toolStatus: '' };
			this.messageList.push(agentA);
			this._isAnswerStreaming = true;
			let _agentTokenUsage = null;
			let _agentModel = '';

			this.$nextTick(() => { this.scrollToBottom(); });

			try {
				// 에이전트 클라이언트 + 세션은 처음 한 번만 생성하고 재사용
				if (!this._agentClient) {
					this._agentClient = new window.AsadalAgentClient(this.chat_bot_id, (typeof mb_id !== 'undefined' ? mb_id : ''));
				}
				if (!this._agentSessionId) {
					this._agentSessionId = await this._agentClient.ensureSession();
				}

				var cb = {
					onToken: (t) => {
						agentA.text_data += (t || '');
						if (this._agentRenderRaf) cancelAnimationFrame(this._agentRenderRaf);
						this._agentRenderRaf = requestAnimationFrame(() => {
							this.currentLoadingDiv = -1;
							this.$forceUpdate();
							// 답변 출력 중에는 사용자 질문을 채팅 영역 상단에 고정
							this.$nextTick(() => this.pinStreamingQuestion(agentQ));
						});
					},
					onCitations: (cits) => {
						agentA.citations = cits || [];
						this.$forceUpdate();
					},
					onReset: () => {
						agentA.text_data = '';
						agentA.citations = [];
					},
					onToolStart: (name) => {
						var lower = String(name || '').toLowerCase();
						if (lower.indexOf('video') !== -1) {
							this.currentLoadingDiv = 9;
						} else if (lower.indexOf('image') !== -1) {
							this.currentLoadingDiv = 5;
						} else if (lower.indexOf('banner') !== -1) {
							this.currentLoadingDiv = 6;
						} else if (lower.indexOf('music') !== -1) {
							this.currentLoadingDiv = 7;
						} else if (lower.indexOf('search') !== -1 || lower.indexOf('knowledge') !== -1) {
							this.currentLoadingDiv = 8;
						} else {
							this.currentLoadingDiv = 4;
						}
						// changeCurrentLoadingDiv 는 이미 5~9 범위면 자동 사이클링을 건너뜀
						if (window.setAgentToolLoading) window.setAgentToolLoading(name || '');
					},
					onToolEnd: () => {
						this.currentLoadingDiv = -1;
						if (window.clearAgentToolLoading) window.clearAgentToolLoading();
					},
					onThinking: () => {
						this.currentLoadingDiv = 4;
						if (window.setAgentToolLoading) window.setAgentToolLoading('thinking');
					},
					onCard: (interaction) => {
						var id = interaction && interaction.id;
						var owner = id && this.messageList.find(function (m) {
							return m.type === 'a' && m.interaction && m.interaction.id === id;
						});
						if (owner && owner !== agentA) {
							owner.interaction = interaction;
							var c = this.$refs['agentCard_' + owner.id];
							var el = Array.isArray(c) ? c[0] : c;
							if (el) el._agentCardRendered = null;
						} else {
							agentA.interaction = interaction;
						}
						this.$forceUpdate();
						this.$nextTick(() => this.renderAgentCards());
					},
					onCitedAnswer: (ev) => {
						var citedContent = (ev && typeof ev.cited_content === 'string') ? ev.cited_content : '';
						if (citedContent) {
							agentA.text_data = citedContent;
						}
						if (ev && Array.isArray(ev.citations)) {
							agentA.citations = ev.citations;
						}
						this.$forceUpdate();
						// 인용 답변으로 내용이 교체되어도 질문 상단 고정 유지
						if (!agentA.isComplete) {
							this.$nextTick(() => this.pinStreamingQuestion(agentQ));
						}
					},
					onTokenUsage: (tokens) => {
						_agentTokenUsage = tokens || null;
					},
					onDone: (ev) => {
						if (this._agentRenderRaf) { cancelAnimationFrame(this._agentRenderRaf); this._agentRenderRaf = null; }
						agentA.isComplete = true;
						this._isAnswerStreaming = false;
						if (ev && typeof ev.model === 'string') _agentModel = ev.model;
						if (ev && typeof ev.provider === 'string' && !_agentModel) _agentModel = ev.provider;
						// 카드 문구가 일반 텍스트로 나오는 오류 수정
						// if (!agentA.text_data && agentA.interaction && typeof agentA.interaction.body === 'string') {
						// 	agentA.text_data = agentA.interaction.body.trim();
						// }
						// 사용기록 저장은 백엔드에서 수행 — done 이벤트의 message_id를 Q/A에 연결
						if (ev && ev.message_id) {
							agentA.db_id = ev.message_id;
							if (agentQ) agentQ.db_id = ev.message_id;
						}
						this.currentLoadingDiv = -1;
						this.$forceUpdate();
						window.dispatchEvent(new CustomEvent('chat-answer-done'));
					},
					onError: (ev) => {
						agentA.text_data += '\n\n오류: ' + ((ev && ev.message) || '알 수 없는 오류');
						agentA.isComplete = true;
						this._isAnswerStreaming = false;
						this.currentLoadingDiv = -1;
						if (this._agentRenderRaf) { cancelAnimationFrame(this._agentRenderRaf); this._agentRenderRaf = null; }
						this.$forceUpdate();
					},
					onActivity: () => {}
				};

				if (clientAction) {
					await this._agentClient.sendAction(clientAction, cb);
				} else {
					await this._agentClient.chat({ message: messageText || '', callbacks: cb });
				}

				if (!agentA.text_data.trim() && !agentA.interaction) {
					agentA.text_data = '응답이 없습니다.';
					agentA.isComplete = true;
				}
			} catch (err) {
				console.error('[Agent] 스트림 오류:', err);
				agentA.text_data = '오류: ' + ((err && err.message) || '알 수 없는 오류');
				agentA.isComplete = true;
				this.currentLoadingDiv = -1;
				this.$forceUpdate();
			} finally {
				if (this._agentRenderRaf) { cancelAnimationFrame(this._agentRenderRaf); this._agentRenderRaf = null; }
				this.loadingChat = false;
				this._isAnswerStreaming = false;
				if (this.loadingChatTimer) { clearTimeout(this.loadingChatTimer); this.loadingChatTimer = null; }
			}
		},
		renderAgentCards() {
			if (!window.AsadalCards) return;
			var list = this.messageList || [];
			for (var i = 0; i < list.length; i++) {
				var m = list[i];
				if (m.type !== 'a' || !m.interaction) continue;
				var container = this.$refs['agentCard_' + m.id];
				if (!container) continue;
				var el = Array.isArray(container) ? container[0] : container;
				if (!el || el._agentCardRendered === m.interaction.id) continue;
				el.innerHTML = '';
				var ctx = {
					sendAction: (clientAction) => {
						this.sendAgentMessage('', clientAction, this._buildCardQOverride(m.interaction, clientAction));
					},
					refreshInteraction: (interaction) => {
						var agentClient = new window.AsadalAgentClient(this.chat_bot_id, (typeof mb_id !== 'undefined' ? mb_id : ''));
						return agentClient.refreshInteraction(interaction);
					}
				};
				var cardEl = window.AsadalCards.render(m.interaction, ctx);
				if (cardEl) {
					el.appendChild(cardEl);
					el._agentCardRendered = m.interaction.id;
				}
			}
		},
		_buildCardQOverride(interaction, clientAction) {
			if (!clientAction) return '';
			if (clientAction.inputs && typeof clientAction.inputs === 'object') {
				var SENSITIVE = { name: 1, phone: 1, mobile: 1, cell: 1, email: 1, password: 1, pwd: 1, passwd: 1, password_confirm: 1, pwd_confirm: 1, pwd2: 1, password2: 1, confirm_password: 1, id: 1, user_id: 1, username: 1, birth: 1, birthdate: 1, birthday: 1, address: 1, addr: 1, zip: 1, postal: 1, ssn: 1 };
				var fields = (interaction && Array.isArray(interaction.fields)) ? interaction.fields : [];
				var labelMap = {};
				fields.forEach(function (f) { if (f && f.id) labelMap[String(f.id)] = f.label || String(f.id); });
				var pairs = [];
				Object.keys(clientAction.inputs).forEach(function (k) {
					var rawV = clientAction.inputs[k];
					if (rawV == null) return;
					var v = String(rawV).trim();
					if (!v) return;
					var label = labelMap[k] || k;
					if (SENSITIVE[String(k).toLowerCase()] && v.length > 2) {
						v = v.charAt(0) + '***' + v.charAt(v.length - 1);
					} else if (SENSITIVE[String(k).toLowerCase()]) {
						v = '***';
					}
					pairs.push(label + ' : ' + v);
				});
				if (pairs.length) return pairs.join(', ');
			}
			if (clientAction.control_id && interaction && Array.isArray(interaction.options)) {
				for (var i = 0; i < interaction.options.length; i++) {
					if (String(interaction.options[i].id) === String(clientAction.control_id)) {
						var cat = interaction.title || interaction.service || '';
						var label = String(interaction.options[i].label || '');
						return (cat ? cat + ' : ' : '') + label;
					}
				}
			}
			if (clientAction.label && typeof clientAction.label === 'string' && clientAction.label.trim()) {
				return clientAction.label.trim();
			}
			return '';
		},
		async sendMessage(event) {
			if (event.shiftKey) {
				return;
			}
			event.preventDefault();
			this.scrollState = true;
			this.lastScrollTop = document.getElementById('chatbox').scrollHeight;

			const messageText = this.messageText;
			if (!messageText) {
				// 전역 toast 시스템이 있으면 우선 사용
				if (window.toast && typeof window.toast.show === 'function') {
					window.toast.show('내용을 입력해주세요.', 'warning', 3000);
				} else {
					this.showSTTToast('내용을 입력해주세요.', 'warning', 3000);
				}
				document.getElementById('userInput').focus();
				return;
			}

			if(this.loadingChat) {
				if (window.toast && typeof window.toast.show === 'function') {
					window.toast.show('이전 답변을 기다린 후 다시 입력해 주세요.', 'warning', 3000);
				} else {
					this.showSTTToast('이전 답변을 기다린 후 다시 입력해 주세요.', 'warning', 3000);
				}
				//document.getElementById('userInput').focus();
				return;
			}
			this.loadingChat = true;
			// 이전 요청이 아직 진행 중이면 abort하여 동시 스트림 차단
			if (this.currentAbortController) {
				this.currentAbortController.abort();
				this.currentAbortController = null;
				// 이전 스트림의 미완료 AI 메시지 정리
				const abortedA = this.messageList.filter(m => m.type === 'a' && !m.isComplete).pop();
				if (abortedA) {
					abortedA.isComplete = true;
					abortedA.showMainEvalPanel = false;
				}
			}
			const mySeq = ++this._chatRequestSeq;
			// 최초 응답과 스트리밍 도중 모두 마지막 데이터 수신부터 20초를 기다린다.
			const resetChatTimeout = () => {
				if (this.loadingChatTimer) clearTimeout(this.loadingChatTimer);
				this.loadingChatTimer = setTimeout(() => {
					// 이전 요청의 타이머가 새 요청을 abort하지 않도록 seq 확인
					if (mySeq !== this._chatRequestSeq) return;
					// 타임아웃 시 이전 스트림 abort + 미완료 AI 메시지 정리
					if (this.currentAbortController) {
						this.currentAbortController.abort();
						this.currentAbortController = null;
					}
					const lastA = this.messageList.filter(m => m.type === 'a' && !m.isComplete).pop();
					if (lastA) {
						if (!lastA.text_data) {
							lastA.text_data = '응답 시간이 초과되었습니다. 다시 시도해주세요.';
						}
						lastA.isComplete = true;
						lastA.showMainEvalPanel = false;
					} else if (this.messageList[this.messageList.length - 1]?.type === 'q') {
						// 응답 헤더가 오기 전에 시간 초과된 경우에도 안내를 남긴다.
						this.showApiErrorMessage('응답 시간이 초과되었습니다. 다시 시도해주세요.');
					}
					this.currentLoadingDiv = -1;
					this.loadingChat = false;
					this.loadingChatTimer = null;
					this.$forceUpdate();
				}, 20000);
			};
			resetChatTimeout();
			// 사용자가 처음 질문하면 talk 클래스 추가
			if (!this.hasAskedQuestion) {
				this.hasAskedQuestion = true;
			}
			this.messageText = '';

			// === [ASADAL 에이전트 연동] =====================================
			if (this.isAgentMode) {
				if (!window.AsadalAgentConfig || !window.AsadalAgentClient) {
					this.isAgentMode = false;
					alert('에이전트 기능이 준비되지 않았습니다. 페이지를 새로고침해 주세요.');
				} else {
					var agentAllowed = await this.checkSpamPrevention(mb_id, chat_bot_id, 'chat');
					if (!agentAllowed) {
						this.loadingChat = false;
						if (this.loadingChatTimer) { clearTimeout(this.loadingChatTimer); this.loadingChatTimer = null; }
						return;
					}
					// sendAgentMessage 가 loadingChat 을 자체 관리하므로 호출 전 해제
					this.loadingChat = false;
					return this.sendAgentMessage(messageText);
				}
			}
			// =====================================================================

			// =====================================================
			// ✅ UX-first: Q 메시지 즉시 렌더 (Promise.all 전에!)
			// =====================================================
			// 열려 있는 모든 평가 패널 닫기
			this.messageList.forEach(message => {
				if (message.showMainEvalPanel || message.showDirectInput) {
					message.showMainEvalPanel = false;
					message.showDirectInput = false;
				}
			});

			// 로딩 인디케이터 시작
			this.currentLoadingDiv = 1;
			this.changeCurrentLoadingDiv();

			window.SERVER_TIME = null;
			function getNow() { return window.SERVER_TIME; }

			// Q 메시지 즉시 push
			let message_q = {
				id: 'q_' + Date.now() + '_' + Math.random().toString(36).slice(2, 8),
				type: 'q',
				text_data: messageText,
				eva_type: null,
				eva_items: [],
				eva_comment: '',
				showDirectInput: false,
				showMainEvalPanel: true,
				created_at: getNow()
			};
			this.messageList.push(message_q);

			// 입력창 줄이기 + 스크롤 (1회의 $nextTick으로 합침)
			this.$nextTick(() => {
				const textarea = this.$refs.userInput;
				if (textarea && window.autoResize) {
					window.autoResize(textarea);
				}
				this.scrollToBottom();
			});

			const appInstance = window.appHeadInstance;
			const selectedModel = appInstance?.model?.model || this.model?.model;
			// ask 요청은 먼저 시작하고, 체크가 통과된 뒤에 응답 스트림을 화면에 연결한다.
			let fullResponse = "";
			let source_html = ""; // 출처 HTML (cited_answer에서 별도 추적)
			let tokenUsage = null; // 토큰 사용량
			let suggested_questions = []; // 추천질문
			let use_suggested_question_type = this.useSuggestedQuestionType || "Long"; // 추천질문 형식
			let work_contacts_status = null; // 업무연락처 조회 상태
			let work_contacts = []; // 업무연락처 배열
			let work_contacts_html = ''; // 완성된 업무연락처 HTML
			let _streamDoneMessageId = null; // 백엔드 저장된 message_id (done 프레임에서 캡처)
			const timestamp = Date.now();
			const botSource = Array.isArray(appInstance?.botList)
				? appInstance.botList
				: (Array.isArray(this.botList) ? this.botList : []);
			const botSelections = botSource.reduce((acc, item) => {
				if (!item?.bot) {
					return acc;
				}
				return {
					...acc,
					[item.bot]: item.type
				};
			}, {});

			const bodyData = { 
				contact_ip,
				device,
				query: messageText,
				user_inst: this.instruction.id || '', // 원문 대신 지침 ID 전송 (원문은 서버에서 해석)
				model_name: selectedModel,
				timestamp,
				...botSelections,
				session_id: this.useChatSessionId(),  // ✅ session_id 포함 전송
			};
			
			// 모델이 없을 경우 경고
			if (!selectedModel) {
				console.error('❌ [INDEX2 MODEL DEBUG] 모델이 선택되지 않았습니다!', {
					app_model: appInstance?.model,
					this_model: this.model,
					modelList: this.modelList
				});
			}
			if (!url1) {
				this.handleAskApiError(new Error('채팅 API base_url 설정이 없습니다.'));
				return;
			}
			const askUrl = '/ai/proxy/ask.php';
			let askHeaders = {
				"Content-Type": "application/json"
			};
			let askBody = bodyData;

			const askController = new AbortController();
			// 취소/교체된 요청의 지연 응답과 오류는 현재 화면에 반영하지 않는다.
			const isRequestCancelled = () => askController.signal.aborted || mySeq !== this._chatRequestSeq;
			this.currentAbortController = askController;
			resetChatTimeout();
			// fetch + spam 체크 병렬 시작
			const askResponsePromise = fetch(askUrl, {
				method: "POST",
				headers: askHeaders,
				body: JSON.stringify(askBody),
				signal: askController.signal
			}).then(
				response => ({ response }),
				error => ({ error })
			);

			// 도배 방지 체크를 fetch와 병렬로
			const spamCheckPromise = this.checkSpamPrevention(mb_id, chat_bot_id, 'chat');
			const [is_allowed, askResult] = await Promise.all([spamCheckPromise, askResponsePromise]);
			if (isRequestCancelled()) return;
			if (!is_allowed) {
				askController.abort();
				this.currentAbortController = null;
				// ❌ 차단: 이미 렌더된 Q 메시지와 로딩 상태 정리
				this.loadingChat = false;
				if (this.loadingChatTimer) {
					clearTimeout(this.loadingChatTimer);
					this.loadingChatTimer = null;
				}
				// Q 메시지가 messageList 끝에 있으면 제거
				if (this.messageList.length > 0 && this.messageList[this.messageList.length - 1] === message_q) {
					this.messageList.pop();
				}
				return;
			}

			try {
				// askResult 검사를 try 안으로 옮겨서 에러 시 Q+로딩 정리가 가능하도록
				if (askResult.error) {
					throw askResult.error;
				}
				if (!askResult.response.ok) {
					throw new Error(`ask request failed with status ${askResult.response.status}`);
				}

				// askResult를 이미 위에서 가져왔으니 바로 사용
				const response = askResult.response;
				let message_a = {
					id: 'a_' + Date.now() + '_' + Math.random().toString(36).slice(2, 8),
					type: 'a', 
					text_data: '',
					eva_type: null,
					eva_items: [],
					eva_comment: '',
					showDirectInput: false,
					showMainEvalPanel: true,
					isComplete: false,
					citations: [], // search_knowledge RAG 인용 목록
					created_at: getNow()
				};
				this.messageList.push(message_a);
				this._isAnswerStreaming = true;
				const reader = response.body.getReader();
				const decoder = new TextDecoder();
				let _buffer = '';  // SSE partial JSON 버퍼

				const readStream = () => {
					reader.read().then(async ({ done, value }) => {
						if (isRequestCancelled()) return;
						if (!done) resetChatTimeout();
						if (done) {
							this.currentLoadingDiv = -1;
							//보류 중인 쓰로틀 렌더 즉시 실행
							if (this._streamRenderTimer) {
								cancelAnimationFrame(this._streamRenderTimer);
								this._streamRenderTimer = null;
							}

							// 업무연락처 HTML 생성 (done 프레임에서 수신한 경우)
							if (work_contacts_status === 'found' && Array.isArray(work_contacts) && work_contacts.length > 0) {
								work_contacts_html = (typeof window !== 'undefined' && window.buildWorkContactsHtml)
									? window.buildWorkContactsHtml(work_contacts)
									: '';
							}

							// 추천질문 ul 먼저 계산 → UI 완료 처리할 때 바로 붙여줄 수 있게
							if (use_suggested_question_type === 'Card') {
								var suggested_questions_ul = "";
								if (suggested_questions && suggested_questions.length > 0) {
									this.initCardQuestions(suggested_questions);
								}
							} else if(suggested_questions && suggested_questions.length > 0){
								var suggested_questions_ul = `<ul class='addquestion${use_suggested_question_type || ''}'><strong>추천질문</strong>`;
								suggested_questions.forEach(question => {
									suggested_questions_ul += "<li><a href='javascript:void(0);'>"+question+"</a></li>";
								});
								suggested_questions_ul += "</ul>";
							} else {
								var suggested_questions_ul = "";
							}

							// UI 먼저 완료 처리 → 추천질문 포함된 버전으로 즉시 표시
							message_a.text_data = fullResponse + work_contacts_html + source_html + suggested_questions_ul;
							message_a.isComplete = true;
							message_a.showMainEvalPanel = false;
							this._isAnswerStreaming = false;
							this.loadingChat = false;
							if (this.loadingChatTimer) {
								clearTimeout(this.loadingChatTimer);
								this.loadingChatTimer = null;
							}
							this.currentAbortController = null;

							// 사용기록 저장은 백엔드에서 수행 — done 프레임의 message_id를 Q/A에 연결
							if (_streamDoneMessageId) {
								message_q.db_id = _streamDoneMessageId;
								message_a.db_id = _streamDoneMessageId;
							}

							// 백엔드 저장 결과는 받지 않으므로 in-place 업데이트만 수행
							message_a.model = this.get_model(this.model_name_from_api);
							message_a.source = this.source_from_api || '';
							message_a.suggested_questions = suggested_questions;
							this.source_from_api = "";
							this.activeCitations = [];
							this.$forceUpdate();

							if (message_a.citations && message_a.citations.length > 0) {
								this.$nextTick(() => {
									const msgEl = document.getElementById('message_' + message_a.id);
									if (msgEl) {
										const pEl = msgEl.querySelector('p');
										if (pEl) this.enhanceCitations(pEl, message_a.citations);
									}
								});
							}
							this.updateAiSuggestedQuestions(suggested_questions);
							window.dispatchEvent(new CustomEvent('chat-answer-done'));

							// 한도 체크만 수행 (저장은 백엔드에서)
							const limitCheck = await this.checkChatLimitsSafe('post-chat-complete');
							if (isRequestCancelled()) {
								return;
							}

							if (limitCheck.status === "error") {
								if (window.toast) {
									window.toast.show(limitCheck.message, 'error', 6000);
								}
							}
							return;
						}

						// chunk
						let content = '';
						// SSE partial JSON 버퍼 — TCP chunk 경계에서 JSON이 쪼개져도 파싱 가능하게
						_buffer = (_buffer || '') + decoder.decode(value, { stream: true });
						const lines = _buffer.split('\n');
						_buffer = lines.pop();
						
						lines.forEach(chunk => {
							if (chunk.startsWith('data: ')) {
								try {
									const jsonStr = chunk.replace("data: ", "");
									if (jsonStr.trim()) {
										const parsedChunk = JSON.parse(jsonStr);
										if(parsedChunk.type === 'token_usage'){
											tokenUsage = parsedChunk.tokens;
										}
										const chunkContent = typeof parsedChunk.content === 'string' ? parsedChunk.content : '';
										if(chunkContent && parsedChunk.description != "doc_source"){
											content = content + chunkContent;
										}
										if(parsedChunk.model_name){
											this.model_name_from_api = parsedChunk.model_name;
										}
										if(parsedChunk.source && parsedChunk.description == 'doc_source' ){
											this.source_from_api = parsedChunk.source;
										}
										
										// 추천질문add 250627 
										if (parsedChunk.suggested_questions?.length > 0) {
											suggested_questions = parsedChunk.suggested_questions;
										}

										// 추천질문 형식
										use_suggested_question_type = parsedChunk.use_suggested_question_type;

										// 업무연락처 — done 프레임에만 들어감
										if (parsedChunk.done === true && parsedChunk.work_contacts_status) {
											work_contacts_status = parsedChunk.work_contacts_status;
											if (Array.isArray(parsedChunk.work_contacts)) {
												work_contacts = parsedChunk.work_contacts;
											}
										}

										// 사용기록 저장은 백엔드에서 수행 — done 프레임의 message_id를 캡처
										if (parsedChunk.message_id) {
											_streamDoneMessageId = parsedChunk.message_id;
										}

										// Tool 실행 상태 처리 (그림 그리기, 배너 만들기, 음악 만들기, 검색)
										if (parsedChunk.type === 'tool_start' || parsedChunk.type === 'tool_execution_start') {
											const toolName = parsedChunk.name || '';
											this.handleToolRunning(toolName);
										}
										if (parsedChunk.type === 'tool_end') {
											this.handleToolEnd();
										}

										// search_knowledge RAG 인용 수신 — 본문 [n] 툴팁용
										if (parsedChunk.type === 'citations.ready') {
											const citations = Array.isArray(parsedChunk.citations) ? parsedChunk.citations : [];
											message_a.citations = citations;
											this.activeCitations = citations;
										}

										// cited_answer — 서버가 [n] 마커를 이미 삽입한 인용 표기본으로 교체
										// 기존에 이어붙인 content를 버리고 cited_content + source_html(출처 목록)로 통째로 교체
										if (parsedChunk.type === 'cited_answer') {
											const citedContent = typeof parsedChunk.cited_content === 'string' ? parsedChunk.cited_content : '';
											const sourceHtml = typeof parsedChunk.source_html === 'string' ? parsedChunk.source_html : '';
											// source_html을 별도 추적하여 답변-연락처-출처 순서로 정렬
											source_html = sourceHtml;
											if (citedContent) {
												fullResponse = citedContent;
												message_a.text_data = fullResponse + work_contacts_html + source_html;
												content = ''; // ✅ critical: cited_answer가 fullResponse를 교체했으니 content 변수도 비워서 마지막 fullResponse += content에서 중복되지 않도록
											}
											const citations = Array.isArray(parsedChunk.citations) ? parsedChunk.citations : [];
											if (citations.length > 0) {
												message_a.citations = citations;
												this.activeCitations = citations;
											}
										}
									}
								} catch (e) {
									console.error('parse JSON error:', e, 'chunkdata:', chunk);
								}
							}
						});

						fullResponse += content;
						message_a.text_data = fullResponse;
						this.loadingChat = false;
						// 진단·메타데이터·분할 프레임만으로 진행 말풍선을 숨기지 않는다.
						if (fullResponse.trim()) {
							this.currentLoadingDiv = -1;
						}

						// 쓰로틀링된 리렌더링 + 스크롤 (매 토큰마다 $forceUpdate/scrollToBottom/DOM 쿼리 하면 과부하)
						if (!this._streamRenderTimer) {
							this._streamRenderTimer = requestAnimationFrame(() => {
								this._streamRenderTimer = null;
								this.$forceUpdate();
								// 답변 출력 중에는 사용자 질문을 채팅 영역 상단에 고정
								if (!message_a.isComplete) {
									this.$nextTick(() => this.pinStreamingQuestion(message_q));
								}
							});
						}

						// loop
						readStream();
					}).catch(error => {
						if (isRequestCancelled()) return;
						this._isAnswerStreaming = false;
						this.handleAskApiError(error);
						return;
					});
				}
				readStream();
			} catch (error) {
				if (isRequestCancelled()) return;
				this.handleAskApiError(error);
				return;
			}
		},
		changeCurrentLoadingDiv() {
			setTimeout(() => {
				if(this.currentLoadingDiv === -1 || (this.currentLoadingDiv >= 5 && this.currentLoadingDiv <= 9)){
					return;
				}
				this.currentLoadingDiv = 2;
			}, 3000);

			setTimeout(() => {
				if(this.currentLoadingDiv === -1 || (this.currentLoadingDiv >= 5 && this.currentLoadingDiv <= 9)){
					return;
				}
				this.currentLoadingDiv = 3;
			}, 7000);

			setTimeout(() => {
				if(this.currentLoadingDiv === -1 || (this.currentLoadingDiv >= 5 && this.currentLoadingDiv <= 9)){
					return;
				}
				this.currentLoadingDiv = 4;
			}, 11000);		
        },
		// Tool 실행 중 상태 처리
		handleToolRunning(toolName) {
			const toolStatusMap = {
				'generate_image': { status: 5, text: '그림을 그리는 중...' },
				'generate_banner': { status: 6, text: '배너를 만드는 중...' },
				'generate_music': { status: 7, text: '음악을 만드는 중...' },
				'web_search': { status: 8, text: '검색 중...' },
				'search_web': { status: 8, text: '검색 중...' },
				'search_knowledge': { status: 8, text: '지식을 검색 중...' }, // RAG 지식기반 검색 — 검색 UI 재사용
				'generate_video': { status: 9, text: '동영상을 만드는 중...' },
				'generate_video_from_image': { status: 9, text: '동영상을 만드는 중...' }
			};
			
			const matchedTool = Object.keys(toolStatusMap).find(key => 
				toolName.toLowerCase().includes(key) || key.includes(toolName.toLowerCase())
			);
			
			if (matchedTool) {
				this.currentLoadingDiv = toolStatusMap[matchedTool].status;
			} else {
				// 미지원 tool인 경우 기본 상태
				this.currentLoadingDiv = 1;
			}
		},
		// Tool 실행 완료 처리
		handleToolEnd() {
			// Tool 종료 후 답변 작성 상태로 변경
			if (this.currentLoadingDiv >= 5 && this.currentLoadingDiv <= 9) {
				this.currentLoadingDiv = 4;
			}
		},
		// 답변 출력 중 사용자 질문을 채팅 영역 상단에 고정
		pinQuestionToTop(questionId) {
			const chatbox = this.$refs.chatbox || document.getElementById('chatbox');
			if (!chatbox) return;
			const questionEl = document.getElementById('msgq_' + questionId);
			if (!questionEl) return;
			const offset = questionEl.getBoundingClientRect().top - chatbox.getBoundingClientRect().top;
			chatbox.scrollTop += offset;
		},
		pinLastQuestionToTop() {
			const list = this.messageList || [];
			for (let i = list.length - 1; i >= 0; i--) {
				if (list[i] && (list[i].type === 'q' || list[i].type === 'user')) {
					this.pinQuestionToTop(list[i].id);
					return;
				}
			}
		},
		pinStreamingQuestion(question) {
			if (question && question.id) {
				this.pinQuestionToTop(question.id);
			} else {
				this.pinLastQuestionToTop();
			}
		},
		scrollToBottom(force = false) {
			// 답변 출력 중에는 질문 상단 고정을 유지 (하단 자동 스크롤 금지)
			if (this._isAnswerStreaming && !force) return;
			if (force || this.scrollState === true) {
				setTimeout(()=>{
					if (this._isAnswerStreaming && !force) return;
					const container = this.$refs.chatbox;
					if (!container) return;
					
					const distanceToBottom = container.scrollHeight - container.scrollTop - container.clientHeight;
					  if (force || distanceToBottom < 50) {
						container.scrollTop = container.scrollHeight;
					}
				}, 300);
			}
		},
		async getHistory() {
			// 현재 LocalStorage에 저장되어 있는 세션
			let cookie_old_session_id = this.getPreviousSessionIdFromLocalStorage();
			// 현재 세션을 LocalStorage에 저장 
			this.saveSessionIdToLocalStorage(this.currentSessionId);
			// LocalStorage에서 가져온 세션을 현재 세션으로 
			this.currentSessionId = cookie_old_session_id;
			this.scrollState = true;
			this.hasAskedQuestion = true;
			try {
				const response_history = await requestInstance.post('./api/public/select_chating_process_list_own.php', {
					mb_id, 
					chat_time : this.loadpagetime, 
					chat_bot_id,
					session_id : this.currentSessionId+"'",// LocalStorage에서 뽑아서 설정한 현재 세션으로 대화 기록 조회
				});
				// 신규 사용기록 구조(한 행에 user_content/assistant_content) → q/a 메시지로 분리
				response_history.data.data = (response_history.data.data || []).flatMap(row => {
					if (row.type || (row.user_content === undefined && row.assistant_content === undefined)) {
						return [row];
					}
					const recqList = Array.isArray(row.recq) ? row.recq : [];
					const rows = [];
					if (row.user_content) {
						rows.push({
							...row,
							id: 'q_' + row.id,
							db_id: row.id,
							type: 'q',
							text_data: row.user_content,
							eva_type: null,
							eva_items: [],
							eva_comment: '',
							citations: [],
							recq: [],
							suggested_questions: [],
							source: ''
						});
					}
					if (row.assistant_content) {
						let answerText = row.assistant_content;
						if (this.useSuggestedQuestionType !== 'Card' && recqList.length > 0) {
							answerText += `<ul class='addquestion${this.useSuggestedQuestionType || ''}'><strong>추천질문</strong>`;
							recqList.forEach(question => {
								answerText += "<li><a href='javascript:void(0);'>" + question + "</a></li>";
							});
							answerText += "</ul>";
						}
						rows.push({
							...row,
							id: 'a_' + row.id,
							db_id: row.id,
							type: 'a',
							text_data: answerText
						});
					}
					return rows;
				});
				if(response_history.data.data.length > 0){
					this.loadpagetime = response_history.data.data[0].created_at;
					for (const obj of Object.entries(response_history.data.data)) {
						// 평가 관련 속성 초기화
						obj[1].eva_type = obj[1].eva_type || null;  // 평가 유형 (good/bad)

						// eva_items 안전하게 파싱
						try {
							if (obj[1].eva_items) {
								// 이미 객체인 경우 그대로 사용, 문자열인 경우 파싱
								obj[1].eva_items = typeof obj[1].eva_items === 'string' ? 
									JSON.parse(obj[1].eva_items) : obj[1].eva_items;
							} else {
								obj[1].eva_items = [];
							}
						} catch (e) {
							console.error('평가 항목 파싱 오류:', e);
							obj[1].eva_items = [];
						}

						obj[1].eva_comment = obj[1].eva_comment || ''; // 사용자 의견
						obj[1].showDirectInput = false; // 직접입력 창 표시 여부
						obj[1].isHistory = true; // 히스토리에서 불러온 메시지임을 표시

						// 평가가 있으면 평가 패널 표시 설정 (히스토리에서는 수정 불가)
						obj[1].showMainEvalPanel = false;
						
						// 답변 메시지라면 모델 정보 설정
						if ('a'.startsWith(obj[1].type)) {
							obj[1].model = this.get_model(obj[1].model_name);
							obj[1].isComplete = true;
							// recq JSON 디코딩 (카드형 추천질문 복원)
							if (obj[1].recq) {
								try {
									let recq = obj[1].recq;
									if (typeof recq === 'string') {
										recq = JSON.parse(recq);
									}
									if (Array.isArray(recq) && recq.length > 0) {
										obj[1].suggested_questions = recq;
										obj[1].recq = recq;
									} else {
										obj[1].recq = [];
									}
								} catch(e) {
									obj[1].recq = [];
								}
							} else {
								obj[1].recq = [];
							}
						}
					}

					//this.messageList = _.concat(response_history.data.data, this.messageList);
					const historyFirst = document.getElementById('history_first');
					if (historyFirst) {
						historyFirst.style.display = 'none';
					}
					//$('#history_first').remove();
				} else {
					if (window.toast && typeof window.toast.show === 'function') {
						window.toast.show('더 이상 히스토리가 없습니다.', 'info', 3000);
					} else {
						alert('더 이상 히스토리가 없습니다.');
					}
				}
				this.messageList = response_history.data.data;// 세션으로 조회한 내용만 나와야 됨 
				this.$nextTick(() => {
					this.scrollToBottom(true);  // force=true: 히스토리 로드 후 항상 맨밑으로 스크롤
					// 히스토리 로드된 답변에 citations가 있으면 팝오버 적용
					response_history.data.data.forEach((msg) => {
						if (msg.type === 'a' && msg.citations && msg.citations.length > 0) {
							const msgEl = document.getElementById('message_' + msg.id);
							if (msgEl) {
								const pEl = msgEl.querySelector('p');
								if (pEl) this.enhanceCitations(pEl, msg.citations);
							}
						}
					});
					// 카드형 추천질문 복원 (가장 최근 답변의 recq 사용 - 오래된→최신 순서에서 역순 탐색)
					if (this.useSuggestedQuestionType === 'Card') {
						const lastMsg = [...response_history.data.data].reverse().find(m => m.type === 'a' && m.recq && m.recq.length > 0);
						if (lastMsg) {
							this.initCardQuestions(lastMsg.recq);
						}
					}
				});
			} catch (error) {
				console.error(error);
			}
		},
		get_model: function(id) {
			const modelMap = modelList
			  .filter(item => id == item.nicnm)
			  .reduce((map, item) => {
				map[item.ai_id] = {
				  name: item.name,
				  image: item.image
				};
				return map;
			  }, {});
			for (const [key, value] of Object.entries(modelMap)) {
				if (id == key) {
				  return value;
				}
			}
		},
		async saveEvaluation(message) {
			if (!message || !(message.db_id || message.id)) return;
			
			try {
				await requestInstance.post('./api/public/process_eva.php', {
					chat_bot_id,
					message_id: message.db_id || message.id,
					eva_type: message.eva_type,
					eva_items: JSON.stringify(message.eva_items || []),
					eva_comment: message.eva_comment || '',
					mb_id,
					mb_name,
					subjective: (message.eva_type === 'good' ? this.goodSubjective : this.badSubjective) === '1' ? 'Y' : 'N',
					type: 'chatting'
				});
				return true;
			} catch (error) {
				console.error('평가 저장 오류:', error);
				return false;
			}
		},

		async setEvaluation(message, type) {
			// 히스토리에서 불러온 메시지는 평가 불가
			if (message.isHistory) {
				alert('히스토리에서 불러온 메시지는 평가할 수 없습니다.');
				return;
			}

			// 평가 타입을 토글 (같은 걸 누르면 해제)
			if (message.eva_type === type) {
				// 이전 상태 저장
				const previousType = message.eva_type;
				
				// 상태 초기화
				message.eva_type = null;
				message.eva_items = [];
				message.eva_comment = '';
				message.showDirectInput = false;
				message.showMainEvalPanel = true;
				
				// 평가 삭제 요청 전송
				try {
					await requestInstance.post('./api/public/process_eva.php', {
						chat_bot_id,
						message_id: message.db_id || message.id,
						eva_type: 'delete', // 삭제 작업 명시
						previous_type: previousType, // 이전 타입 정보 전달
						mb_id,
						mb_name,
						type: 'chatting'
					});
				} catch (error) {
					console.error('평가 삭제 오류:', error);
				}
			} else {
				// 기존 평가가 있으면 먼저 삭제한 뒤 새 평가 저장
				if (message.eva_type) {
					try {
						await requestInstance.post('./api/public/process_eva.php', {
							chat_bot_id,
							message_id: message.db_id || message.id,
							eva_type: 'delete',
							previous_type: message.eva_type,
							mb_id,
							mb_name,
							type: 'chatting'
						});
					} catch (error) {
						console.error('기존 평가 삭제 오류:', error);
					}
				}

				// 다른 메시지의 평가 패널 모두 닫기
				this.messageList.forEach(msg => {
					if (msg.id !== message.id) {
						msg.showMainEvalPanel = false;
						msg.showDirectInput = false;
					}
				});

				message.eva_type = type;
				message.eva_items = [];
				message.eva_comment = '';
				message.showDirectInput = false;
				
				// 평가 항목이나 주관식이 있는 경우에만 패널 표시
				const hasItems = type === 'good' ? this.goodItems.length > 0 : this.badItems.length > 0;
				const hasSubjective = type === 'good' ? this.goodSubjective === 'on' : this.badSubjective === 'on';
				message.showMainEvalPanel = hasItems || hasSubjective;
				
				// 새 평가 저장
				await this.saveEvaluation(message);

				// DOM 업데이트 후 스크롤 - 타이머 추가로 안정성 향상
				this.$nextTick(() => {
					// 약간의 지연을 두어 DOM이 완전히 업데이트된 후 스크롤하도록 함
					setTimeout(() => {
						const messageElement = document.querySelector(`#message_${message.id}`);
						if (messageElement) {
							const panel = messageElement.querySelector(`.panel${type === 'good' ? '1' : '2'}`);
							if (panel) {
								panel.scrollIntoView({ behavior: 'smooth', block: 'center' });
							} else {
								// 패널을 찾지 못한 경우 메시지 요소 자체로 스크롤
								//messageElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
							}
						}
					}, 100); // 100ms 지연
				});
			}
		},

		closeEvaluationPanel(message) {
			message.showDirectInput = false;
			message.showMainEvalPanel = false;
		},

		showDirectInputPanel(message) {
			message.showMainEvalPanel = false;
			message.showDirectInput = true;
		},

		closeDirectInputPanel(message) {
			message.showDirectInput = false;
			message.showMainEvalPanel = true;
		},

		// 평가 의견 업데이트 함수 추가
		async updateEvaComment(messageOrId) {
			const message = (messageOrId && typeof messageOrId === 'object')
				? messageOrId
				: this.messageList.find(msg => msg.id === messageOrId);
			if (!message) return;
			
			try {
				const success = await this.saveEvaluation(message);
				if (success) {
				} else {
					throw new Error('저장 실패');
				}
			} catch (error) {
				console.error('평가 의견 저장 오류:', error);
				alert('평가 의견을 저장하는 중 문제가 발생했습니다. 잠시 후 다시 시도해주세요.');
			}
		},
		
		submitDirectInput(message) {
			message.showDirectInput = false;
			message.showMainEvalPanel = false; // 평가 전체 닫기

			// 서버에 저장
			this.updateEvaComment(message);
		},

		// 평가 제출
		async submitEva(messageOrId) {
			const message = (messageOrId && typeof messageOrId === 'object')
				? messageOrId
				: this.messageList.find(msg => msg.id === messageOrId);
			if (!message) return;

			// 변경사항 반영 보장
			this.$nextTick(async () => {
				try {
					const success = await this.saveEvaluation(message);
					if (success) {
						// 선택 항목이 있으면 패널 닫기
						if (message.eva_items && message.eva_items.length > 0) {
							message.showDirectInput = false;
							message.showMainEvalPanel = false;
						}
						// 주관식 답변인 경우에도 입력 후 패널 닫기
						else if (message.eva_comment) {
							message.showDirectInput = false;
							message.showMainEvalPanel = false;
						}
					} else {
						throw new Error('저장 실패');
					}
				} catch (error) {
					console.error('평가 제출 오류:', error);
					alert('평가를 제출하는 중 문제가 발생했습니다. 잠시 후 다시 시도해주세요.');
				}
			});
		},
		decodeHtml(html) {
		  // 1. 임시 컨테이너를 생성하여 HTML을 파싱
		  const tempDiv = document.createElement('div');
		  tempDiv.innerHTML = html;

		  // 2. 모든 <font> 태그 처리
		  const fontTags = tempDiv.querySelectorAll('font');
		  fontTags.forEach(font => {
			// face 속성을 font-family 스타일로 변환
			if (font.hasAttribute('face')) {
			  const faceValue = font.getAttribute('face');
			  font.style.fontFamily = faceValue; // 스타일에 font-family 적용
			  font.removeAttribute('face');     // 기존 face 속성 제거
			}

			// size 속성을 font-size 스타일로 변환
			if (font.hasAttribute('size')) {
			  const sizeMap = {
				'1': 'xx-small', '2': 'x-small', '3': 'medium',
				'4': 'large', '5': 'x-large', '6': 'xx-large', '7': 'xxx-large'
			  };
			  const sizeValue = font.getAttribute('size');
			  const fontSize = sizeMap[sizeValue] || 'medium';
			  font.style.fontSize = fontSize; // 스타일에 font-size 적용
			  font.removeAttribute('size');  // 기존 size 속성 제거
			}
		  });

		  // 3. 처리된 HTML 반환 (<font> 태그는 유지하고, 속성만 수정)
		  const txt = document.createElement("textarea");
		  txt.innerHTML = tempDiv.innerHTML;
		  
		  // 4. txt.value에서 face 또는 font-family 값을 추출하여 chatbox에 적용
		  const fontFamilyMatch = txt.value.match(/(?:face="([^"]+)"|font-family:\s*([^;]+))/i);
		  let fontFamilyValue = null;
		  
		  if (fontFamilyMatch) {
			// face 값이 있으면 첫 번째 캡처 그룹, font-family 스타일이 있으면 두 번째 캡처 그룹 사용
			fontFamilyValue = fontFamilyMatch[1] || fontFamilyMatch[2];
		  }

		  if (fontFamilyValue) {
			const chatbox = document.getElementById("chatbox");
			const userInput = document.getElementById("userInput");
			if (chatbox) {
			  setTimeout(() => {
				chatbox.style.fontFamily = fontFamilyValue;
				if (userInput) {
				  userInput.style.fontFamily = fontFamilyValue;
				}
			  }, 500);
			}
		  }
		  return txt.value;
		},
		// SNS 공유: 클릭한 답변의 질문·본문을 버튼의 data-share-*에 넣는다. (주소는 넣지 않음 → 글만 공유)
		// 이 핸들러가 먼저 돌고, 이어서 document에 걸린 sns-share.js가 같은 클릭으로 팝업을 연다.
		prepareShare(event, message, idx) {
			const btn = event.currentTarget;
			let question = '';
			for (let i = idx - 1; i >= 0; i--) {
				const m = this.messageList[i];
				if (m && m.type === 'q') { question = String(m.text_data || '').trim(); break; }
				if (m && m.type === 'a' && m.text_data) break;
			}
			const answer = this.shareAnswerText(message);
			const titleBase = question ? 'Q. ' + question.replace(/\s+/g, ' ') : (this.chat_name || document.title || '');
			const title = titleBase.length > 60 ? titleBase.slice(0, 59) + '…' : titleBase;
			const text = answer.length > 1000 ? answer.slice(0, 999) + '…' : answer;
			// 챗봇 화면은 로그인해야 보이는 주소라 공유하지 않음 (data-share-url이 없으면 sns-share.js가 글만 공유)
			btn.removeAttribute('data-share-url');
			btn.setAttribute('data-share-title', title);
			btn.setAttribute('data-share-text', text);
		},
		// 답변 화면 글자만 뽑기: 인용 번호·버튼·출처 목록은 빼고, 줄바꿈은 살림
		shareAnswerText(message) {
			const src = document.querySelector('#message_' + message.id + ' .message.bot > p');
			if (!src) return String(message.text_data || '').trim();
			const box = document.createElement('div');
			box.style.cssText = 'position:fixed;left:-9999px;top:0;width:600px;white-space:normal;';
			const clone = src.cloneNode(true);
			clone.querySelectorAll('.citation-ref, .citation-tooltip, .no-copy, .sourceTxT, script, style, button').forEach((el) => el.remove());
			clone.querySelectorAll('ol').forEach((ol) => ol.querySelectorAll(':scope > li').forEach((li, i) => li.insertAdjacentText('afterbegin', (i + 1) + '. ')));
			clone.querySelectorAll('ul').forEach((ul) => ul.querySelectorAll(':scope > li').forEach((li) => li.insertAdjacentText('afterbegin', '• ')));
			box.appendChild(clone);
			document.body.appendChild(box);
			let text = clone.innerText || clone.textContent || '';
			box.remove();
			const lines = text.replace(/ /g, ' ').split('\n').map((l) => l.replace(/\s+$/, ''));
			const cutAt = lines.findIndex((l) => /^\s*\**\s*(출처|출처\s*목록|참고\s*문헌|Sources?|References?)\s*\**\s*:?\s*$/i.test(l));
			if (cutAt > 0) lines.length = cutAt;
			return lines.join('\n').replace(/\[\d+\]/g, '').replace(/\n{3,}/g, '\n\n').trim();
		},
		toggleTTS(message) {
			console.log(message);
			// 해당 메시지의 TTS 플레이어가 없으면 생성
			const btnElement = document.querySelector(`#tts-${message.id} .re-icon`);
			if (!this.ttsPlayers[message.id]) {
				this.ttsPlayers[message.id] = new TTSPlayer({
					playPauseSelector: `#tts-${message.id}`,
					playPauseText: { play: '음성', pause: '정지', loading: '로딩중' },
					apiUrlBase: ttsApiUrl,
					useVoiceName: true,
					onPlay: () => {
					btnElement.src = this.state_pause_icon;
						btnElement.alt = "정지";
						btnElement.parentElement.title = "정지";
						this.currentPlayingMessageId = message.id;
					},
					onPause: () => {
						btnElement.src = this.state_play_icon;
					},
					onEnd: () => {
						btnElement.src = this.state_stopped_icon;
						this.currentPlayingMessageId = null;
						btnElement.alt = "음성";
						btnElement.parentElement.title = "음성";
					},
					onError: (error) => {
						console.error('TTS 오류:', error);
						btnElement.src = this.state_stopped_icon;
						this.currentPlayingMessageId = null;
					}
				});
			}

			const ttsPlayer = this.ttsPlayers[message.id];

			if (this.currentPlayingMessageId === message.id) {
				ttsPlayer.stop();
				this.currentPlayingMessageId = null;
			} else {
				// 다른 메시지가 재생 중이면 중지
				if (this.currentPlayingMessageId && this.ttsPlayers[this.currentPlayingMessageId]) {
					this.ttsPlayers[this.currentPlayingMessageId].stop();
				}

				// HTML 태그 및 이모티콘 제거
				const cleanText = marked.parse(message.text_data).replace(/<[^>]*>/g, ''); // HTML 태그 제거
				// 언어 감지 API 호출 (Promise 사용)
				axios.post(`${url1}/lang_detect`, {
					INPUT_TEXT: cleanText
				})
				.then(response => {
					// 감지된 언어 코드 사용
					const detectedLang = response.data || 'ko'; // 기본값은 한국어
				
					// 감지된 언어로 TTS 재생
					ttsPlayer.play(cleanText, detectedLang);
				})
				.catch(error => {
					console.error('언어 감지 오류:', error);
					// 오류 발생 시 기본값으로 한국어 사용
					ttsPlayer.play(cleanText, 'unknown');
				});
			}
		},
		logout() {
			// 전역 로그아웃 함수가 있으면 사용 (완전한 상태 정리)
			if (typeof window.performLogout === 'function') {
				window.performLogout();
				this.reloadPage();
				return;
			}
			// 폴백: 기본 동작
			if (typeof window.removeAuthToken === 'function') {
				window.removeAuthToken();
			} else {
				try {
					localStorage.removeItem('chatload_token');
					if (window.parent && window.parent !== window && window.parent.localStorage) {
						window.parent.localStorage.removeItem('chatload_token');
					}
				} catch (e) {
					localStorage.removeItem('chatload_token');
				}
			}
			if (window.vueApp?.updateAuthStatus) {
				window.vueApp.updateAuthStatus(false);
			}
			
			this.reloadPage();
			showLoginModal();
		},
		// 20260527
		// 롤링 추천질문 초기화
		initRollingQuestions() {
			if (this.reRollQs !== 'on' && this.useSuggestedQuestionType !== 'Card') return;
			
			let questions = [];
			
			// AI 동적 추천 질문 우선 사용
			if (this.aiSuggestedQuestions && Array.isArray(this.aiSuggestedQuestions) && this.aiSuggestedQuestions.length > 0) {
				questions = this.aiSuggestedQuestions;
			}
			// AI 질문이 없으면 기본 keyword_items 사용 (카드/롤링 모두)
			else if (this.keywordItems && Array.isArray(this.keywordItems) && this.keywordItems.length > 0) {
				const count = parseInt(this.useSuggestedCount) || 3;
				questions = this.keywordItems.slice(0, count);
			}
			
			// 카드 모드이고 초기 로드면 initCardQuestions로 처리
			if (this.useSuggestedQuestionType === 'Card' && questions.length > 0) {
				this.initCardQuestions(questions);
				return;
			}
			
			this.rollingQuestions = questions;
			this.currentRollingIndex = 0;
			this.isRollingPlaying = true;
			
			this.startMarqueeInterval();
		},
		// 자동 롤링 시작
		startMarqueeInterval() {
		  this.stopMarqueeInterval();
		  
		  const slideCount = (this.useSuggestedQuestionType === 'Card') ? this.cardSlides.length : this.rollingQuestions.length;
		  if (slideCount > 1) {
			this.marqueeInterval = setInterval(() => {
			  if (this.isRollingPlaying && !this.isSliding) {
				this.moveSlide();
			  }
			}, this.IntervalSpeed);
		  }
		},
		// 자동 롤링 정지
		stopMarqueeInterval() {
			if (this.marqueeInterval) {
				clearInterval(this.marqueeInterval);
				this.marqueeInterval = null;
			}
		},
		// 슬라이드 이동
		moveSlide() {
		  this.nextRollingQuestion();
		},
		// 다음 추천질문으로 이동
		nextRollingQuestion() {
		  if (this.isSliding) return;
		  const total = (this.useSuggestedQuestionType === 'Card') ? this.cardSlides.length : this.rollingQuestions.length;
		  if (total <= 1) return;

		  this.isSliding = true;
		  const target = this.currentRollingIndex + 1;

		  // 1. 애니메이션 ON 상태로 다음으로 이동
		  this.isTransitionDisabled = false;
		  this.currentRollingIndex = target;

		  // 2. 마지막에 도달하면 -> 애니메이션 끝난 후 점프
		  if (target >= total) {
			setTimeout(() => {
			  // ✅ 애니메이션을 끈 후 점프 (이것이 핵심)
			  this.isTransitionDisabled = true;
			  this.currentRollingIndex = 0;

			  // ✅ Vue가 DOM을 업데이트할 시간을 확보
			  setTimeout(() => {
				this.isTransitionDisabled = false;
			  }, 20);

			}, 300); // ✅ 애니메이션이 끝나는 0.3초 후 실행
		  }

		  // 3. 잠금 해제 & 타머 리셋
		  setTimeout(() => {
			this.isSliding = false;
			this.startMarqueeInterval();
		  }, 320);
		},

		// 이전 추천질문으로 이동
		prevRollingQuestion() {
		  if (this.isSliding) return;
		  const total = (this.useSuggestedQuestionType === 'Card') ? this.cardSlides.length : this.rollingQuestions.length;
		  if (total <= 1) return;

		  this.isSliding = true;
		  const target = this.currentRollingIndex - 1;

		  // 애니메이션 켜진 상태로 이동
		  this.isTransitionDisabled = false;
		  this.currentRollingIndex = target;

		  // 첫 페이지에서 앞으로 갈 때 → 뒤로 순간이동
		  if (target < 0) {
			setTimeout(() => {
			  // 애니메이션 끄고 순간이동
			  this.isTransitionDisabled = true;
			  this.currentRollingIndex = total - 1;

			  // Vue 렌더링 확보
			  setTimeout(() => {
				this.isTransitionDisabled = false;
			  }, 20);

			}, 300);
		  }

		  // 잠금 해제
		  setTimeout(() => {
			this.isSliding = false;
			this.startMarqueeInterval();
		  }, 320);
		},
		// 재생/일시정지 토글
		toggleRollingPlay() {
		  if (this.isSliding) return;
		  this.isRollingPlaying = !this.isRollingPlaying;
		},
		// 롤링 질문 클릭 시 전송
		handleRollingQuestionClick() {
			if (this.rollingQuestions.length > 0) {
				this.sendSuggestedQuestion(this.rollingQuestions[this.currentRollingIndex]);
			}
		},
		// 카드형 추천질문 초기화
		initCardQuestions(questions) {
			if (!Array.isArray(questions) || questions.length === 0) return;
			
			this.rollingQuestions = questions;
			this.currentRollingIndex = 0;
			this.isRollingPlaying = true;
			this.isTransitionDisabled = true;
			
			this.$nextTick(() => {
				this.isTransitionDisabled = false;
			});
			
			this.startMarqueeInterval();
		},
		// 카드 슬라이드 클릭 (0:왼쪽, 1:오른쪽)
		handleCardSlideClick(side) {
			const slide = this.cardSlides[this.currentRollingIndex];
			if (slide && slide[side]) {
				this.sendSuggestedQuestion(slide[side]);
			}
		},
		// AI 동적 추천 질문 업데이트
		updateAiSuggestedQuestions(questions) {

			// chat_use_ai_qr가 'on'이거나 Card 모드인 경우 동작
			if (this.chatUseAiQr !== 'on' && this.useSuggestedQuestionType !== 'Card') {
				return;
			}
			
			if (Array.isArray(questions) && questions.length > 0) {
				this.aiSuggestedQuestions = questions;
				this.$emit('update-suggested-questions', questions);
				this.initRollingQuestions();
			}
		},
		// 추천질문 클릭 시 해당 질문을 자동으로 전송하는 함수 add 250627
		sendSuggestedQuestion(question) {
			this.messageText = question;
			this.sendMessage({ preventDefault: () => {}, shiftKey: false });
		},
		/**
		 * data-chat-send 속성이 있는 요소 클릭 시 해당 값을 질문으로 전송
		 * WYSIWYG 에디터에서 버튼/링크에 data-chat-send="질문내용" 넣으면 동작
		 */
		handleDataChatSendClick(e) {
			if (this.isSending || this.loadingChat) return;
			const target = e.target.closest('[data-chat-send]');
			if (!target) return;
			e.preventDefault();
			e.stopPropagation();
			const question = (target.getAttribute('data-chat-send') || '').trim();
			if (!question) return;
			this.sendSuggestedQuestion(question);
		},
		handleAClick(event) {
          // 클릭된 요소가 addquestion 클래스의 ul 하위 li인지 확인
          const liElement = event.target.closest('ul[class^="addquestion"] > li');
          if (liElement) {
            event.preventDefault();
            // li 요소 내의 모든 a 태그 찾기
            const aTags = liElement.querySelectorAll('a');
            // 모든 a 태그의 텍스트를 리버스 처리
            aTags.forEach(aTag => {
              const originalText = aTag.textContent;
              this.sendSuggestedQuestion(originalText);
            });
          }
        },
		
		showSTTToast(message, type = 'error', duration = 4000) {
			// 전역 toast 시스템이 있으면 우선 사용 (chat.htm과 통일성 확보)
			if (window.toast && typeof window.toast.show === 'function') {
				window.toast.show(message, type, duration);
				return;
			}
			
			// 전역 toast가 없으면 자체 toast 시스템 사용
			// 토스트 컨테이너 확인 및 생성
			let container = document.getElementById('stt-toast-container');
			if (!container) {
				container = document.createElement('div');
				container.id = 'stt-toast-container';
				container.style.cssText = `
					position: fixed;
					bottom: 140px;
					right: 20px;
					z-index: 10000;
					display: flex;
					flex-direction: column;
					gap: 10px;
					pointer-events: none;
				`;
				document.body.appendChild(container);
			}
			
			// 토스트 메시지 생성
			const toast = document.createElement('div');
			const icon = this.getSTTToastIcon(type);
			const color = this.getSTTToastColor(type);
			
			toast.style.cssText = `
				background: ${color.background};
				color: ${color.text};
				padding: 12px 16px;
				border-radius: 8px;
				box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
				display: flex;
				align-items: center;
				gap: 8px;
				font-size: 14px;
				line-height: 1.4;
				max-width: 350px;
				word-wrap: break-word;
				opacity: 0;
				transform: translateX(100%);
				transition: all 0.3s ease;
				pointer-events: auto;
				cursor: pointer;
			`;
			
			toast.innerHTML = `
				<span style="font-size: 16px;">${icon}</span>
				<span>${message}</span>
			`;
			
			// 컨테이너에 추가
			container.appendChild(toast);
			
			// 애니메이션 효과
			setTimeout(() => {
				toast.style.opacity = '1';
				toast.style.transform = 'translateX(0)';
			}, 10);
			
			// 자동 제거
			setTimeout(() => {
				toast.style.opacity = '0';
				toast.style.transform = 'translateX(100%)';
				setTimeout(() => {
					if (toast.parentNode) {
						toast.parentNode.removeChild(toast);
					}
				}, 300);
			}, duration);
			
			// 클릭으로 제거
			toast.addEventListener('click', () => {
				toast.style.opacity = '0';
				toast.style.transform = 'translateX(100%)';
				setTimeout(() => {
					if (toast.parentNode) {
						toast.parentNode.removeChild(toast);
					}
				}, 300);
			});
		},
		
		getSTTToastIcon(type) {
			const icons = {
				success: '✅',
				error: '❌',
				warning: '⚠️',
				info: 'ℹ️'
			};
			return icons[type] || icons.info;
		},
		
		getSTTToastColor(type) {
			const colors = {
				success: { background: '#d4edda', text: '#155724' },
				error: { background: '#f8d7da', text: '#721c24' },
				warning: { background: '#fff3cd', text: '#856404' },
				info: { background: '#d1ecf1', text: '#0c5460' }
			};
			return colors[type] || colors.info;
		},
		
	 async downloadData() {
		  // 1. 시작일, 종료일 값 가져오기
		  const startdate = document.getElementById('downstartDate').value;
		  const enddate = document.getElementById('downendDate').value;
		  if (!startdate) {
			alert('시작일을 선택해주세요.');
			return;
		  }
			if (!mb_id) return;

			$(".conInside-box").css({ display: "none" });

			
			
		// ✅ 선택된 포맷 가져오기 (Vue 반응형 데이터)
			const format = this.selectedFormat || '.pdf';

			// 로그인 토큰이 있으면 함께 전송 (본인 대화 조회용)
			const authToken = (typeof window.getAuthToken === 'function') ? window.getAuthToken() : null;
			const downHeaders = { 'Content-Type': 'application/json' };
			if (authToken) downHeaders['Authorization'] = 'Bearer ' + authToken;
			// 이전 세션(히스토리용 저장값)도 포함
			const prevSessionId = this.getPreviousSessionIdFromLocalStorage();
			const sessionIds = this.getSavedSessionIds();
			if (prevSessionId && sessionIds.indexOf(prevSessionId) === -1) sessionIds.push(prevSessionId);

	fetch('./api/public/userchathistory_down.php', {
        method: 'POST',
		headers: downHeaders,
		  body: JSON.stringify({
			mb_id,
			session_id: this.currentSessionId,
			session_ids: sessionIds,
			chat_bot_id,
			startdate,
			enddate,
			chat_name,
			format  // ✅ 포맷 정보도 함께 전송
		  })
		})
    .then(response => {
		// ✅ 1. 응답이 JSON 인지 확인 (Content-Type 으로 판단)
        const contentType = response.headers.get('content-type');

		console.log(response);
        if (!response.ok) {
			console.log(response.error);
            throw new Error('서버 오류: ' + response.status);
        }

		// ✅ 2. JSON 이면 에러 메시지 처리
        if (contentType && contentType.includes('application/json')) {
            return response.json().then(errData => {
                //alert('⚠️ ' + errData.error); // 에러 메시지 표시
                throw new Error(errData.error); // 다운로드 흐름 중단
            });
        }

        return response.blob(); 
    })
    .then(blob => {
		// ✅ 확장자에 따라 다운로드 파일명 다르게 설정
		let filename = '';
		if (format === '.pdf') {
			filename = `[${chat_name}]_채팅기록.pdf`;
		} else if (format === '.txt') {
			filename = `[${chat_name}]_채팅기록.txt`;
		} else {
			filename = `[${chat_name}]_채팅기록.xlsx`; 
		}
		//var filename = '['+chat_name+']_채팅기록.xlsx';
        var url = window.URL.createObjectURL(blob);
		var a = document.createElement('a');
		a.href = url;
		a.download = filename;
		document.body.appendChild(a);
		a.click();
		document.body.removeChild(a);
		window.URL.revokeObjectURL(url);
    })
    .catch(error => {
        console.error('다운로드 실패:', error);
        alert('엑셀 다운로드 실패: ' + error.message);
    });


		},

windowbs() {
  const wbsbtn = document.getElementById('windowbs');
  if (wbsbtn) {
    if (wbsbtn.classList.contains('on')) {
      wbsbtn.classList.remove('on');
      wbsbtn.title = '채팅창 크기 확대';
      window.parent.postMessage('removewindowbsWin', '*');
    } else {
      wbsbtn.classList.add('on');
      wbsbtn.title = '채팅창 크기 축소';
      window.parent.postMessage('windowbsWin', '*');
    }
  }
},


	},
	async created() {
		try {
			const response_time = await requestInstance.get('./api/public/select_time_from_db.php');
			this.loadpagetime = dayjs(response_time.data.data).format('YYYY-MM-DD HH:mm:ss');
			const response_theme_one = await axios.get('./api/public/select_theme_one.php', {
				params: {
					chat_bot_id,
				}
			});

			const settingsFromServer = response_theme_one.data.data;
			const chatThemeEntry = settingsFromServer.find(item => item.key === 'chat_theme');
			const preferredThemeId = chatThemeEntry ? chatThemeEntry.value : null;

			const initialThemeValues = settingsFromServer.reduce((acc, item) => {
				const key = item.key.replace(/-/g, "_");
				let cssKey = "";
				if (key.endsWith("_background_color")) cssKey = "background-color";
				else if (key.endsWith("_font_family")) cssKey = "font-family";
				else if (key.endsWith("_font_size")) cssKey = "font-size";
				else if (key.endsWith("_color")) cssKey = "color";

				if (cssKey) acc[key] = item.value;

				return acc;
			}, {});

			// 새 객체로 할당
			this.theme = { ...this.theme, ...initialThemeValues };

			if (preferredThemeId && this.themeList.find(t => t.id === preferredThemeId)) {
				this.theme.id = preferredThemeId;
			}

			// 글꼴 크기 설정 불러오기
			const savedSize = localStorage.getItem('chatFontSize');
			if (savedSize) {
				const size = parseInt(savedSize);
				if (size >= 12 && size <= 24) {
					this.currentFontSize = size;
					this.theme.user_font_size = `font-size:${size}px;`;
					this.theme.ai_font_size = `font-size:${size}px;`;
				}
			}
			
			// 사용자가 로그인한 경우, 서버에서 글꼴 크기 설정 불러오기
			if (mb_id) {
				try {
					const response = await axios.get('./api/public/get_font_size.php', {
						params: {
							mb_id,
							chat_bot_id
						}
					});

					if (response.data && response.data.font_size) {
						const size = parseInt(response.data.font_size);
						if (size >= 12 && size <= 24) {
							this.currentFontSize = size;
							this.theme.user_font_size = `font-size:${size}px;`;
							this.theme.ai_font_size = `font-size:${size}px;`;
							// localStorage도 함께 업데이트하여 동기화 유지
							localStorage.setItem('chatFontSize', size);
						}
					}
				} catch (error) {
					console.error('서버에서 글꼴 크기 설정 불러오기 실패:', error);
				}
			}

		} catch (error) {
			console.error(error);
		} finally {
			// 초기화 완료: watcher가 정상 동작하도록 isInitializing을 false로 설정
			this.isInitializing = false;
		}
	},
    mounted() {
		window.__chattingVueInstance = this;
		window.callVueMethod = this.handleAskApiLimits.bind(this);
		// 롤링 추천질문 초기화
		this.initRollingQuestions();
		// 2. 페이지 로드 시 현재 session_id 생성 (이미 존재하면 재사용)
		this.getSessionId();
		this.initializeVoiceChatBridge();
		window.addEventListener('voice-webrtc-realtime-event', this.handleVoiceRealtimeEvent);
		// 3. beforeunload 이벤트 등록
		window.addEventListener('beforeunload', this.handleBeforeUnload);

		// chatLoader.htm chbClose 클릭 → closeWindow 트리거
		this._handleChatCloseRequest = (e) => {
			if (e.data === 'chatCloseRequest') {
				this.closeWindow();
			}
		};
		window.addEventListener('message', this._handleChatCloseRequest);

		// 전역 클릭 이벤트 리스너 추가
		document.addEventListener('click', this.handleGlobalClick);
		document.addEventListener('click', this.handleDataChatSendClick);

		// citation 툴팁 ID 시퀀스 — 비반응형 (data에 넣으면 반응성 루프 발생)
		this._citationTooltipSequence = 0;
		// 인용 팝오버 — 외부 클릭/스크롤/리사이즈/Esc 처리
		document.addEventListener('click', this.handleCitationClick);
		document.addEventListener('keydown', this.handleCitationKeydown);
		window.addEventListener('resize', this.repositionVisibleCitationTooltips);
		if (this.$refs.chatbox) {
			this.$refs.chatbox.addEventListener('scroll', this.repositionVisibleCitationTooltips);
		}

		// 다운로드 내역 관련 start
		$(document).on("click", ".baBar button.conInside", function(e) {
			e.preventDefault();
			const $box = $("#downloadPanel");
			if ($box.length) {
				$box.css({ display: "flex" });
				$(this).attr("aria-expanded", "true");
				// 첫 번째 포커스 가능 요소에 포커스
				setTimeout(() => {
					$box.find('input, button, a').first().focus();
				}, 200);
			} else {
				console.warn('"#downloadPanel" element not found!');
			}
		});

		$(document).on("click", ".baBar button.conInsideClose, .baBar button.conInsideCancel", function(e) {
			e.preventDefault(); 

			$("#downloadPanel").css({ display: "none" });
			$(".baBar button.conInside").attr("aria-expanded", "false");

			//document.querySelectorAll('.date-input').forEach(input => {
			//  input.value = ''; 
			//  const span = input.nextElementSibling;
			 // if (span) {
			//	span.style.display = 'block';
			//	span.style.opacity = '1';
			 // }
			//});
		});

		$(document).on("click", ".panel1 .close-btn", function(e) {
			$('.goodss').focus();
			$('.goodss').css('outline', '2px solid #2196F3').one('blur', function() {
			  $(this).css('outline', '');
			});
		});

		$(document).on("click", ".panel2 .close-btn", function(e) {
			$('.badss').focus();
			$('.badss').css('outline', '2px solid #2196F3').one('blur', function() {
			  $(this).css('outline', '');
			});
		});

		let goDirectSource = '';

		$(document).on("click", ".panel1 .go-direct", function(e) {
			e.preventDefault();
			goDirectSource = 'panel1'; 
			$('.direct-panel textarea').focus();
			$('.direct-panel textarea').css('outline', '2px solid #2196F3').one('blur', function() {
				$(this).css('outline', '');
			});
		});
		$(document).on("click", ".panel2 .go-direct", function(e) {
			e.preventDefault();
			goDirectSource = 'panel2'; 
			$('.direct-panel textarea').focus();
			$('.direct-panel textarea').css('outline', '2px solid').one('blur', function() {
				$(this).css('outline', '');
			});
		});

		$(document).on("keydown click", ".goodss", function(e) {
			if (e.type === 'click') {
			  $('.panel1').focus();
			  return;
			}
			if (e.key === 'Enter' || e.keyCode === 13) {
				$('.panel1').focus();
				$('.panel1').css('outline', '2px solid').one('blur', function() {
				  $(this).css('outline', '');
				});
			}
		});

		$(document).on("keydown click", ".badss", function(e) {
			if (e.type === 'click') {
			$('.panel2').focus();
			  return;
			}
			if (e.key === 'Enter' || e.keyCode === 13) {
				$('.panel1').focus();
				$('.panel2').css('outline', '2px solid ').one('blur', function() {
				  $(this).css('outline', '');
				});
			}
		});

		$(document).on("click", ".direct-panel a.close-btn", function(e) {
			e.preventDefault();

			if (goDirectSource === 'panel1') {
				$('.panel1 .go-direct').focus();
			} else if (goDirectSource === 'panel2') {
				$('.panel2 .go-direct').focus();
			} else {
				$('a.go-direct').focus();
			}
		});

		document.addEventListener('click', (e) => {
			const span = e.target;

			if (!span.classList?.contains('placeholder-span')) return;

			const input = span.previousElementSibling;
			if (!input || !input.classList?.contains('date-input')) return;

			e.preventDefault();
			input.focus();
			input.showPicker?.();
		});

		document.addEventListener('focusin', (e) => {
			const input = e.target;
			if (!input.classList?.contains('date-input')) return;

			const span = input.nextElementSibling;
			if (span?.classList.contains('placeholder-span') && !input.value) {
				//span.style.opacity = '0';
				span.style.opacity = '1';
				span.style.display = 'block';
				input.style.color = 'transparent';
				input.style.caretColor = 'transparent';
			}
		});

		document.addEventListener('focusout', (e) => {
			const input = e.target;
			if (!input.classList?.contains('date-input')) return;

			const span = input.nextElementSibling;
			if (span?.classList.contains('placeholder-span') && !input.value) {
				span.style.opacity = '1';
				span.style.display = 'block';
				input.style.color = 'transparent';
				input.style.caretColor = 'transparent';
			}
		});

		document.addEventListener('change', (e) => {
			const input = e.target;
			if (!input.classList?.contains('date-input')) return;

			const span = input.nextElementSibling;
			if (span?.classList.contains('placeholder-span')) {
				if (input.value) {
					span.style.display = 'none'; 
					input.style.color = '';
					input.style.caretColor = '';
				} else {
					//span.style.opacity = '1';  
					span.style.display = 'block';
					span.style.opacity = '1';
					input.style.color = 'transparent';
					input.style.caretColor = 'transparent';
				}
			}
		});

		document.addEventListener('DOMContentLoaded', () => {
			document.querySelectorAll('.date-input').forEach(input => {
				const span = input.nextElementSibling;
				if (span?.classList.contains('placeholder-span') && input.value) {
					span.style.display = 'none';
				}
			});
		});
		// 마감일은 시작일보다 같거나 큰 것만 설정 가능 
		document.getElementById('downstartDate')?.addEventListener('change', function() {
		  const startDate = this.value;
		  const endDateInput = document.getElementById('downendDate');
		  
		  if (startDate && endDateInput) {
			endDateInput.min = startDate;

			if (endDateInput.value && endDateInput.value < startDate) {
			  endDateInput.value = '';
			  
			  const changeEvent = new Event('change', { bubbles: true });
			  endDateInput.dispatchEvent(changeEvent);
			}
		  }
		});
		// 날자 선택은 키보드로 입력 못하게 (단, Tab/Shift+Tab/화살표/Esc 등 네비게이션 키는 허용)
		/* 접근성에서 숫자로 입력하게해야만 통과해서 주석처리
		document.querySelectorAll('.date-input').forEach(input => {
		  input.addEventListener('keydown', function(e) {
			const navKeys = ['Tab', 'Escape', 'Enter', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End'];
			if (navKeys.includes(e.key)) return; // 네비게이션 키는 기본 동작 허용
			if (e.shiftKey || e.ctrlKey || e.metaKey) return; // 조합키도 허용
			e.preventDefault(); 
		  });

		  input.addEventListener('paste', function(e) {
			e.preventDefault();
		  });

		  input.addEventListener('input', function(e) {
			if (!this.valueAsDate) {
			  this.value = '';
			}
		  });
		});*/
		// 다운로드 내역 관련 end

		this.decodeHtml();

		document.addEventListener('DOMContentLoaded', function() {

		  const startInput = document.getElementById('downstartDate');
		  const endInput = document.getElementById('downendDate');

		  [startInput, endInput].forEach(input => {
			input.addEventListener('click', function(e) {

			  if (typeof this.showPicker === 'function') {
				this.showPicker();
			  } else {

				this.focus();

				const tmpBtn = document.createElement('button');
				tmpBtn.style.position = 'absolute';
				tmpBtn.style.left = '-9999px';
				document.body.appendChild(tmpBtn);
				tmpBtn.focus();
				this.focus();
				document.body.removeChild(tmpBtn);
			  }
			});
		  });
		});

		document.addEventListener('fullscreenchange', this.handleFullscreenChange);
		document.addEventListener('mozfullscreenchange', this.handleFullscreenChange);
		document.addEventListener('webkitfullscreenchange', this.handleFullscreenChange);
		document.addEventListener('msfullscreenchange', this.handleFullscreenChange);

		// localStorage 만료 체크 (오늘 23:59:59까지 유지)
		const expireTime = localStorage.getItem('chat_expand_expire');
		const isExpired = expireTime ? Date.now() > parseInt(expireTime) : true;
		if (isExpired) {
			localStorage.removeItem('chat_expand');
			localStorage.removeItem('chat_border');
			localStorage.removeItem('chat_border_color');
			localStorage.removeItem('chat_expand_expire');
		}

		// 펼침 설정 초기화 (priority: URL 매개변수 > localStorage > props > default) - pickr 초기화 전에 실행
		const expandFromURL = typeof chatExpandFromURL !== 'undefined' ? chatExpandFromURL : null;
		const borderFromURL = typeof chatBorderFromURL !== 'undefined' ? chatBorderFromURL : null;
		const borderColorFromURL = typeof chatBorderColorFromURL !== 'undefined' ? chatBorderColorFromURL : null;

		this.expandUse = expandFromURL || (!isExpired && localStorage.getItem('chat_expand')) || this.chatExpand || 'on';
		this.borderType = borderFromURL || (!isExpired && localStorage.getItem('chat_border') === 'on') || this.chat_border === 'on' ? 'color' : 'none';
		this.borderColor = borderColorFromURL || (!isExpired && localStorage.getItem('chat_border_color')) || this.chat_border_color || '#000000';

		// pending 값 동기화 (초기값 설정)
		this.pendingExpandUse = this.expandUse;
		this.pendingBorderType = this.borderType;
		this.pendingBorderColor = this.borderColor;
		// original 값 저장 (reset 시 사용)
		this.originalChatBorder = this.chat_border || 'off';
		this.originalChatBorderColor = this.chat_border_color || '#000000';

		// pickr 버튼 모양은 보여주되, disabled 상태로 초기화 (UI 전용)
		this.$nextTick(() => {
			const targetEl = document.getElementById('borderColorPicker');
			if (!targetEl) return;
			if (typeof window.Pickr !== 'undefined') {
				const PICKR_I18N = {
					save: '색상 적용', cancel: '색상 선택 취소', clear: '색상 초기화',
					palette: '색상 팔레트', hue: '색상조', opacity: '투명도'
				};
				this.pickrInstance = window.Pickr.create({
					el: '#borderColorPicker',
					theme: 'nano',
					default: this.borderColor || '#000000',
					defaultRepresentation: 'HEXA',
					disabled: true,
					autoClose: false,
					closeWithKey: ['Escape'],
					appendTo: document.body,
					locale: 'ko',
					swatches: ['#000000', '#ffffff', '#808080', '#007aff', '#ff0000', '#ffff00', '#008000'],
					ariaLabels: { save: PICKR_I18N.save, cancel: PICKR_I18N.cancel, clear: PICKR_I18N.clear },
					components: { preview: false, opacity: false, hue: false, interaction: { hex: false, rgba: false, hsla: false, hsva: false, cmyk: false, input: false, clear: false, save: false } }
				});
				// Pickr 내부 색상 동기화 (default만으로는 버튼 스웨치가 안 바뀜)
				if (this.borderColor) {
					this.pickrInstance.setColor(this.borderColor, true);
					this.syncPickrButtonColor(this.borderColor);
				}
				const pcrBtn = document.querySelector('#borderColorPicker + .pcr-button, .pcr-button');
				if (pcrBtn) {
					pcrBtn.setAttribute('disabled', 'disabled');
					pcrBtn.style.pointerEvents = 'none';
				}
			}
		});
	},
	beforeUnmount() {
		window.__chattingVueInstance = null;
		// 컴포넌트 제거 전에 이벤트 해제 (메모리 누수 방지)
		window.removeEventListener('beforeunload', this.handleBeforeUnload);
		window.removeEventListener('voice-webrtc-realtime-event', this.handleVoiceRealtimeEvent);
		window.removeEventListener('message', this._handleChatCloseRequest);
		document.removeEventListener('click', this.handleDataChatSendClick);
		if (this.loadingChatTimer) {
			clearTimeout(this.loadingChatTimer);
			this.loadingChatTimer = null;
		}
		if (this.currentAbortController) {
			this.currentAbortController.abort();
			this.currentAbortController = null;
		}
		this.destroyVoiceChatBridge();
		this.clearVoiceToolStatus();
		this.cleanupWebRTCSession();
		this.removeCitationListeners();
	},
	beforeDestroy() {
		// 롤링 추천질문 타이머 정리
		this.stopMarqueeInterval();
		// 모든 TTS 플레이어 정리
		Object.values(this.ttsPlayers).forEach(player => {
			if (player) {
				player.destroy();
			}
		});

		// 전역 클릭 이벤트 리스너 제거
		document.removeEventListener('click', this.handleGlobalClick);
		document.removeEventListener('click', this.handleDataChatSendClick);
		window.removeEventListener('voice-webrtc-realtime-event', this.handleVoiceRealtimeEvent);
		this.destroyVoiceChatBridge();
		this.clearVoiceToolStatus();
		this.removeCitationListeners();

		document.removeEventListener('fullscreenchange', this.handleFullscreenChange);
		document.removeEventListener('mozfullscreenchange', this.handleFullscreenChange);
		document.removeEventListener('webkitfullscreenchange', this.handleFullscreenChange);
		document.removeEventListener('msfullscreenchange', this.handleFullscreenChange);
	}
};
