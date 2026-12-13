/*!
 * sns-share.js — 정책검색 결과 카드 SNS 공유 팝업 (기획서 AI검색결과 V1.2 p.11)
 *
 * 사용법
 *   1) 이 파일과 sns-share.css 를 페이지에 넣는다.
 *   2) 카드의 공유 아이콘에 class="sns-share-btn" 과 data-share-* 속성을 단다.
 *        data-share-url    (필수) 공유할 링크(정책 '자세히보기' 주소). 단, data-share-text가 있으면 생략 가능 → 주소 없이 글만 공유
 *        data-share-title  (필수) 정책 제목
 *        data-share-desc   (선택) 한두 줄 설명 — 카카오 카드에만 쓰임
 *        data-share-image  (선택) 썸네일 이미지 주소 — 카카오 카드에만 쓰임
 *        data-share-text   (선택) 함께 보낼 본문(채팅 답변 등). 있으면 카카오·밴드·X는 글에 넣고,
 *                          글을 넣을 수 없는 페이스북·네이버블로그·인스타그램은 제목+본문+링크를 복사해 둔다
 *                          (채팅 답변·답변요약은 로그인해야 보이는 화면이라 주소 없이 이 값만 넘긴다)
 *   3) 보여줄 SNS를 전역 변수로 만들고 SnsShare.init() 을 한 번 호출한다.
 *        var sns_channels = ['facebook', 'kakao'];   // search.htm #55
 *        SnsShare.init();                             // search.htm #275
 *        - 넣을 수 있는 값: facebook, kakao, band, naverblog, x, instagram (팝업 순서는 이 순서로 고정)
 *        - sns_channels 를 만들지 않으면 6개 모두, 빈 배열이면 SNS 없이 URL 복사만
 *        - 카카오 키: var sns_kakao_key = '...'; (카카오 JavaScript 키, 없으면 카카오 클릭 시 안내 문구)
 *        - SnsShare.init({ channels: [...], kakaoJsKey: '...' }) 처럼 직접 넘기면 그 값을 먼저 쓴다.
 *
 * 외부 라이브러리 없음(카카오만 SDK를 필요할 때 불러옴). ES5 문법 + Element.closest 사용(IE 미지원).
 */
