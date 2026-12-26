/**
 * Shared accessibility behaviour for public pages.
 *
 * - Modals: moves focus in on open, traps Tab, restores focus on close.
 * - Forms: shows a text error next to each invalid field and links it to the
 *   field with aria-describedby.
 *
 * Modals are opened and closed from several scripts by toggling a class, so
 * this watches the class instead of hooking every call site.
 *
 * @package    Smoketree_Plugin
 * @subpackage Smoketree_Plugin/public/js
 */

(function() {
	'use strict';

	var FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

	/* ---------------------------------------------------------------- Modals */

	var openDialog = null;
	var lastTrigger = null;

	function isOpen(el) {
		return el.classList.contains('stsrc-modal-overlay')
			? el.classList.contains('active')
			: !el.classList.contains('stsrc-hidden');
	}

	function focusableIn(el) {
		return Array.prototype.filter.call(el.querySelectorAll(FOCUSABLE), function(item) {
			return item.getClientRects().length > 0;
		});
	}

	function onOpen(el) {
		el.stsrcOpener = lastTrigger;
		openDialog = el;

		if (!el.contains(document.activeElement)) {
			var items = focusableIn(el);
			var field = items.filter(function(item) {
				return /^(INPUT|SELECT|TEXTAREA)$/.test(item.tagName);
			})[0];
			(field || items[0] || el).focus();
		}
	}

	function onClose(el) {
		var messages = el.querySelector('.stsrc-modal-messages');
		if (messages) {
			messages.textContent = '';
		}

		if (openDialog === el) {
			openDialog = null;
		}
		if (!openDialog && el.stsrcOpener && document.contains(el.stsrcOpener)) {
			el.stsrcOpener.focus();
		}
		el.stsrcOpener = null;
	}

	function watchDialog(el) {
		var wasOpen = isOpen(el);
		new MutationObserver(function() {
			var nowOpen = isOpen(el);
			if (nowOpen === wasOpen) {
				return;
			}
			wasOpen = nowOpen;
			(nowOpen ? onOpen : onClose)(el);
		}).observe(el, { attributes: true, attributeFilter: ['class'] });
	}

	// Safari does not focus buttons on click, so remember what was activated.
	document.addEventListener('click', function(e) {
		lastTrigger = e.target.closest ? e.target.closest('button, a[href]') : null;
	}, true);

	document.addEventListener('keydown', function(e) {
		if (e.key !== 'Tab' || !openDialog) {
			return;
		}

		var items = focusableIn(openDialog);
		if (!items.length) {
			e.preventDefault();
			return;
		}

		var first = items[0];
		var last = items[items.length - 1];
		var active = document.activeElement;

		if (!openDialog.contains(active)) {
			e.preventDefault();
			first.focus();
		} else if (e.shiftKey && active === first) {
			e.preventDefault();
			last.focus();
		} else if (!e.shiftKey && active === last) {
			e.preventDefault();
			first.focus();
		}
	});

	/* ---------------------------------------------------------- Field errors */

	function isPlanSelect(field) {
		return field.id === 'membership_type_id';
	}

	function errorId(field) {
		return 'stsrc-error-' + ((field.form && field.form.id) || 'form') + '-' + (field.name || field.id).replace(/[^\w-]+/g, '-');
	}

	function labelText(field) {
		var label = field.labels && field.labels[0];
		return label ? label.textContent.replace(/\*/g, '').replace(/\(optional\)/i, '').trim() : '';
	}

	function errorMessage(field) {
		if (isPlanSelect(field)) {
			return 'Choose a membership type.';
		}
		if (field.validity.valueMissing) {
			if (field.type === 'radio') {
				return 'Choose one of these options.';
			}
			if (field.type === 'checkbox') {
				return 'Check this box to continue.';
			}
			return (labelText(field) || 'This field') + ' is required.';
		}
		if (field.type === 'tel' && field.validity.patternMismatch) {
			return 'Enter a phone number with area code, such as (555) 555-1234.';
		}
		return field.validationMessage;
	}

	// The element the error text goes after.
	function errorAnchor(field) {
		if (isPlanSelect(field)) {
			return document.querySelector('.stsrc-membership-cards') || field;
		}
		return field.closest('[role="radiogroup"], .stsrc-password-wrapper, .stsrc-pay-balance-input-wrap, .stsrc-checkbox-label') || field;
	}

	function setDescribedBy(field, id, add) {
		var ids = (field.getAttribute('aria-describedby') || '').split(/\s+/).filter(function(item) {
			return item && item !== id;
		});
		if (add) {
			ids.push(id);
		}
		if (ids.length) {
			field.setAttribute('aria-describedby', ids.join(' '));
		} else {
			field.removeAttribute('aria-describedby');
		}
	}

	function showError(field) {
		var id = errorId(field);
		var error = document.getElementById(id);
		if (!error) {
			error = document.createElement('p');
			error.id = id;
			error.className = 'stsrc-inline-error';
			errorAnchor(field).insertAdjacentElement('afterend', error);
		}
		error.textContent = errorMessage(field);
		field.setAttribute('aria-invalid', 'true');
		setDescribedBy(field, id, true);

		if (isPlanSelect(field)) {
			document.querySelectorAll('.stsrc-membership-card__radio').forEach(function(radio) {
				setDescribedBy(radio, id, true);
			});
		}
	}

	function clearError(field) {
		var id = errorId(field);
		var error = document.getElementById(id);
		if (error) {
			error.remove();
		}
		field.removeAttribute('aria-invalid');
		setDescribedBy(field, id, false);

		if (isPlanSelect(field)) {
			document.querySelectorAll('.stsrc-membership-card__radio').forEach(function(radio) {
				setDescribedBy(radio, id, false);
			});
		}
	}

	document.addEventListener('invalid', function(e) {
		var field = e.target;
		if (!field.form || field.form.id.indexOf('stsrc-') !== 0) {
			return;
		}

		showError(field);

		// The plan <select> is visually replaced by cards. Browsers cannot focus
		// it and would silently refuse to submit, so send focus to the cards.
		if (isPlanSelect(field)) {
			e.preventDefault();
			var firstInvalid = Array.prototype.filter.call(field.form.elements, function(item) {
				return item.willValidate && !item.validity.valid;
			})[0];
			var radio = document.querySelector('.stsrc-membership-card__radio');
			if (firstInvalid === field && radio) {
				setTimeout(function() { radio.focus(); }, 0);
			}
		}
	}, true);

	function recheck(e) {
		var form = e.target.form;
		if (!form) {
			return;
		}
		// Wait for other handlers (e.g. password match) to update validity.
		setTimeout(function() {
			form.querySelectorAll('[aria-invalid="true"]').forEach(function(field) {
				if (field.validity && field.validity.valid && document.getElementById(errorId(field))) {
					clearError(field);
				}
			});
		}, 0);
	}

	document.addEventListener('input', recheck);
	document.addEventListener('change', recheck);

	/* ------------------------------------------------------------------ Init */

	function init() {
		document.querySelectorAll('.stsrc-modal-overlay, .stsrc-portal-modal').forEach(watchDialog);
	}

	if (document.readyState === 'loading') {
		document.addEventListener('DOMContentLoaded', init);
	} else {
		init();
	}
})();
