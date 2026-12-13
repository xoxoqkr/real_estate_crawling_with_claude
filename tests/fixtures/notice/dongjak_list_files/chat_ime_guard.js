(function installChatImeEnterGuard(window, document) {
	'use strict';

	if (window.__chatImeEnterGuardInstalled) {
		return;
	}
	window.__chatImeEnterGuardInstalled = true;

	const composingTargets = new WeakSet();
	const suppressedEnterCycles = new WeakSet();
	const pendingSubmitTargets = new WeakMap();
	const queuedSubmitTargets = new WeakSet();
	let lastCompositionEndTarget = null;
	let lastCompositionEndAt = 0;

	function isChatInput(target) {
		return target instanceof Element && target.matches(
			'.new-input-container textarea, .input-container textarea'
		);
	}

	function isEnter(event) {
		return event.key === 'Enter' || event.keyCode === 13;
	}

	function getImeConfirmationState(event) {
		const target = event.target;
		const isComposing = event.isComposing || event.keyCode === 229 || composingTargets.has(target);
		const justFinishedComposing = target === lastCompositionEndTarget &&
			Date.now() - lastCompositionEndAt < 100;

		if (justFinishedComposing) {
			lastCompositionEndTarget = null;
			lastCompositionEndAt = 0;
		}

		if (isComposing) {
			return 'composing';
		}
		if (justFinishedComposing) {
			return 'just-finished';
		}
		return '';
	}

	function queueChatSubmit(target) {
		if (queuedSubmitTargets.has(target)) {
			return;
		}

		queuedSubmitTargets.add(target);
		window.setTimeout(function () {
			queuedSubmitTargets.delete(target);
			const sendButton = document.getElementById('sendMessagea');
			if (sendButton && !sendButton.disabled) {
				sendButton.click();
			}
		}, 0);
	}

	document.addEventListener('compositionstart', function (event) {
		if (!isChatInput(event.target)) {
			return;
		}
		composingTargets.add(event.target);
		lastCompositionEndTarget = null;
		lastCompositionEndAt = 0;
	}, true);

	document.addEventListener('compositionend', function (event) {
		if (!isChatInput(event.target)) {
			return;
		}

		composingTargets.delete(event.target);
		const pendingSubmitAt = pendingSubmitTargets.get(event.target);
		pendingSubmitTargets.delete(event.target);
		if (typeof pendingSubmitAt === 'number' && Date.now() - pendingSubmitAt < 150) {
			lastCompositionEndTarget = null;
			lastCompositionEndAt = 0;
			queueChatSubmit(event.target);
			return;
		}

		// Safari는 조합 종료 이벤트를 Enter 키 이벤트보다 먼저 보낼 수 있다.
		lastCompositionEndTarget = event.target;
		lastCompositionEndAt = Date.now();
	}, true);

	function stopImeEnter(event) {
		if (!isEnter(event) || !isChatInput(event.target)) {
			return;
		}

		const confirmationState = getImeConfirmationState(event);
		const shouldSuppress = suppressedEnterCycles.has(event.target) || confirmationState;
		if (!shouldSuppress) {
			return;
		}

		if (confirmationState === 'composing' && event.type !== 'keyup') {
			pendingSubmitTargets.set(event.target, Date.now());
		}
		if (confirmationState === 'just-finished' && event.type !== 'keyup') {
			queueChatSubmit(event.target);
		}

		suppressedEnterCycles.add(event.target);
		event.stopImmediatePropagation();

		if (event.type === 'keyup') {
			suppressedEnterCycles.delete(event.target);
		}
	}

	['keydown', 'keypress', 'keyup'].forEach(function (eventName) {
		document.addEventListener(eventName, stopImeEnter, true);
	});
})(window, document);
