// 환경설정 음성설정 메뉴의 음성 — 값은 통화 voice, 이름은 회사명 + 음성이름. chatting·chat·chatLoader·popup 네 화면이 함께 쓴다.
// 일레븐랩스는 서버 ELEVENLABS_VOICES 에 있는 것만 그 목소리로 읽고, 없으면 기본 목소리(시더)다. 지금은 dev 시험용 후보이고, 운영에는 기획이 확정한 목록만 넣는다.
window.VOICE_TTS_LABELS = {
	'Cedar': '오픈AI 시더',
	'Echo': '오픈AI 에코',
	'Marin': '오픈AI 마린',
	'Ash': '오픈AI 애시',
	'Sage': '오픈AI 세이지',
	'Alloy': '오픈AI 알로이',
	'Shimmer': '오픈AI 시머',
	'Verse': '오픈AI 버스',
	'Ballad': '오픈AI 발라드',
	'Coral': '오픈AI 코랄',
	'elevenlabs:uyVNoMrnUku1dZyVEXwD': '일레븐랩스 안나 김',
	'elevenlabs:8jHHF8rMqMlg8if2mOUe': '일레븐랩스 한',
	'elevenlabs:AW5wrnG1jVizOYY7R1Oo': '일레븐랩스 지영',
	'elevenlabs:sf8Bpb1IU97NI9BHSMRf': '일레븐랩스 로사 오',
	'elevenlabs:mYk0rAapHek2oTw18z8x': '일레븐랩스 사랑',
	'elevenlabs:KlstlYt9VVf3zgie2Oht': '일레븐랩스 솔라',
	'elevenlabs:ksaI0TCD9BstzEzlxj4q': '일레븐랩스 슬기',
	'elevenlabs:ZJCNdZEjYwkOElxugmW2': '일레븐랩스 혁',
	'elevenlabs:PDoCXqBQFGsvfO0hNkEs': '일레븐랩스 크리스(Chris)',
	'elevenlabs:jB1Cifc2UQbq1gR3wnb0': '일레븐랩스 빈',
	'elevenlabs:4JJwo477JUAx3HV0T7n7': '일레븐랩스 요한 구',
	'elevenlabs:1W00IGEmNmwmsDeYy7ag': '일레븐랩스 크리스(Krys)',
	'elevenlabs:CxErO97xpQgQXYmapDKX': '일레븐랩스 테오',
	'elevenlabs:s07IwTCOrCDCaETjUVjx': '일레븐랩스 현빈',
};
window.VOICE_TTS_LIST = Object.keys(window.VOICE_TTS_LABELS);

// 음성설정 재생 버튼 — 미리 녹음한 파일만 튼다. 음성 API 를 부르지 않아 요금이 들지 않는다. 파일을 다시 만들면 판 번호를 올린다(캐시 7일).
window.VOICE_SAMPLE_URL = 'https://chatty.kr/_ai_/voice_samples/';
window.VOICE_SAMPLE_VERSION = '1';
window.playVoiceSample = (function () {
	let audio = null;
	let button = null;
	function stop() {
		if (audio) {
			audio.onended = null;
			audio.onerror = null;
			audio.pause();
			audio = null;
		}
		if (button) {
			button.classList.remove('is-playing');
			button = null;
		}
	}
	function notice(message, type) {
		if (window.toast) window.toast.show(message, type, 3000);
	}
	return function (value, target) {
		const again = button === target;
		stop();
		if (again) return;
		const call = window.__voiceWebRTCActiveHandler;
		if (call && ((call.isConnected && call.isConnected.value) || (call.isConnecting && call.isConnecting.value))) {
			notice('통화 중에는 미리 들을 수 없어요.', 'info');
			return;
		}
		const mine = new Audio(window.VOICE_SAMPLE_URL + value.toLowerCase().replace(':', '_') + '.mp3?v=' + window.VOICE_SAMPLE_VERSION);
		const failed = function () {
			if (audio !== mine) return;
			stop();
			notice('미리 듣기 파일을 불러오지 못했어요.', 'error');
		};
		audio = mine;
		button = target;
		button.classList.add('is-playing');
		mine.onended = stop;
		mine.onerror = failed;
		mine.play().catch(failed);
	};
})();