(function (global) {
    'use strict';

    var enc = encodeURIComponent;

    // 채널별 공유창 주소. 카카오만 SDK로 처리한다.
    // 밴드·네이버는 공식 문서를 직접 확인하지 못해 실제 동작으로 검증 필요(README 참고).
    var CHANNELS = {
        facebook: {
            label: '페이스북',
            home: 'https://www.facebook.com/',
            build: function (d) { return 'https://www.facebook.com/sharer/sharer.php?u=' + enc(d.url); }
        },
        kakao: { label: '카카오', sdk: true },
        band: {
            label: '밴드',
            // 공유 주소가 약 8KB를 넘으면 밴드가 거부함(414 / 페이지를 찾을 수 없음) → 제목+본문을 500자로 줄임
            limit: 500,
            build: function (d) {
                return 'https://band.us/plugin/share?body=' + enc(cut(d.title + (d.text ? '\n\n' + d.text : ''), CHANNELS.band.limit) + (d.url ? '\n' + d.url : '')) +
                    '&route=' + enc(global.location.hostname);
            }
        },
        naverblog: {
            label: '네이버블로그',
            // 블로그 글쓰기로 바로 감. (share.naver.com/web/shareView는 블로그·카페 선택 화면을 한 번 거침)
            home: 'https://blog.naver.com/GoBlogWrite.naver',
            build: function (d) { return 'https://blog.naver.com/openapi/share?url=' + enc(d.url) + '&title=' + enc(d.title); }
        },
        x: {
            label: 'X (구 트위터)',
            // X는 한글을 2자로 세서 280자 제한 → 본문이 있으면 제목+본문을 줄임 (주소가 있으면 110자, 글만 공유면 135자)
            limit: function (d) { return d.url ? 110 : 135; },
            build: function (d) { return 'https://twitter.com/intent/tweet?text=' + enc(d.text ? cut(d.title + '\n' + d.text, CHANNELS.x.limit(d)) : d.title) + (d.url ? '&url=' + enc(d.url) : ''); }
        },
        // 인스타그램은 웹에서 링크를 넣어 여는 공유 주소가 없음 → shareInstagram 참고
        instagram: { label: '인스타그램', custom: true }
    };
    var ORDER = ['facebook', 'kakao', 'band', 'naverblog', 'x', 'instagram'];

    var KAKAO_SDK_SRC = 'https://t1.kakaocdn.net/kakao_js_sdk/2.7.4/kakao.min.js'; // 버전은 카카오 문서에서 최신 확인

    var opts = { channels: ORDER.slice(), kakaoJsKey: '' };
    var popup = null;       // 팝업 DOM (페이지에 하나만 만들어 재사용)
    var current = null;     // 지금 열린 카드의 공유 데이터
    var currentBtn = null;
    var bound = false;

    // 페이지에 토스트(window.toast.show)가 있으면 그것을, 없으면 alert
    function notify(msg, type) {
        if (global.toast && typeof global.toast.show === 'function') global.toast.show(msg, type || 'error'); else alert(msg);
    }

    function isHttpUrl(u) { return /^https?:\/\//i.test(String(u || '')); }
    function cut(t, n) { t = String(t || ''); return t.length > n ? t.slice(0, n - 1) + '…' : t; }
    // 복사용 전체 글: 제목 / 본문 / 링크
    function fullText(d) { return [d.title, d.text, d.url].filter(function (v) { return v; }).join('\n\n'); }

    function readData(btn) {
        var d = {
            url: btn.getAttribute('data-share-url') || '',
            title: btn.getAttribute('data-share-title') || '',
            desc: btn.getAttribute('data-share-desc') || '',
            image: btn.getAttribute('data-share-image') || '',
            text: btn.getAttribute('data-share-text') || ''
        };
        if (!d.url) {
            if (!d.text) return null;
            d.textOnly = true;                  // 주소 없이 글만 공유
        } else if (!isHttpUrl(d.url)) return null;   // javascript: 등 이상한 주소 차단
        if (!isHttpUrl(d.image)) d.image = '';
        return d;
    }

    // ---------- 공유 동작 ----------
    // SNS 공유 화면은 크기를 정하지 않고 _blank로 열어 일반 새 창(새 탭)으로 크게 보여줌
    // (크기를 지정하면 작은 팝업 창이 됨)
    function openWindow(url) {
        var win = global.open(url, '_blank');
        if (win) { try { win.opener = null; } catch (e) {} } else { global.location.href = url; } // 팝업 차단 시 현재 창으로
    }

    var kakaoWaiting = [];   // SDK를 불러오는 동안 쌓인 콜백
    function loadKakao(cb) {
        if (global.Kakao && global.Kakao.init) return cb();   // Kakao.Share는 init 뒤에 생겨서 init으로 확인
        kakaoWaiting.push(cb);
        if (kakaoWaiting.length > 1) return;                    // 이미 불러오는 중이면 끝나기를 기다림
        var s = document.createElement('script');
        s.src = KAKAO_SDK_SRC; s.async = true; s.crossOrigin = 'anonymous';
        s.onload = function () { var w = kakaoWaiting; kakaoWaiting = []; w.forEach(function (f) { f(); }); };
        s.onerror = function () { kakaoWaiting = []; notify('카카오 공유를 불러오지 못했습니다. URL 복사를 이용해 주세요.'); };
        document.head.appendChild(s);
    }

    // 카카오 텍스트 메시지 본문: 제목 + 본문(없으면 설명). 최대 200자
    function kakaoText(d) { return d.title + ((d.text || d.desc) ? '\n' + (d.text || d.desc) : ''); }
    function shareKakao(d) {
        if (!opts.kakaoJsKey) { notify('카카오 공유 설정이 필요합니다. URL 복사를 이용해 주세요.'); return; }
        loadKakao(function () {
            var K = global.Kakao;
            if (!K.isInitialized()) K.init(opts.kakaoJsKey);
            var link = d.textOnly ? {} : { webUrl: d.url, mobileWebUrl: d.url };   // 글만 공유: link는 필수 키라 빈 값
            if (d.image) {
                // 썸네일이 있으면 카드형(feed). feed는 imageUrl이 필수
                K.Share.sendDefault({
                    objectType: 'feed',
                    content: { title: d.title, description: d.desc, imageUrl: d.image, link: link },
                    buttons: [{ title: '자세히보기', link: link }]
                });
            } else {
                // 정책 카드는 썸네일이 없어서 텍스트형(text) 사용. text는 최대 200자
                var msg = {
                    objectType: 'text',
                    text: cut(kakaoText(d), 200),
                    link: link
                };
                if (!d.textOnly) msg.buttonTitle = '자세히보기';   // 글만 공유면 열 주소가 없어서 버튼 이름도 안 넣음
                K.Share.sendDefault(msg);
            }
        });
    }

    function copyText(text, done) {
        if (global.navigator.clipboard && global.isSecureContext) {
            global.navigator.clipboard.writeText(text).then(function () { done(true); }, function () { done(fallbackCopy(text)); });
        } else {
            done(fallbackCopy(text));   // http 페이지·오래된 브라우저
        }
    }
    function fallbackCopy(text) {
        var ta = document.createElement('textarea');
        ta.value = text; ta.setAttribute('readonly', '');
        ta.style.position = 'fixed'; ta.style.opacity = '0';
        document.body.appendChild(ta); ta.select();
        var ok = false; try { ok = document.execCommand('copy'); } catch (e) {}
        document.body.removeChild(ta);
        return ok;
    }

    function isMobile() {
        var ua = global.navigator.userAgent || '';
        return /Android|iPhone|iPad|iPod/i.test(ua) || (/Macintosh/.test(ua) && global.navigator.maxTouchPoints > 1); // iPadOS는 Mac으로 표시됨
    }

    // 인스타그램
    // - 휴대폰: 기기 공유 창(navigator.share) → 사용자가 인스타그램 앱(DM·스토리)을 고름
    // - PC 등: 링크 복사 + 인스타그램 새 창 → 사용자가 DM 등에 붙여넣기
    function shareInstagram(d) {
        if (isMobile() && global.navigator.share) {
            var data = { title: d.title, text: d.text ? d.title + '\n\n' + d.text : d.title };
            if (d.url) data.url = d.url;                // 글만 공유면 url을 넣지 않음
            global.navigator.share(data).catch(function (e) {
                if (e && e.name === 'AbortError') return;   // 사용자가 공유 창을 닫음
                copyThenOpen(d, '인스타그램 공유', null, '인스타그램 앱에서 붙여넣어 공유해 주세요.');
            });
            return;
        }
        copyThenOpen(d, '인스타그램 공유', 'https://www.instagram.com/', '확인을 누르면 인스타그램이 열립니다. 메시지(DM) 등에 붙여넣어 공유해 주세요.');
    }
    // 내용(또는 링크)을 먼저 복사하고(새 창으로 포커스가 넘어가기 전에) 확인창을 띄움.
    // openUrl이 있으면 확인을 누를 때 새 창으로 연다 (확인 클릭도 사용자 동작이라 팝업이 막히지 않음)
    // - 인스타그램: 웹 공유 주소가 없음
    // - 페이스북·네이버블로그: 공유창이 주소만 받아서 글을 미리 채울 수 없음
    // - X: 글자 수 제한으로 잘릴 때 전체 내용을 복사해 둠
    // openUrl이 함수면 확인을 누를 때 그 함수를 실행 (카카오 공유창)
    function copyThenOpen(d, title, openUrl, openMsg, preMsg) {
        var show = function (ok) {
            var what = d.textOnly ? '내용을' : (d.text ? '내용과 링크를' : '링크를');
            var msg = ok ? what + ' 복사했습니다.' : what + ' 복사하지 못했습니다. 공유하기 창 아래 ' + (d.textOnly ? '내용 복사' : 'URL 복사') + '를 이용해 주세요.';
            if (preMsg) msg = preMsg + '\n' + msg;
            if (openMsg) msg += '\n' + openMsg;
            confirmBox(title, msg, openUrl ? function () {
                if (typeof openUrl === 'function') openUrl(); else openWindow(openUrl);
            } : null);
        };
        var t = d.text ? fullText(d) : d.url;
        if (fallbackCopy(t)) show(true);
        else if (global.navigator.clipboard && global.isSecureContext) global.navigator.clipboard.writeText(t).then(function () { show(true); }, function () { show(false); });
        else show(false);
    }

    // 가운데 확인창. onOk가 있으면 [취소][확인], 없으면 [확인]만
    var modal = null, modalOk = null;
    function confirmBox(title, msg, onOk) {
        //close();   // 공유하기 팝업은 닫음
        if (!modal) {
            modal = document.createElement('div');
            modal.className = 'sns-share-modal';
            modal.hidden = true;
            modal.innerHTML =
                '<div class="sns-share-modal-box" role="alertdialog" aria-modal="true" aria-labelledby="snsShareModalTitle" aria-describedby="snsShareModalMsg" tabIndex="0">' +
                '<strong id="snsShareModalTitle" class="sns-share-modal-title"></strong>' +
                '<p id="snsShareModalMsg" class="sns-share-modal-msg"></p>' +
                '<div class="sns-share-modal-btns"><button type="button" class="sns-share-modal-cancel">취소</button>' +
                '<button type="button" class="sns-share-modal-ok" title="새창">확인</button></div></div>';
            document.body.appendChild(modal);
            modal.addEventListener('click', function (e) {
                var t = e.target;
                if (t.closest('.sns-share-modal-ok')) { var fn = modalOk; closeModal(); if (fn) fn(); }   // 확인 클릭 = 사용자 동작이라 새 창이 차단되지 않음
                else if (t.closest('.sns-share-modal-cancel') || t === modal) closeModal();
				//console.log("[data-snsnumber=snsNumber" + snsClickCount + "]");
				document.querySelector("[data-snsnumber=snsNumber" + snsClickCount + "]").focus();
            });
        }
        modalOk = onOk;
        modal.querySelector('.sns-share-modal-title').textContent = title;
        modal.querySelector('.sns-share-modal-msg').textContent = msg;
        modal.querySelector('.sns-share-modal-cancel').hidden = !onOk;
        modal.hidden = false;
        modal.querySelector('.sns-share-modal-box').focus();
    }
    function closeModal() {
        if (!modal || modal.hidden) return false;
        modal.hidden = true; modalOk = null;
        return true;
    }

    function share(channel, d) {
        var c = CHANNELS[channel];
        if (!c || !d) return;
        if (channel === 'instagram') shareInstagram(d);
        else if (c.sdk) {
            if (d.text && kakaoText(d).length > 200) {
                // 카카오 텍스트 메시지는 200자까지 → 전체 내용을 복사해 두고 안내
                copyThenOpen(d, '카카오톡 공유', function () { shareKakao(d); }, '확인을 누르면 카카오톡 공유가 열립니다. 나머지 내용은 대화방에 붙여넣어 주세요.',
                    '카카오톡 메시지는 200자까지라 앞부분만 들어갑니다.');
            } else shareKakao(d);
        }
        else if (d.text && channel === 'facebook') {
            // 페이스북: 공유창은 주소만 받음 → 본문을 복사해 두고, 글만 공유면 페이스북 홈을 연다
            copyThenOpen(d, '페이스북 공유', d.textOnly ? c.home : c.build(d), '확인을 누르면 페이스북이 열립니다. 게시물 만들기에 붙여넣어 주세요.');
        }
        else if (d.text && channel === 'naverblog') {
            // 네이버블로그: 공유창은 주소·제목만 받음 → 본문을 복사해 두고, 글만 공유면 블로그 글쓰기를 연다
            copyThenOpen(d, '네이버블로그 공유', d.textOnly ? c.home : c.build(d), '확인을 누르면 블로그 글쓰기가 열립니다. 본문에 붙여넣어 주세요.');
        }
        else if (d.text && channel === 'band' && (d.title + '\n\n' + d.text).length > c.limit) {
            // 밴드: 주소 길이 제한으로 앞부분만 들어감 → 전체 내용을 복사해 두고 안내
            copyThenOpen(d, '밴드 공유', c.build(d), '확인을 누르면 밴드가 열립니다. 나머지 내용은 글쓰기에 붙여넣어 주세요.',
                '밴드는 한 번에 보낼 수 있는 길이 제한이 있어 앞부분(500자)만 들어갑니다.');
        }
        else if (d.text && channel === 'x' && (d.title + '\n' + d.text).length > c.limit(d)) {
            // X: 글자 수 제한으로 앞부분만 들어감 → 전체 내용을 복사해 두고 안내
            copyThenOpen(d, 'X 공유', c.build(d), '확인을 누르면 X가 열립니다. 나머지 내용은 붙여넣어 이어서 올려 주세요.',
                'X는 글자 수 제한(한글 약 140자)이 있어 앞부분만 들어갑니다.');
        }
        else openWindow(c.build(d));
    }

    // ---------- 팝업 UI ----------
    function buildPopup() {
        var el = document.createElement('div');
        el.className = 'sns-share-pop';
        el.setAttribute('role', 'dialog');
        el.setAttribute('aria-label', '공유하기');
        el.hidden = true;
        var items = '';
        for (var i = 0; i < ORDER.length; i++) {
            var key = ORDER[i];
            if (opts.channels.indexOf(key) < 0) continue;      // 관리자 설정에서 꺼진 SNS는 안 그림
            items += '<li><button type="button" class="sns-share-item" data-channel="' + key + '">' +
                '<span class="sns-ico sns-ico-' + key + '" aria-hidden="true"></span>' +
                '<span class="sns-label">' + CHANNELS[key].label + '</span></button></li>';
        }
        el.innerHTML =
            '<div class="sns-share-head"><strong>공유하기</strong>' +
            '<button type="button" class="sns-share-close" aria-label="닫기">&times;</button></div>' +
            (items ? '<ul class="sns-share-list">' + items + '</ul>' : '') +   // 채널이 하나도 없으면 URL 복사만

            '<div class="sns-share-copy"><input type="text" class="sns-share-url" readonly>' +
            '<button type="button" class="sns-share-copybtn">URL 복사</button></div>';
        document.body.appendChild(el);
        return el;
    }

    function position(btn) {
        var r = btn.getBoundingClientRect();
        var pw = popup.offsetWidth, ph = popup.offsetHeight;
        var vw = document.documentElement.clientWidth, vh = global.innerHeight || document.documentElement.clientHeight;
        var sx = global.pageXOffset, sy = global.pageYOffset;
        // 수평: 아이콘 오른쪽 끝에 맞춤, 화면 양쪽 8px는 확보
        var left = r.right + sx - pw + 20;
        left = Math.max(sx + 8, Math.min(left, sx + vw - pw - 8));
        popup.style.left = left + 'px';
        // 수직: 아래 공간이 충분하면 아래로, 부족하면 위로
        var spaceBelow = vh - r.bottom;
        var spaceAbove = r.top;
        var gap = 8;
        var top;
        if (spaceBelow >= ph + gap || spaceBelow >= spaceAbove) {
            top = r.bottom + sy + gap;                       // 아래로
            popup.classList.remove('sns-share-pop-top');
        } else {
            top = r.top + sy - ph - gap;                    // 위로
            popup.classList.add('sns-share-pop-top');
        }
        // 스크롤 살짝 해도 팝업이 완전히 화면 밖으로 가지 않게 보정
        top = Math.max(sy + 4, Math.min(top, sy + vh - ph - 4));
        popup.style.top = top + 'px';
    }
	
	let snsOpenCount = 0;
    function open(btn) {
		snsOpenCount++;
        var d = readData(btn);
        if (!d) return;
        if (!popup) popup = buildPopup();
        current = d; currentBtn = btn;
        if (opts.kakaoJsKey && opts.channels.indexOf('kakao') >= 0) loadKakao(function () {});   // 카카오 SDK 미리 불러두기
        // 글만 공유면 아래 칸에 내용 앞부분을 보여주고 버튼은 '내용 복사'
        popup.querySelector('.sns-share-url').value = d.textOnly ? d.text : d.url;
        popup.querySelector('.sns-share-copybtn').textContent = d.textOnly ? '내용 복사' : 'URL 복사';
        popup.hidden = false;
        position(btn);
        btn.setAttribute('aria-expanded', 'true');
        btn.setAttribute('data-cnumber', 'cNumber' + snsOpenCount);
        popup.querySelector('.sns-share-close').focus();
    }

    function close() {
        if (!popup || popup.hidden) return;
        popup.hidden = true;
        if (currentBtn) { currentBtn.setAttribute('aria-expanded', 'false'); currentBtn.focus(); }
        current = null; currentBtn = null;
    }

    // 카드가 수십 개여도 이벤트는 document 하나에만 건다(검색 결과를 나중에 그려도 동작).
	let snsClickCount = 0
    function onClick(e) {
        var t = e.target;
        var btn = t.closest ? t.closest('.sns-share-btn') : null;
        if (btn) { e.preventDefault(); (currentBtn === btn) ? close() : open(btn); return; }
        if (!popup || popup.hidden) return;
        if (t.closest('.sns-share-close')) { close(); return; }
        var item = t.closest('.sns-share-item');
        if (item) {snsClickCount++; item.setAttribute('data-snsnumber', 'snsNumber' + snsClickCount); share(item.getAttribute('data-channel'), current); return; }
        if (t.closest('.sns-share-copybtn')) {
            var b = t.closest('.sns-share-copybtn');
            var label = current.textOnly ? '내용 복사' : 'URL 복사';
            copyText(current.textOnly ? fullText(current) : current.url, function (ok) {
                b.textContent = ok ? '복사됨' : '복사 실패';
                setTimeout(function () { 
					b.textContent = label; 
					b.focus();
				}, 1500);
            });
            return;
        }
        if (!t.closest('.sns-share-pop') && !t.closest('.sns-share-modal')) close();             // 바깥 클릭 시 닫기
    }

    var SnsShare = {
        init: function (o) {
            o = o || {};
            // 화살표 방향 자동 뒤집기 스타일 주입
            if (!global.__snsShareFlipStyle) {
                var s = document.createElement('style');
                s.textContent =
                    '.sns-share-pop.sns-share-pop-top{margin-top:0!important;}' +
                    '.sns-share-pop.sns-share-pop-top::before,' +
                    '.sns-share-pop.sns-share-pop-top::after{top:auto!important;bottom:-8px!important;' +
                    'border-top-color:transparent!important;border-bottom-color:inherit!important;' +
                    'transform:scaleY(-1);}';
                (document.head || document.documentElement).appendChild(s);
                global.__snsShareFlipStyle = true;
            }
            // 채널: init에 넘긴 값 → 페이지의 var sns_channels → 없으면 기본(6개 모두)
            var ch = o.channels || global.sns_channels;
            if (typeof ch === 'string') ch = ch.split(',');   // PHP에서 "facebook,kakao" 문자열로 줘도 되게
            if (ch && ch.filter) opts.channels = ch.map(function (k) { return String(k).trim(); }).filter(function (k) { return CHANNELS[k]; });
            var key = o.kakaoJsKey || global.sns_kakao_key;
            if (key) opts.kakaoJsKey = key;
            if (popup) { popup.parentNode.removeChild(popup); popup = null; current = null; currentBtn = null; }
            if (bound) return;                 // init을 여러 번 불러도 이벤트는 한 번만 연결
            bound = true;
            document.addEventListener('click', onClick);
            document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !closeModal()) close(); });   // Esc: 확인창이 있으면 확인창부터 닫기
            global.addEventListener('resize', close);
            // 페이지·가로 스크롤 영역이 움직여도 팝업이 아이콘 아래에 붙어 있게
            document.addEventListener('scroll', function () { if (popup && !popup.hidden && currentBtn) position(currentBtn); }, true);
        },
        share: share,          // 직접 호출용: SnsShare.share('x', {url, title})
        buildUrl: function (channel, d) { var c = CHANNELS[channel]; return c && c.build ? c.build(d) : null; },
        close: close
    };

    global.SnsShare = SnsShare;
})(window);