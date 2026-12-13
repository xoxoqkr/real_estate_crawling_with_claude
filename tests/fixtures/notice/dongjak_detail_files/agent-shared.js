// === [공유 렌더러] 에이전트 UI 공통 함수 ===
// 4개 채팅창(popup / chat / chatting / chatLoader)에서 공통 로드
// AsadalAgentUI (ui.js) 와 기존 Vue 렌더링 경로에서 동일한 마크다운→HTML 결과를 공유
(function (global) {
	"use strict";
	// 서버가 보내는 새로고침 표시 기호(U+2B6E). 화면에서만 아이콘으로 바꾼다.
	var REFRESH_SIGNAL = '\u2B6E';
	var REFRESH_ICON_SVG =
		'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="1em" height="1em" fill="none" '
		+ 'stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" '
		+ 'style="display:inline-block;vertical-align:-0.15em;margin:0 2px" role="img" aria-label="새로고침">'
		+ '<path d="M20 11a8.1 8.1 0 0 0 -15.5 -2m-.5 -4v4h4"/><path d="M4 13a8.1 8.1 0 0 0 15.5 2m.5 4v-4h-4"/></svg>';
	// [[BUTTON|문구|URL]] 처리
	function prepareButtonSignals(text) {
		var startSignal = '[[BUTTON|';
		var buttons = [];
		var result = '';
		var cursor = 0;

		// 원문에 없는 임시 문자열 사용
		var prefix = 'CHATTYBUTTONTOKEN';
		while (text.indexOf(prefix) !== -1) {
			prefix += 'X';
		}

		function escapeHTML(value) {
			return String(value).replace(/[&<>"']/g, function (ch) {
				return {
					'&': '&amp;',
					'<': '&lt;',
					'>': '&gt;',
					'"': '&quot;',
					"'": '&#39;'
				}[ch];
			});
		}

		function createButtonHTML(label) {
			var anchor = document.createElement('a');
			anchor.className = 'agent-btn';
			anchor.href = '#';

			anchor.style.cssText =
				'display:flex;align-items:center;justify-content:center;' +
				'gap:5px;text-align:center;min-height:50px;' +
				'padding:10px 14px;box-sizing:border-box;' +
				'background:#0e4194;border-radius:10px;' +
				'font-weight:700;color:#fff;text-decoration:none;' +
				'margin:12px 0;overflow-wrap:anywhere;';

			var labelElement = document.createElement('span');
			labelElement.textContent = label;
			anchor.appendChild(labelElement);

			anchor.insertAdjacentHTML(
				'beforeend',
				'<svg width="16" height="16" viewBox="0 0 24 24" ' +
				'fill="none" xmlns="http://www.w3.org/2000/svg" ' +
				'aria-hidden="true" style="flex-shrink:0">' +
				'<path d="M8.59 16.59L13.17 12L8.59 7.41L10 6' +
				'L16 12L10 18L8.59 16.59Z" fill="#fff"></path></svg>'
			);

			return anchor.outerHTML;
		}

		while (cursor < text.length) {
			var start = text.indexOf(startSignal, cursor);

			if (start === -1) {
				var tail = text.slice(cursor);

				// 시작 시그널도 "[[BU"처럼 나뉘어 수신될 수 있음.
				// 끝부분이 시작 시그널의 일부라면 화면에서 잠시 보류.
				var hold = 0;
				var max = Math.min(tail.length, startSignal.length - 1);

				for (var size = max; size > 0; size--) {
					if (tail.slice(-size) === startSignal.slice(0, size)) {
						hold = size;
						break;
					}
				}

				result += tail.slice(0, tail.length - hold);
				break;
			}

			result += text.slice(cursor, start);

			var end = text.indexOf(']]', start + startSignal.length);

			// 닫히지 않은 시그널부터는 다음 수신까지 숨김
			if (end === -1) {
				break;
			}

			var body = text.slice(start + startSignal.length, end);
			var fields = body.split('|');
			var token = prefix + buttons.length + 'END';
			var html = '';

			if (fields.length === 1) {
				var label = fields[0].trim();

				if (label) {
					html = createButtonHTML(label);
				}
			}

			buttons.push({ token: token, html: html });
			result += token;
			cursor = end + 2;
		}

		return { text: result, buttons: buttons };
	}

	function restoreButtonSignals(html, buttons) {
		buttons.forEach(function (button) {
			html = html.split(button.token).join(button.html);
		});

		return html;
	}

	/**
	 * 마크다운 텍스트를 HTML로 렌더링 (marked + KaTeX + 앨범카드 + 이미지 다운로드 + 출처)
	 * @param {string} textData - 렌더링할 텍스트
	 * @param {Object} [opts] - 옵션
	 * @param {string} [opts.source] - 출처 목록 (쉼표 구분 문자열)
	 * @param {number} [opts.sourceCnt] - 출처 최대 표시 개수 (기본 source_cnt 전역 변수)
	 * @returns {string} HTML 문자열
	 */
	function renderAgentContent(textData, opts) {
		var rawText = typeof textData === 'string'
			? textData
			: (textData ? String(textData) : '');

		var prepared = prepareButtonSignals(rawText);
		var html;

		try {
			// 기존 마크다운, 수식, 인용 등의 렌더링 사용
			html = _renderAgentContentInner(prepared.text, opts);
		} catch (e) {
			console.error('[renderAgentContent] 에러:', e);

			// 오류가 발생해도 미완성 시그널은 노출하지 않음
			html = '<p>' + prepared.text
				.replace(/&/g, '&amp;')
				.replace(/</g, '&lt;')
				.replace(/>/g, '&gt;')
				.replace(/\n/g, '<br>') + '</p>';
		}

		// 기존 렌더링이 끝난 뒤 완성된 버튼 삽입, 새로고침 기호는 아이콘으로(오류 대체 경로 포함)
		return restoreButtonSignals(html, prepared.buttons)
			.split(REFRESH_SIGNAL).join(REFRESH_ICON_SVG);
	}
	function _renderAgentContentInner(textData, opts) {
		opts = opts || {};
		var tempDiv = document.createElement('div');
		var safeText = (typeof textData === 'string') ? textData : (textData ? String(textData) : '');

		// citations → index 기반 Map (data-attribute 인코딩용)
		var citMap = new Map();
		if (Array.isArray(opts.citations)) {
			opts.citations.forEach(function (c) {
				if (c && c.index != null) citMap.set(Number(c.index), c);
			});
		}
		function _attrEscape(val) {
			if (val == null) return '';
			return String(val).replace(/"/g, '&quot;').replace(/'/g, '&#39;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
		}
		function _supHTML(n) {
			var item = citMap.get(Number(n));
			var title = item ? _attrEscape(item.title || item.name || item.citation || '') : '';
			var url = item ? _attrEscape(item.url || item.link || '') : '';
			var attrs = 'data-citation-index="' + n + '"';
			if (title) attrs += ' data-citation-title="' + title + '"';
			if (url) attrs += ' data-citation-url="' + url + '"';
			return '<sup class="citation-ref" ' + attrs + '><button type="button" class="citation-trigger" tabindex="0" role="button">' + n + '</button></sup>';
		}

		var mathPlaceholders = [];
		var processedText = safeText;

		processedText = processedText.replace(/\$\$([\s\S]*?)\$\$/g, function (match) {
			var placeholder = 'MATH_BLOCK_' + mathPlaceholders.length;
			mathPlaceholders.push({ placeholder: placeholder, original: match });
			return placeholder;
		});

		processedText = processedText.replace(/\\\[([\s\S]*?)\\\]/g, function (match) {
			var placeholder = 'MATH_BLOCK_' + mathPlaceholders.length;
			mathPlaceholders.push({ placeholder: placeholder, original: match });
			return placeholder;
		});

		processedText = processedText.replace(/\$([^\$\n]+?)\$/g, function (match) {
			var placeholder = 'MATH_INLINE_' + mathPlaceholders.length;
			mathPlaceholders.push({ placeholder: placeholder, original: match });
			return placeholder;
		});

		processedText = processedText.replace(/\\\(([\s\S]*?)\\\)/g, function (match) {
			var placeholder = 'MATH_INLINE_' + mathPlaceholders.length;
			mathPlaceholders.push({ placeholder: placeholder, original: match });
			return placeholder;
		});

		var escapedText = processedText.replace(/~/g, '\\~');

		var cleanedMarkdownText = escapedText.replace(/`(https?:\/\/[^\s`)]+)`/g, '$1');

		// === 인용 [n] 마커 보호 (출처 섹션 내부의 [n]은 제외) ===
		// "출처:", "**출처**", "출처 목록", "참고문헌", "Sources:" 등 마커 이후의 [n]은
		// 출처 목록의 일부이므로 <sup>으로 변환하지 않고 평문으로 남김
		var sourceMarkerRegex = /(?:\*{0,2}출처\*{0,2}\s*:?|출처목록|출처\s*목록|참고문헌|참고\s*문헌|\*{0,2}Sources?\*{0,2}\s*:|\*{0,2}References?\*{0,2}\s*:)/i;
		var sourceMarkerMatch = sourceMarkerRegex.exec(cleanedMarkdownText);
		var sourceMarkerIndex = sourceMarkerMatch ? sourceMarkerMatch.index : -1;

		var citrefPlaceholders = [];
		var srcrefPlaceholders = [];
		cleanedMarkdownText = cleanedMarkdownText.replace(/\[(\d+)\]/g, function (match, num, offset) {
			// 출처 섹션 이후의 [n]은 별도 마커로 보호 → 최종적으로 평문 [n]으로 복원
			if (sourceMarkerIndex !== -1 && offset >= sourceMarkerIndex) {
				var srcPh = '<!-- SRCREF_' + num + ' -->';
				srcrefPlaceholders.push({ placeholder: srcPh, num: num });
				return srcPh;
			}
			var ph = '<!-- CITREF_' + num + ' -->';
			citrefPlaceholders.push({ placeholder: ph, index: num });
			return ph;
		});

		if (typeof marked === 'undefined') {
			tempDiv.innerHTML = safeText.replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\n/g, '<br>');
		} else {
			tempDiv.innerHTML = marked.parse(cleanedMarkdownText);
		}

		// === HTML comment / 남은 [n] → <sup class="citation-ref"> 치환 ===
		var restoredHTML = tempDiv.innerHTML;
		// 출처 섹션의 [n]은 평문으로 복원 (marked가 링크로 오해한 것도 복원)
		restoredHTML = restoredHTML.replace(/<!--\s*SRCREF_(\d+)\s*-->/g, function (_, n) { return '[' + n + ']'; });
		restoredHTML = restoredHTML.replace(/<!--\s*CITREF_(\d+)\s*-->/g, function (_, n) { return _supHTML(n); });
		// marked가 링크로 오해한 출처 [n] → <a href="#N">N</a> 도 평문 [n]으로 복원
		if (sourceMarkerIndex !== -1) {
			restoredHTML = restoredHTML.replace(/<a\s+href=["']#(\d+)["'][^>]*>\s*\1\s*<\/a>/g, function (_, n) { return '[' + n + ']'; });
		}
		restoredHTML = restoredHTML.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
		mathPlaceholders.forEach(function (item) {
			restoredHTML = restoredHTML.replace(item.placeholder, item.original);
		});
		tempDiv.innerHTML = restoredHTML;

		if (typeof renderMathInElement !== 'undefined') {
			try {
				renderMathInElement(tempDiv, {
					delimiters: [
						{ left: '$$', right: '$$', display: true },
						{ left: '\\[', right: '\\]', display: true },
						{ left: '$', right: '$', display: false },
						{ left: '\\(', right: '\\)', display: false }
					],
					throwOnError: false,
					strict: false
				});
			} catch (e) {
				console.error('KaTeX 렌더링 오류:', e);
			}
		}

		var sourceCnt = typeof opts.sourceCnt === 'number' ? opts.sourceCnt
			: (typeof global.source_cnt !== 'undefined' ? global.source_cnt : 0);
		if (opts.source && sourceCnt > 0) {
			var source_pElement = document.createElement('p');
			source_pElement.innerHTML = '출처:';
			tempDiv.appendChild(source_pElement);
			var source_Element = document.createElement('ul');
			source_Element.classList.add('sourceTxT');
			// source 문자열 안의 [n]은 출처 목록의 번호이므로 <sup>으로 변환하지 않도록 escape
			var _escSrcRef = function (str) { return String(str).replace(/\[(\d+)\]/g, '&#91;$1&#93;'); };
			opts.source.split(',').slice(0, sourceCnt).forEach(function (part) {
				var liElement = document.createElement('li');
				liElement.innerHTML = '<a href="javascript:void(0);" class="sourceLinkBtn no-copy" rel="noopener noreferrer" onClick="sourceClick(event)">' + _escSrcRef(part.trim()) + '</a>';
				source_Element.appendChild(liElement);
			});
			tempDiv.appendChild(source_Element);
		}

		var preElements = tempDiv.querySelectorAll('pre');
		if (preElements) {
			preElements.forEach(function (pre) {
				var copyButton = '<a href="#n" class="copydivcode no-copy" alt="복사" onClick="copyCode(event)">'
					+ '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">'
					+ '<rect width="14" height="14" x="8" y="8" rx="2" ry="2"/>'
					+ '<path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>'
					+ '</svg></a>';
				pre.insertAdjacentHTML('beforeend', copyButton);
			});
		}

		// === 음악 앨범 카드 변환 ===
		tempDiv.querySelectorAll('img').forEach(function (img) {
			if (img.src.indexOf('`') !== -1) {
				img.src = img.src.replace(/`/g, '');
			}
		});
		// tempDiv.querySelectorAll('a').forEach(function (a) {
		// 	if (a.href.indexOf('`') !== -1) {
		// 		a.href = a.href.replace(/`/g, '');
		// 	}
		// });
		tempDiv.querySelectorAll('a').forEach(function (a) {
			if (a.href.indexOf('`') !== -1) {
				a.href = a.href.replace(/`/g, '');
			}

			var href = (a.getAttribute('href') || '').trim();

			// 추천 질문, 복사 버튼, 파일 뷰어 등 기존 기능은 유지
			if (
				!href ||
				href.startsWith('#') ||
				a.hasAttribute('download') ||
				a.matches('.viewer-link, .sourceLinkBtn, .copydivcode') ||
				a.closest('ul[class^="addquestion"]')
			) {
				return;
			}

			// 일반 웹 링크에 적용 (상대 경로 포함)
			if (a.protocol === 'http:' || a.protocol === 'https:') {
				a.target = '_blank';
				a.relList.add('noopener');
			}
		});

		var musicAlbums = [];
		var audioExtRegex = /\.(mp3|wav|ogg|m4a)(\?.*)?$/i;

		var extractAudioUrlFromText = function (text) {
			if (!text) return null;
			var cleaned = text.replace(/`/g, '').trim();
			return audioExtRegex.test(cleaned) ? cleaned : null;
		};

		var allEls = Array.from(tempDiv.querySelectorAll('*'));
		var elOrder = new Map();
		allEls.forEach(function (el, i) { elOrder.set(el, i); });

		var extractAudioFromEl = function (el) {
			if (el.tagName === 'A') {
				var href = el.href;
				if (audioExtRegex.test(href.toLowerCase())) {
					return { url: href, sourceEl: el, removeEl: el };
				}
			}
			if (el.tagName === 'CODE') {
				var url = extractAudioUrlFromText(el.textContent);
				if (url) {
					var blockContainer = el.closest('ul, ol, p, div');
					return { url: url, sourceEl: el, removeEl: blockContainer && blockContainer !== tempDiv ? blockContainer : el };
				}
			}
			return null;
		};

		var findNearestAudioAfter = function (img) {
			var startIdx = elOrder.get(img);
			if (startIdx === undefined) return null;
			for (var i = startIdx + 1; i < allEls.length; i++) {
				var info = extractAudioFromEl(allEls[i]);
				if (info) return info;
			}
			return null;
		};

		var findNearestHeadingBefore = function (img) {
			var startIdx = elOrder.get(img);
			if (startIdx === undefined) return null;
			for (var j = startIdx - 1; j >= 0; j--) {
				var hEl = allEls[j];
				if (/^H[1-6]$/.test(hEl.tagName)) {
					var t = hEl.textContent.trim();
					if (t) return t;
				}
			}
			return null;
		};

		var usedRemoveEls = new Set();
		tempDiv.querySelectorAll('img').forEach(function (img) {
			var audioInfo = findNearestAudioAfter(img);
			if (!audioInfo) return;
			if (usedRemoveEls.has(audioInfo.removeEl)) return;
			usedRemoveEls.add(audioInfo.removeEl);

			var trackTitle = (audioInfo.sourceEl.tagName === 'A'
				&& audioInfo.sourceEl.textContent.trim().replace(/\s*듣기\/다운로드\s*$/, ''))
				|| findNearestHeadingBefore(img)
				|| '음악';

			musicAlbums.push({
				imgElement: img,
				audioRemoveEl: audioInfo.removeEl,
				imgUrl: img.src,
				audioUrl: audioInfo.url,
				trackTitle: trackTitle
			});
		});

		musicAlbums.forEach(function (album, index) {
			var imgElement = album.imgElement;
			var audioRemoveEl = album.audioRemoveEl;
			var imgUrl = album.imgUrl;
			var audioUrl = album.audioUrl;
			var trackTitle = album.trackTitle;
			var fileName = trackTitle + '.' + (audioUrl.split('?')[0].match(/\.([a-z0-9]+)$/i) || ['', 'mp3'])[1];

			var albumCard = document.createElement('div');
			albumCard.className = 'album-card';
			albumCard.setAttribute('data-album-index', index);
			albumCard.innerHTML = '<div class="album-cover">'
				+ '<img src="' + imgUrl + '" alt="' + trackTitle + '" class="album-cover-img">'
				+ '</div>'
				+ '<div class="album-info">'
				+ '<div class="album-title">' + trackTitle + '</div>'
				+ '<div class="album-controls">'
				+ '<button class="album-play-btn" onclick="toggleAlbumPlay(this, \'' + audioUrl + '\')">'
				+ '<svg class="album-btn-play-icon" xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><polygon points="5 3 19 12 5 21 5 3"/></svg>'
				+ '<svg class="album-btn-pause-icon" style="display:none;" xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/></svg>'
				+ '</button>'
				+ '<div class="album-progress" onclick="seekAlbumMusic(event, this, \'' + audioUrl + '\')">'
				+ '<div class="album-progress-fill"></div>'
				+ '<div class="album-progress-thumb"></div>'
				+ '</div>'
				+ '<span class="album-time">0:00 / 0:00</span>'
				+ '</div>'
				+ '<div class="album-download-all">'
				+ '<button onclick="downloadFile(\'' + audioUrl + '\', \'' + fileName + '\')">'
				+ '<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>'
				+ '다운로드</button>'
				+ '</div>'
				+ '</div>'
				+ '<audio class="album-audio" src="' + audioUrl + '" preload="metadata"></audio>';

			var parent = imgElement.parentNode;
			parent.insertBefore(albumCard, imgElement);
			if (imgElement.parentNode === parent) {
				parent.removeChild(imgElement);
			}
			if (audioRemoveEl && audioRemoveEl.parentNode) {
				audioRemoveEl.parentNode.removeChild(audioRemoveEl);
			}
			var nextNode = albumCard.nextSibling;
			while (nextNode && nextNode.nodeType === 3) {
				var text = nextNode.textContent.trim();
				if (!text) {
					var removeNode = nextNode;
					nextNode = nextNode.nextSibling;
					parent.removeChild(removeNode);
				} else {
					break;
				}
			}
		});

		var processedImages = new Set(musicAlbums.map(function (a) { return a.imgElement; }));
		var imgElements = tempDiv.querySelectorAll('img');
		imgElements.forEach(function (img) {
			if (processedImages.has(img)) return;
			var imgUrl = img.src;
			var fileName = img.alt && img.alt !== '생성된 이미지' ? img.alt + '.png' : 'image.png';
			var imgContainer = document.createElement('div');
			imgContainer.className = 'image-container';
			imgContainer.innerHTML = '<div class="image-wrapper">' + img.outerHTML + '</div>'
				+ '<button class="download-btn" onclick="downloadFile(\'' + imgUrl + '\', \'' + fileName + '\')" title="이미지 다운로드">'
				+ '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>'
				+ '</button>';
			img.parentNode.replaceChild(imgContainer, img);
		});

		// === 동영상 플레이어 변환 ===
		// 마크다운 링크 [제목](video_url) → <video controls> 플레이어 + 다운로드 버튼
		var videoExtRegex = /\.(mp4|webm|mov|avi|mkv|m4v|ogv|mpg|mpeg|3gp)(\?.*)?$/i;

		var sanitizeFileName = function (name) {
			if (!name) return '';
			// 파일명으로 사용 불가능한 문자 제거 (윈도우/리눅스 공통)
			return String(name).replace(/[\\/:*?"<>|]/g, '_').replace(/\s+/g, ' ').trim();
		};

		var extractVideoUrlFromText = function (text) {
			if (!text) return null;
			var cleaned = text.replace(/`/g, '').trim();
			return videoExtRegex.test(cleaned) ? cleaned : null;
		};

		var buildVideoCard = function (videoUrl, titleText) {
			var ext = (videoUrl.split('?')[0].match(/\.([a-z0-9]+)$/i) || ['', 'mp4'])[1];
			var baseName = videoUrl.split('?')[0].split('/').pop() || ('video.' + ext);
			var cleanTitle = sanitizeFileName(titleText);
			var fileName = cleanTitle ? (cleanTitle + '.' + ext) : baseName;
			// onclick 안전하게 이스케이프 (작은따옴표, 백슬래시 처리)
			var safeUrl = videoUrl.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
			var safeFileName = fileName.replace(/\\/g, '\\\\').replace(/'/g, "\\'");

			var videoContainer = document.createElement('div');
			videoContainer.className = 'video-container';
			videoContainer.innerHTML =
				'<div class="video-wrapper">'
				+ '<video controls playsinline preload="metadata" src="' + _attrEscape(videoUrl) + '"></video>'
				+ '</div>'
				+ '<div class="video-info">'
				+ (titleText ? '<span class="video-title">' + titleText.replace(/</g, '&lt;').replace(/>/g, '&gt;') + '</span>' : '')
				+ '<button class="video-download-btn" onclick="downloadFile(\'' + safeUrl + '\', \'' + safeFileName + '\')" title="동영상 다운로드">'
				+ '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>'
				+ ' 다운로드</button>'
				+ '</div>';
			return videoContainer;
		};

		// 1) <a href="video_url"> 형태 처리 (마크다운 링크)
		var videoLinks = tempDiv.querySelectorAll('a');
		videoLinks.forEach(function (a) {
			var href = a.getAttribute('href') || '';
			if (!videoExtRegex.test(href.toLowerCase())) return;
			var titleText = (a.textContent || '').trim();
			var videoCard = buildVideoCard(href, titleText);
			a.parentNode.replaceChild(videoCard, a);
		});

		// 2) <code>video_url</code> 형태 처리 (단독 URL 인라인 코드)
		var codeEls = tempDiv.querySelectorAll('code');
		codeEls.forEach(function (code) {
			var url = extractVideoUrlFromText(code.textContent);
			if (!url) return;
			var videoCard = buildVideoCard(url, '');
			var parent = code.parentNode;
			if (parent) {
				parent.replaceChild(videoCard, code);
			}
		});

		var htmlContent = tempDiv.innerHTML;
		tempDiv.remove();
		return htmlContent;
	}

	global.renderAgentContent = renderAgentContent;

	// === Tool 로딩 상태 제어함수 (ui.js → 각 채팅 Vue 인스턴스 호출) ===
	// tool 이름 → 한국어 라벨
	var TOOL_LABEL_MAP = {
		'generate_image': '그림을 그리는 중...',
		'generate_banner': '배너를 만드는 중...',
		'generate_music': '음악을 만드는 중...',
		'generate_video': '동영상을 만드는 중...',
		'generate_video_from_image': '동영상을 만드는 중...',
		'web_search': '웹 검색 중...',
		'search_web': '웹 검색 중...',
		'search_knowledge': '지식 검색 중...',
		'knowledge_search': '지식 검색 중...',
		'thinking': '생각 중...'
	};

	function toolLabel(name) {
		if (!name) return '';
		var lower = String(name).toLowerCase();
		if (TOOL_LABEL_MAP[lower]) return TOOL_LABEL_MAP[lower];
		return String(name) + ' 실행 중...';
	}

	/**
	 * tool_start 이벤트 → Vue 마지막 'a' 메시지에 toolStatus 설정
	 * 일반 모드 SSE 파서 + 에이전트 모드 sendAgentMessage 양쪽에서 호출됨
	 */
	function setAgentToolLoading(toolName) {
		var inst = global.__chattingVueInstance;
		if (!inst || !Array.isArray(inst.messageList)) return;
		var label = toolLabel(toolName);
		if (!label) return;
		for (var i = inst.messageList.length - 1; i >= 0; i--) {
			var m = inst.messageList[i];
			if (m && m.type === 'a' && !m.isComplete) {
				m.toolStatus = label;
				break;
			}
		}
		if (typeof inst.$forceUpdate === 'function') inst.$forceUpdate();
	}

	/**
	 * tool_end 이벤트 → toolStatus 제거
	 */
	function clearAgentToolLoading() {
		var inst = global.__chattingVueInstance;
		if (!inst || !Array.isArray(inst.messageList)) return;
		for (var i = inst.messageList.length - 1; i >= 0; i--) {
			var m = inst.messageList[i];
			if (m && m.type === 'a') {
				m.toolStatus = '';
				break;
			}
		}
		if (typeof inst.$forceUpdate === 'function') inst.$forceUpdate();
	}

	/**
	 * 스트림 완료 시 마지막 'a' 메시지의 toolStatus 초기화
	 */
	function resetAgentToolLoading() {
		clearAgentToolLoading();
		var inst = global.__chattingVueInstance;
		if (!inst) return;
		if (inst.currentLoadingDiv == null || inst.currentLoadingDiv === -1) return;
		inst.currentLoadingDiv = -1;
		if (typeof inst.$forceUpdate === 'function') inst.$forceUpdate();
	}

	global.setAgentToolLoading = setAgentToolLoading;
	global.clearAgentToolLoading = clearAgentToolLoading;
	global.resetAgentToolLoading = resetAgentToolLoading;

	// === 인용 툴팁 (Citation Tooltip) — 순수 DOM 버전 ===
	// Vue 컴포넌트의 enhanceCitations/createCitationReference 등을 agent UI 에서도 쓸 수 있게
	var _citationTooltipSeq = 0;

	function _citationUrl(value) {
		if (!value) return null;
		var cleaned = String(value).replace(/`/g, '').trim();   // SSE URL 의 백틱 제거
		try {
			var url = new URL(cleaned);
			return ['http:', 'https:'].includes(url.protocol) ? url : null;
		} catch (_) {
			return null;
		}
	}

	function _closeCitationPopovers(except, restoreFocus) {
		document.querySelectorAll('.citation-tooltip.is-open').forEach(function (tooltip) {
			if (tooltip === except) return;
			var trigger = document.querySelector('[data-tooltip-id="' + tooltip.id + '"]');
			var containedFocus = restoreFocus && trigger === document.activeElement;
			tooltip.classList.remove('is-open');
			if (trigger) {
				trigger.classList.remove('is-open');
				if (containedFocus) trigger.focus();
				trigger.setAttribute('aria-expanded', 'false');
			}
		});
	}

	function _positionCitationTooltip(trigger, tooltip) {
		var VIEWPORT_INSET = 12, TOOLTIP_GAP = 8;
		var triggerRect = trigger.getBoundingClientRect();
		var tooltipRect = tooltip.getBoundingClientRect();
		var minimumCenter = VIEWPORT_INSET + tooltipRect.width / 2;
		var maximumCenter = Math.max(minimumCenter, window.innerWidth - VIEWPORT_INSET - tooltipRect.width / 2);
		var triggerCenter = triggerRect.left + triggerRect.width / 2;
		var resolvedCenter = Math.min(Math.max(triggerCenter, minimumCenter), maximumCenter);
		var aboveTop = triggerRect.top - tooltipRect.height - TOOLTIP_GAP;
		var belowTop = triggerRect.bottom + TOOLTIP_GAP;
		var preferredTop = aboveTop >= VIEWPORT_INSET ? aboveTop : belowTop;
		var maximumTop = Math.max(VIEWPORT_INSET, window.innerHeight - VIEWPORT_INSET - tooltipRect.height);
		var resolvedTop = Math.min(Math.max(preferredTop, VIEWPORT_INSET), maximumTop);
		tooltip.style.setProperty('--citation-tooltip-left', resolvedCenter + 'px');
		tooltip.style.setProperty('--citation-tooltip-top', resolvedTop + 'px');
	}

	function _createCitationReference(item) {
		var ref = document.createElement('sup');
		ref.className = 'citation-ref';
		ref.setAttribute('role', 'presentation');

		var trigger = document.createElement('button');
		trigger.type = 'button';
		trigger.className = 'citation-trigger';
		trigger.textContent = '[' + item.index + ']';
		trigger.setAttribute('aria-label', '[' + item.index + '], 출처 인용 참조');
		trigger.setAttribute('aria-expanded', 'false');

		var tooltip = document.createElement('span');
		tooltip.className = 'citation-tooltip';
		tooltip.setAttribute('role', 'note');
		tooltip.id = 'citation-tooltip-' + (++_citationTooltipSeq);
		trigger.setAttribute('aria-controls', tooltip.id);
		trigger.setAttribute('data-tooltip-id', tooltip.id);

		var title = document.createElement('span');
		title.className = 'citation-tooltip-title';
		title.id = tooltip.id + '-title';
		title.textContent = item.title || ('출처 ' + item.index);
		tooltip.setAttribute('aria-labelledby', title.id);
		tooltip.appendChild(title);

		var url = _citationUrl(item.url);
		if (url) {
			var source = document.createElement('span');
			source.className = 'citation-tooltip-source';
			source.textContent = url.hostname.replace(/^www\./, '');
			tooltip.appendChild(source);

			var link = document.createElement('a');
			link.className = 'citation-tooltip-link';
			link.href = url.href;
			link.target = '_blank';
			link.setAttribute('rel', 'noopener noreferrer');
			link.textContent = '출처 열기 ↗';
			link.title = '출처 열기: ' + (item.title || ('출처 ' + item.index)) + (url.hostname ? ', ' + url.hostname.replace(/^www\./, '') : '') + ' (새 창에서 열림)';
			link.addEventListener('click', function () { _closeCitationPopovers(null, false); trigger.focus(); });
			tooltip.appendChild(link);
		} else {
			var src2 = document.createElement('span');
			src2.className = 'citation-tooltip-source';
			src2.textContent = '파일 출처';
			tooltip.appendChild(src2);
		}

		var openTooltip = function () {
			_closeCitationPopovers(tooltip, false);
			_positionCitationTooltip(trigger, tooltip);
			tooltip.classList.add('is-open');
			trigger.classList.add('is-open');
			trigger.setAttribute('aria-expanded', 'true');
		};
		var closeTooltip = function () {
			tooltip.classList.remove('is-open');
			trigger.classList.remove('is-open');
			trigger.setAttribute('aria-expanded', 'false');
		};

		/*var closeButton = document.createElement('button');
		closeButton.type = 'button';
		closeButton.className = 'citation-tooltip-close';
		closeButton.textContent = '×';
		closeButton.title = '닫기';
		closeButton.setAttribute('aria-label', '인용 툴팁 닫기');
		closeButton.addEventListener('click', function (event) {
			event.stopPropagation();
			closeTooltip();
			trigger.classList.remove('is-open');
			trigger.setAttribute('aria-expanded', 'false');
			setTimeout(function(){
				trigger.focus();
			}, 100)
		});*/
		tooltip.appendChild(closeButton);

		trigger.addEventListener('click', function (event) {
			event.stopPropagation();
			if (tooltip.classList.contains('is-open')) { closeTooltip(); } else { openTooltip(); }
		});

		ref.appendChild(trigger);
		document.body.appendChild(tooltip);
		return ref;
	}

	/**
	 * enhanceCitations — 이제 불필요 (legacy 호환용 no-op)
	 * renderAgentContent 가 HTML 단계에서 data-attribute 포함 <sup> 을 생성하고,
	 * 전역 click delegate 가 동적으로 툴팁을 생성/토글함
	 */
	global.enhanceCitations = function enhanceCitations() { /* no-op */ };

	// === data-attribute 기반 툴팁 동적 생성 헬퍼 ===
	var _citationTooltipSeq = 0;
	function _buildTooltipFromAttrs(ref) {
		var index = ref.getAttribute('data-citation-index') || '';
		var title = ref.getAttribute('data-citation-title') || ('출처 ' + index);
		var urlStr = ref.getAttribute('data-citation-url') || '';

		var tooltip = document.createElement('div');
		tooltip.className = 'citation-tooltip';
		tooltip.setAttribute('role', 'note');
		tooltip.id = 'citation-tooltip-' + (++_citationTooltipSeq);

		var titleEl = document.createElement('span');
		titleEl.className = 'citation-tooltip-title';
		titleEl.id = tooltip.id + '-title';
		titleEl.textContent = title;
		tooltip.setAttribute('aria-labelledby', titleEl.id);
		tooltip.appendChild(titleEl);

		var url = _citationUrl(urlStr);
		if (url) {
			var srcEl = document.createElement('span');
			srcEl.className = 'citation-tooltip-source';
			srcEl.textContent = url.hostname.replace(/^www\./, '');
			tooltip.appendChild(srcEl);

			var link = document.createElement('a');
			link.className = 'citation-tooltip-link';
			link.href = url.href;
			link.target = '_blank';
			link.setAttribute('rel', 'noopener noreferrer');
			link.textContent = '출처 열기 ↗';
			link.title = '출처 열기: ' + title + (url.hostname ? ', ' + url.hostname.replace(/^www\./, '') : '') + ' (새 창에서 열림)';
			tooltip.appendChild(link);
		} else {
			var src2 = document.createElement('span');
			src2.className = 'citation-tooltip-source';
			src2.textContent = '파일 출처';
			tooltip.appendChild(src2);
		}
		var closeButton = document.createElement('button');
		closeButton.type = 'button';
		closeButton.className = 'citation-tooltip-close';
		closeButton.textContent = '×';
		closeButton.title = '닫기';
		closeButton.setAttribute('aria-label', '인용 툴팁 닫기');
		closeButton.addEventListener('click', function (event) {
			event.stopPropagation();
			tooltip.classList.remove('is-open');
			document.querySelector('.citation-trigger.is-open').setAttribute('aria-expanded', 'false');
			document.querySelector('.citation-trigger.is-open').classList.remove('is-open');
			_closeCitationPopovers(null, true);
			setTimeout(function(){
				document.querySelector('[data-active-id="' + tooltip.id + '"]').focus();
			}, 100)
		});
		tooltip.appendChild(closeButton);
		return tooltip;
	}

	// 전역 click — 인용 툴팁 닫기 + 열기 (capture phase 로 등록해서 stopPropagation 우회)
	document.addEventListener('click', function (event) {
		var t = event.target;
		if (!(t instanceof Element)) return;

		// === .citation-ref 클릭 → 툴팁 동적 생성/토글 ===
		var ref = t.closest('.citation-ref');
		if (ref) {
			event.stopPropagation();
			// 이미 열려 있는지 확인
			var openTrigger = document.querySelector('.citation-trigger.is-open');
			
			if (openTrigger && openTrigger.closest('.citation-ref') === ref) {
				openTrigger.classList.remove('is-open');
				// 같은 ref → 닫기
				_closeCitationPopovers(null, true);
				return;
			}
			// 다른 ref → 기존 모두 닫고 새로 생성
			_closeCitationPopovers(null, false);

			var trigger = ref.querySelector('.citation-trigger') || ref;
			var tooltip = _buildTooltipFromAttrs(ref);
			trigger.setAttribute('aria-controls', tooltip.id);
			trigger.setAttribute('data-tooltip-id', tooltip.id);
			trigger.setAttribute('data-active-id', tooltip.id);
			trigger.setAttribute('aria-expanded', 'true');
			trigger.classList.add('is-open');
			document.body.appendChild(tooltip);
			_positionCitationTooltip(trigger, tooltip);
			tooltip.classList.add('is-open');
			tooltip.tabIndex = 0;
			setTimeout(function(){
				tooltip.focus();
			}, 100)
			return;
		}

		// === 외부 클릭 → 모두 닫기 ===
		if (!t.closest('.citation-tooltip')) {
			_closeCitationPopovers(null, false);
		}
	}, true);

	document.addEventListener('keydown', function (event) {
		if (event.key === 'Escape') _closeCitationPopovers(null, true);
	});
	window.addEventListener('resize', function () {
		document.querySelectorAll('.citation-tooltip.is-open').forEach(function (tooltip) {
			var trigger = document.querySelector('[data-tooltip-id="' + tooltip.id + '"]');
			if (trigger) _positionCitationTooltip(trigger, tooltip);
		});
	});

	// === 업무연락처 테이블 렌더러 ===
	// SSE done 프레임 work_contacts 배열 → HTML 테이블 변환
	// 각 채팅 Vue 컴포넌트(popup/index/index2/index3)에서 공통 사용

	/**
	 * 업무연락처 배열 → HTML 테이블 (테마 무관 기본 스타일)
	 * @param {Array} contacts - work_contacts 배열
	 * @returns {string} HTML 문자열
	 */
	function buildWorkContactsHtml(contacts) {
		if (!Array.isArray(contacts) || contacts.length === 0) return '';

		var rows = '';
		for (var i = 0; i < contacts.length; i++) {
			var c = contacts[i];
			var workText = (c.work || '').replace(/\r\n/g, '\n').replace(/\n/g, '<br>');
			var phone = (c.phone || '').trim();
			var phoneSafe = phone.replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
			var phoneHtml = phone
				? '<a href="tel:' + phoneSafe + '" class="wc-phone">' + phoneSafe + '</a>'
				: '';
			var dept = (c.department || '').replace(/</g, '&lt;').replace(/>/g, '&gt;');
			var team = (c.team || '').replace(/</g, '&lt;').replace(/>/g, '&gt;');
			var pos = (c.position || '').replace(/</g, '&lt;').replace(/>/g, '&gt;');

			// 데스크톱용 테이블 행
			rows += '<tr>'
				+ '<td class="wc-department">' + dept + '</td>'
				+ '<td class="wc-team">' + team + '</td>'
				+ '<td class="wc-position">' + pos + '</td>'
				+ '<td class="wc-phone-cell">' + phoneHtml + '</td>'
				+ '<td class="wc-work">' + workText + '</td>'
				+ '</tr>';
		}

		return '<div class="work-contacts-wrap">'
			+ '<div class="work-contacts-title">업무 연락처</div>'
			+ '<table class="work-contacts-table wc-dt" width="100%">'
			+ '<thead><tr>'
			+ '<th>부서</th>'
			+ '<th>팀</th>'
			+ '<th>직책</th>'
			+ '<th>연락처</th>'
			+ '<th>업무내용</th>'
			+ '</tr></thead>'
			+ '<tbody>' + rows + '</tbody>'
			+ '</table>'
			+ '</div>';
	}

	global.buildWorkContactsHtml = buildWorkContactsHtml;

})(window);