window.autoResize = function (textarea) {
    // textarea 요소의 유효성 검사
    if (!textarea || !textarea.nodeType || textarea.tagName !== 'TEXTAREA') {
        console.warn('autoResize: 전달된 요소가 유효한 textarea가 아닙니다');
        return;
    }

    // sendMessagea 요소 가져오기 (writing 클래스 추가/제거용)
    const sendMessageEl = document.getElementById('sendMessagea');
    if (!sendMessageEl) {
        console.warn('autoResize: id가 sendMessagea인 요소를 찾을 수 없습니다');
    }

    // 1. writing 클래스 추가/제거 처리
    const isEmpty = textarea.value.trim().length === 0;
    if (sendMessageEl) {
        if (!isEmpty) {
            sendMessageEl.classList.add('writing');
        } else {
            sendMessageEl.classList.remove('writing');
        }
    }

    // 2. 높이 계산 로직 최적화: 1줄을 초과한 경우에만 높이 증가
    if (isEmpty) {
        textarea.style.removeProperty('height');
        textarea.style.overflow = 'hidden';
    } else {
        const computedStyle = getComputedStyle(textarea);

        // line-height 파싱 (NaN 예외 처리 포함)
        let lineHeight = parseInt(computedStyle.lineHeight);
        if (isNaN(lineHeight)) {
            lineHeight = parseInt(computedStyle.fontSize) || 22;
            console.warn('autoResize: line-height를 가져올 수 없어 font-size를 기본값으로 사용합니다');
        }

        const maxHeight = lineHeight * 10; // 최대 높이 제한 (10줄)

        // [핵심 최적화 1] 숨겨진 테스트 요소를 생성하여 실제로 1줄을 초과하는지 정확히 판단
        const testDiv = document.createElement('div');

        // textarea와 동일한 주요 스타일을 복사 (너비, 폰트, 줄간격 등 동일하게 유지)
        testDiv.style.position = 'absolute';
        testDiv.style.visibility = 'hidden';
        testDiv.style.whiteSpace = 'pre-wrap'; // 줄바꿈 및 공백 유지
        testDiv.style.wordWrap = 'break-word'; // 자동 줄바꿈
        testDiv.style.width = computedStyle.width;
        testDiv.style.fontSize = computedStyle.fontSize;
        testDiv.style.fontFamily = computedStyle.fontFamily;
        testDiv.style.lineHeight = computedStyle.lineHeight;
        testDiv.style.padding = computedStyle.padding;
        testDiv.style.boxSizing = computedStyle.boxSizing;

        // 현재 textarea의 텍스트 내용을 복사
        testDiv.textContent = textarea.value;
        document.body.appendChild(testDiv);

        // [핵심 최적화 2] 테스트 요소의 높이를 측정하여 1줄 초과 여부 판단
        const testDivHeight = testDiv.offsetHeight;
        const paddingTop = parseInt(computedStyle.paddingTop) || 0;
        const paddingBottom = parseInt(computedStyle.paddingBottom) || 0;
        const singleLineTotalHeight = paddingTop + paddingBottom + lineHeight;

        // 테스트 요소 제거
        document.body.removeChild(testDiv);

        // [핵심 최적화 3] 테스트 높이가 1줄 전체 높이보다 클 때만 다중 줄 처리
        let finalHeight;
        if (testDivHeight <= singleLineTotalHeight) {
            // 엄격하게 1줄 높이 유지
            finalHeight = lineHeight;
        } else {
            // 1줄을 초과하면 실제 콘텐츠 높이 사용
            textarea.style.height = '0px';
            textarea.style.height = 'auto';
            const contentHeight = textarea.scrollHeight - paddingTop - paddingBottom;
            finalHeight = contentHeight;
        }

        // 최대 높이 제한 적용
        if (finalHeight <= maxHeight) {
            textarea.style.height = (finalHeight + paddingTop + paddingBottom) + 'px';
            textarea.style.overflow = 'hidden';
        } else {
            textarea.style.height = maxHeight + 'px';
            textarea.style.overflow = 'auto';
        }
    }

    // 3. 글자 수 제한 경고 로직 (기존 로직 유지)
    const maxLengthAttr = textarea.getAttribute('maxlength');
    if (!maxLengthAttr) {
        console.debug('autoResize: textarea에 maxlength 속성이 설정되어 있지 않습니다');
        return;
    }

    const maxLength = parseInt(maxLengthAttr);
    if (isNaN(maxLength)) {
        console.warn(`autoResize: maxlength 속성값 "${maxLengthAttr}"가 유효한 숫자가 아닙니다`);
        return;
    }

    const currentLength = textarea.value.length;
    const warningElement = document.getElementById('charLimitWarning');
    if (!warningElement) {
        console.warn('autoResize: id가 charLimitWarning인 경고 요소를 찾을 수 없습니다');
        return;
    }

    // 기존 타이머가 있으면 제거
    if (window.charLimitTimer) {
        clearTimeout(window.charLimitTimer);
    }

    // 글자 수 초과 경고 처리
    if (currentLength >= maxLength) {
        const maxLengthFormatted = Number(maxLength).toLocaleString();
        warningElement.textContent = `⚠ 입력 가능한 최대 글자 수 ${maxLengthFormatted}개를 초과했습니다. `;
        warningElement.style.opacity = '1';
        warningElement.style.transition = 'opacity 0.3s';

        window.charLimitTimer = setTimeout(() => {
            warningElement.style.opacity = '0';
        }, 3000);
    } else {
        warningElement.style.opacity = '0';
    }
};

// -------------- 사용 예시 --------------
const initTextareaAutoResize = function() {
    const textareaEl = document.querySelector('textarea');
    if (textareaEl) {
        // 기존에 바인딩된 이벤트 제거 (중복 방지)
        textareaEl.removeEventListener('input', () => autoResize(textareaEl));

        // input 이벤트 재바인딩
        textareaEl.addEventListener('input', function() {
            autoResize(this);
        });

        // 초기 로딩 시 한 번 실행
        autoResize(textareaEl);
    }
};

// DOM이 완전히 로드된 이후 한 번만 초기화
document.addEventListener('DOMContentLoaded', initTextareaAutoResize);

const sourceClick = (event) => {
	const isValidUrl = (url) => {
		try {
			new URL(url);
			return true;
		} catch (e) {
			return false;
		}   
	}
	const isFile = (path) => {
		const pattern = /\.[a-zA-Z0-9]+$/;
		return pattern.test(path);    
	}
	var tt=$(event.target).text();
	tt=tt.replace(/^\[(.*?)\]$/, '$1').trim(); 
	if (isValidUrl(tt)) {  
		$(".sourceLink3").css({ display: "flex" });  
		$(".sourceLinkName strong").html('');  
		tt = tt.replace(/^FILE:\s*/, '');  
		$(".sourceLinkY3").attr("href", tt);
	} else if (isFile (tt)) {
		$(".sourceLink2").css({ display: "flex" });  
		$(".sourceLinkName strong").html('');
		$(".sourceLinkY2").attr("tt",tt);
		//$(".sourceLinkY2").attr("href","#m");
		//tt = tt.replace(/^FILE:\s*/, '');
		//$(".sourceLinkY2").attr("href",down_url + tt +"?mb_id="+mb_id+"&mb_name="+mb_name);
	} else {  
		$(".sourceLink").css({ display: "flex" });  
		var currentPath = window.location.href;  
		var lastSlashIndex = currentPath.lastIndexOf('/');  
		var basePath = currentPath.substring(0, lastSlashIndex);  
		$(".sourceLinkName strong").html('');  
		$(".sourceLinkY").attr("href", "#m");  
		$(".sourceLinkY").attr("href", basePath + "/text.htm" + "?mb_id=" + mb_id + "&ssn=" + tt);  
		tt = tt.replace(/^FILE:\s*/, '');  
	}	
};
$(document).on('click', '.sourceLinkN, .sourceLinkY, .sourceLinkY2, .sourceLinkY3', function() {
	$(".sourceLink").css({display:"none"});
	$(".sourceLink2").css({display:"none"});
	$(".sourceLink3").css({display:"none"});
});

const copyCode = (event) => {
	event.preventDefault();

	const button = event.target.closest(".copydivcode");
	const preContent = button.closest("pre").querySelector("code").textContent;

	const tempInput = document.createElement("textarea");
	document.body.appendChild(tempInput);
	tempInput.value = preContent;
	tempInput.select();

	const successful = document.execCommand("copy");

	document.body.removeChild(tempInput);

	if (!successful) {
		alert("복사 실패");
		return;
	}

	// 기존 아이콘 저장
	const originalIcon = button.innerHTML;

	// 체크 아이콘으로 변경
	button.innerHTML = `
		<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24"
			 viewBox="0 0 24 24" fill="none"
			 stroke="currentColor" stroke-width="2"
			 stroke-linecap="round" stroke-linejoin="round">
			<path d="M20 6L9 17l-5-5"/>
		</svg>
	`;

	// 1.5초 후 원래 아이콘으로 복원
	setTimeout(() => {
		button.innerHTML = originalIcon;
	}, 1500);
};

$(document).on('click', '.copydiv', function() {
    handleBotMessageCopy($(this).parent(".message.bot"));
});
$(document).on('click', '.copydiv1', function() {
    handleBotMessageCopy($(this).parent().parent().parent(".message.bot"));
});
$(document).on('click', '.copydiv2', function() {
    handleBotMessageCopy($(this).parent().parent().siblings(".message.bot"));
});



// 원본 버튼 복사 함수 (완전히 유지, 최소한의 최적화만 수행)
function handleBotMessageCopy($botMessage) {
    $botMessage.find('ol').each(function() {
        var $ol = $(this);
        $ol.find(".hidNunber").remove();
        $ol.children('li').each(function(index) {
            $(this).prepend("<i class='hidNunber'>" + (index + 1) + ".</i>");
        });
    });

    $botMessage.find('ul').each(function() {
        var $ul = $(this);
        $ul.find(".iCon").remove();
        $ul.children('li').each(function() {
            $(this).prepend("<i class='iCon'>&#8226;&nbsp;</i>");
        });
    });

    var $tempContainer = $('<div contenteditable="true" style="position:absolute; top:-9999px; left:-9999px; width:1px; height:1px; overflow:hidden;"></div>');
    var $clonedContent = $botMessage.clone();
    
    // 모든 요소 배경색 제거
    $clonedContent.find('*').addBack().each(function() {
        $(this).css({
            'background': '',
            'background-color': '',
            'background-image': ''
        });
        this.style.backgroundColor = 'transparent';
    });

    // ===== 추가: hr 모든 스타일 삭제 =====
    $clonedContent.find('hr').each(function() {
        $(this).removeAttr('style').css({
            'all': 'unset', // 모든 스타일 초기화
            'display': 'block', // hr 기본 표시 특성 유지
            'border': 'none' // 테두리 제거
        });
    });

    // ===== 추가: ul.addquestion > strong 위치 스타일 삭제 =====
    $clonedContent.find('ul.addquestion > strong').each(function() {
        $(this).css({
            'position': 'static',    // 위치 속성 삭제
            'top': '',         // top 위치 삭제
            'left': '',        // left 위치 삭제
            'right': '',       // right 위치 삭제
            'bottom': '',      // bottom 위치 삭제
            'z-index': ''      // z-index 삭제
        });
    });

    $clonedContent.find('.no-copy, .copydiv, .ai-model-alls, .times, .advs').remove();
    
    // ===== 추가: marker와 텍스트 사이의 줄바꿈만 수정, 모든 내용 삭제 안함 =====
    $clonedContent.find('.hidNunber, .iCon').each(function() {
        // marker 인라인 표시 강제, 줄바꿈 방지
        $(this).css({
            'display': 'inline-block',
            'white-space': 'nowrap',
            'margin-right': '4px' // 약간의 간격 유지, 시각적으로 더 편안함
        });
        // marker 뒤에 바로 오는 줄바꿈/공백 정리, 분리 방지
        var nextNode = this.nextSibling;
        if (nextNode && nextNode.nodeType === 3) {
            nextNode.textContent = nextNode.textContent.replace(/^\n+/g, '').replace(/^\s+/g, ' ');
        }
    });

    $clonedContent.find('*').addBack().contents().each(function() {
        if (this.nodeType === 3) { 
            var text = this.textContent;
            // 추가: marker 뒤의 불필요한 줄바꿈만 삭제, 다른 줄바꿈은 건드리지 않음
            text = text.replace(/([•0-9]+\.)\s*\n+/g, '$1 ');
            text = text.replace(/\n{2,}/g, '\n').trim();
            this.textContent = text;
        }
    });

    $tempContainer.append($clonedContent);
    $('body').append($tempContainer);
    
    try {
        var range = document.createRange();
        range.selectNodeContents($tempContainer[0]);
        var selection = window.getSelection();
        selection.removeAllRanges();
        selection.addRange(range);
        
        document.execCommand('copy');
    } catch (err) {
        console.error('복사 중 오류가 발생했습니다:', err);
        alert('답변 복사에 실패했습니다.');
    } finally {
        window.getSelection().removeAllRanges();
        $tempContainer.remove();
    }
}

$(document).keydown(function(e) {
    if ((e.ctrlKey || e.metaKey) && e.key === 'c' && window.getSelection().toString()) {
		// 焦点在 textarea 里，直接走浏览器默认复制，不执行自定义逻辑
		const activeEl = document.activeElement;
		if (activeEl.tagName === 'TEXTAREA') {
			return;
		}

        e.preventDefault();
        e.stopPropagation();

        var selection = window.getSelection();
        var range = selection.getRangeAt(0);
        var clonedContent = range.cloneContents();
        var $temp = $('<div style="position:absolute; top:-9999px;"></div>');
        $temp.append(clonedContent);
        
        // ===== 核心修复：第一步先全量删除所有已有 marker（杜绝重复）=====
        // 无论 marker 在 ul/ol 内还是单独 li 内，先删干净
        $temp.find('.iCon, .hidNunber').remove();

        // ===== 原有 marker 生成逻辑（保留，此时无重复）=====
        // 1. 处理有ul/ol的情况
        $temp.find('ol').each(function() {
            var $ol = $(this);
            $ol.children('li').each(function(index) {
                $(this).prepend("<i class='hidNunber'>" + (index + 1) + ".</i>");
            });
        });
        $temp.find('ul').each(function() {
            var $ul = $(this);
            $ul.children('li').each(function() {
                $(this).prepend("<i class='iCon'>&#8226;&nbsp;</i>");
            });
        });

        // 2. 处理单独li的情况
        $temp.find('li').each(function() {
            if (!$(this).find('.iCon').length && !$(this).find('.hidNunber').length) {
                var $parent = $(this).parent();
                if ($parent.is('ol') || $parent.hasClass('addquestionLong') && $parent[0].tagName === 'OL') {
                    $(this).prepend("<i class='hidNunber'>1.</i>");
                } else {
                    $(this).prepend("<i class='iCon'>&#8226;&nbsp;</i>");
                }
            }
        });

        // ===== 原有格式处理逻辑（全保留）=====
        $temp.find('*').addBack().each(function() {
            this.style.backgroundColor = 'transparent';
            this.style.background = 'none';
            $(this).css('background-color', '');
        });
        $temp.find('.iCon, .hidNunber').each(function() {
            var iconHtml = $(this).html().replace(/\n+/g, '').replace(/\s+/g, ' ');
            $(this).html(iconHtml);
            $(this).css('display', 'inline');
            if (this.nextSibling) {
                if (this.nextSibling.nodeType === 3) {
                    this.nextSibling.textContent = this.nextSibling.textContent.replace(/^\n+/g, '');
                } else if (this.nextSibling.nodeType === 1) {
                    $(this.nextSibling).css('display', 'inline');
                }
            }
        });
        $temp.find('*').addBack().contents().each(function() {
            if (this.nodeType === 3) {
                this.textContent = this.textContent.replace(/\n{2,}/g, '\n').trim();
            }
        });

        // ===== 复制逻辑（全保留）=====
        $('body').append($temp);
        var copyRange = document.createRange();
        copyRange.selectNodeContents($temp[0]);
        selection.removeAllRanges();
        selection.addRange(copyRange);
        var copySuccess = document.execCommand('copy');
        
        if (!copySuccess) {
            var finalText = $temp.text().replace(/•\s*\n+/g, '• ').replace(/\n{2,}/g, '\n').trim();
            var $textarea = $('<textarea style="position:absolute; top:-9999px;"></textarea>');
            $textarea.val(finalText);
            $('body').append($textarea);
            $textarea[0].select();
            document.execCommand('copy');
            $textarea.remove();
        }

        $temp.remove();
        selection.removeAllRanges();
        selection.addRange(range);
    }
});






document.addEventListener('DOMContentLoaded', function() {
	const closeCurre = document.getElementById('closeCurrentButton');
	if (closeCurre) {
		closeCurre.addEventListener('click', function() {
			fetch('remove_active_user.php', {
				method: 'POST',
				headers: {
					'Content-Type': 'application/json'
				},
				body: JSON.stringify({
					mb_id,
					chat_bot_id,
				})
			});
				
			if (window.history.length > 1) {
				// 사용자가 직접 페이지를 열었다면 이전 페이지로 돌아가기
				window.close();
			} else {
				// 스크립트에 의해 열린 창은 닫기 시도
				window.close();
			}
		});
	}
});

const sourceDownload = (event) => {
	event.preventDefault();
	const tt = $(".sourceLinkY2").attr("tt");
	// down
	const currentUrl = window.location.href;
	const urlObj = new URL(currentUrl);
	const baseUrl = `${urlObj.protocol}//${urlObj.host}`;
	const downloadUrl = baseUrl + down_url + tt;
	const link = document.createElement('a');
	link.href = downloadUrl;
	link.download = tt; 
	document.body.appendChild(link);
	link.click();
	document.body.removeChild(link);
};

/**
 * 채팅 컨텍스트 토큰을 모든 프록시 요청에 자동 부착.
 * 페이지에서 window.__CHAT_CTX_TOKEN__ 로 노출한 서버 서명 토큰을
 * X-Chat-Context 헤더로 실어 보낸다 (same-origin 요청에만).
 * 프록시는 이 토큰을 검증해 mb_id/chat_bot_id/db_name 을 복원하므로,
 * 클라이언트가 평문 식별자를 보내지 않아도 된다.
 */
(function () {
	function getCtxToken() {
		try {
			if (window.__CHAT_CTX_TOKEN__) return window.__CHAT_CTX_TOKEN__;
			if (window.parent && window.parent.__CHAT_CTX_TOKEN__) return window.parent.__CHAT_CTX_TOKEN__;
		} catch (e) { /* cross-origin iframe 등 */ }
		return '';
	}
	function isSameOrigin(input) {
		if (!input) return false;
		var url = (typeof input === 'string') ? input : (input.url || '');
		if (!url) return false;
		if (url.charAt(0) === '/') return true; // 상대 경로
		try { return new URL(url, location.href).origin === location.origin; } catch (e) { return false; }
	}

	var origFetch = window.fetch;
	if (origFetch && !window.__chatCtxFetchPatched) {
		window.__chatCtxFetchPatched = true;
		window.fetch = function (input, init) {
			var tok = getCtxToken();
			if (tok && isSameOrigin(input)) {
				init = init || {};
				var h = init.headers;
				if (h instanceof Headers) {
					if (!h.has('X-Chat-Context')) h.set('X-Chat-Context', tok);
				} else if (Array.isArray(h)) {
					h.push(['X-Chat-Context', tok]);
				} else if (h && typeof h === 'object') {
					if (!h['X-Chat-Context']) h['X-Chat-Context'] = tok;
				} else {
					init.headers = { 'X-Chat-Context': tok };
				}
			}
			return origFetch.apply(this, arguments);
		};
	}

	function applyAxiosDefault() {
		var tok = getCtxToken();
		if (!tok || !window.axios || !window.axios.defaults) return;
		var hdrs = window.axios.defaults.headers = window.axios.defaults.headers || {};
		hdrs.common = hdrs.common || {};
		hdrs.common['X-Chat-Context'] = tok;
	}
	applyAxiosDefault();
	if (document.readyState === 'loading') {
		document.addEventListener('DOMContentLoaded', applyAxiosDefault);
	} else {
		setTimeout(applyAxiosDefault, 0);
	}
})();
