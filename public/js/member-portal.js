/**
 * Member portal specific interactions.
 *
 * Handles transaction history collapse/expand behavior.
 *
 * @package    Smoketree_Plugin
 * @subpackage Smoketree_Plugin/public/js
 */

(function($) {
	'use strict';

	$(document).ready(function() {
		initTransactionToggle();
		initTransactionYearSelector();
		initRenewalCancelButton();
		initRenewalSection();
		initReferralCopyButton();
	});

	function initTransactionToggle() {
		var $container = $('#stsrc-transaction-list-container');
		var $toggle = $container.find('.stsrc-transaction-toggle');
		if ($toggle.length === 0) {
			return;
		}

		$toggle.on('click', function() {
			var $button = $(this);
			var isOpen = $button.attr('data-open') === '1';
			var $hiddenItems = $container.find('.stsrc-transaction-item--hidden');

			if (isOpen) {
				$hiddenItems.attr('aria-hidden', 'true').slideUp(180);
				$button.attr({ 'data-open': '0', 'aria-expanded': 'false' }).text('Show More');
			} else {
				$hiddenItems.attr('aria-hidden', 'false').slideDown(180);
				$button.attr({ 'data-open': '1', 'aria-expanded': 'true' }).text('Show Less');
			}
		});
	}

	function initTransactionYearSelector() {
		var $select = $('#stsrc-transaction-year-select');
		if ($select.length === 0) {
			return;
		}

		$select.on('change', function() {
			var year = $(this).val();
			var $container = $('#stsrc-transaction-list-container');
			var ajaxUrl = (window.stsrcPublic && window.stsrcPublic.ajaxUrl) ? window.stsrcPublic.ajaxUrl : '';
			var nonce   = (window.stsrcPublic && window.stsrcPublic.portalNonce) ? window.stsrcPublic.portalNonce : '';

			$container.css('opacity', '0.5');

			$.post(ajaxUrl, {
				action: 'stsrc_get_member_transactions',
				nonce:  nonce,
				year:   year
			}, function(response) {
				if (response && response.success && response.data && response.data.html) {
					$container.html(response.data.html).css('opacity', '1');
					initTransactionToggle();
				} else {
					$container.css('opacity', '1');
				}
			}).fail(function() {
				$container.css('opacity', '1');
			});
		});
	}

	function initRenewalSection() {
		var $form = $('#stsrc-renewal-form');
		var $wizard = $('#stsrc-renewal-wizard');
		if ($form.length === 0 || $wizard.length === 0) {
			return;
		}

		var STEP_PLAN = 0;
		var STEP_MEMBERS = 1;
		var STEP_PAYMENT = 2;
		var STEP_REVIEW = 3;

		var renewalConfig = (window.stsrcPublic && window.stsrcPublic.renewal) ? window.stsrcPublic.renewal : null;
		var ajaxUrl = (window.stsrcPublic && window.stsrcPublic.ajaxUrl) ? window.stsrcPublic.ajaxUrl : '';
		var quoteAction = renewalConfig && renewalConfig.actions ? renewalConfig.actions.quote : 'stsrc_renewal_quote';

		var $membershipRows = $('.stsrc-renewal-card');
		var $continueBtn = $('#stsrc-renewal-continue-btn');
		var $membershipAmount = $('#stsrc-renewal-membership-amount');
		var $extrasAmount = $('#stsrc-renewal-extras-amount');
		var $extrasRow = $('#stsrc-renewal-extras-row');
		var $feeAmount = $('#stsrc-renewal-fee-amount');
		var $totalAmount = $('#stsrc-renewal-total-amount');
		var $balanceAmount = $('#stsrc-renewal-balance-amount');

		var $familyGroup = $('#stsrc-renewal-family-group');
		var $extrasGroup = $('#stsrc-renewal-extras-group');
		var $familyHint = $('#stsrc-family-hint');
		var $newFamilyContainer = $('#stsrc-new-family-members');
		var $newExtrasContainer = $('#stsrc-new-extra-members');
		var $addFamilyBtn = $('#stsrc-add-family-btn');
		var $addExtraBtn = $('#stsrc-add-extra-btn');
		var extraPrice = parseFloat($wizard.data('extra-price') || 50);
		var maxExtras = parseInt($wizard.data('max-extras') || 3, 10);
		var maxFamily = parseInt($wizard.data('max-family') || 4, 10);
		var balanceOwed = parseFloat($wizard.data('balance') || 0);
		var familyRowIndex = 0;
		var extraRowIndex = 0;

		var skipMembersStep = false;
		var hasNavigated = false;

		// --- SmartWizard initialization ---
		$wizard.smartWizard({
			selected: STEP_PLAN,
			theme: 'arrows',
			autoAdjustHeight: true,
			transition: {
				animation: 'slideHorizontal',
				speed: '400',
				easing: ''
			},
			toolbar: {
				position: 'bottom',
				showNextButton: true,
				showPreviousButton: true
			},
			anchor: {
				enableNavigation: true,
				enableNavigationAlways: false,
				enableDoneStep: true,
				markPreviousStepsAsDone: true,
				removeDoneStepOnNavigateBack: true,
				enableDoneStepNavigation: true
			},
			keyboard: {
				keyNavigation: false
			},
			lang: {
				next: 'Next Step',
				previous: 'Back'
			}
		});

		// --- Step skip logic ---
		function needsMembersStep() {
			var typeName = getSelectedTypeName();
			return typeName === 'household' || typeName === 'duo';
		}

		$wizard.on('leaveStep', function(e, anchorObject, currentStepIdx, nextStepIdx, stepDirection) {
			if (stepDirection === 'forward' && !validateStep(currentStepIdx)) {
				return false;
			}

			if (nextStepIdx === STEP_MEMBERS && !needsMembersStep()) {
				var skipTo = (stepDirection === 'forward') ? STEP_PAYMENT : STEP_PLAN;
				setTimeout(function() { $wizard.smartWizard('goToStep', skipTo); }, 10);
				return false;
			}

			hasNavigated = true;
			return true;
		});

		$wizard.on('showStep', function(e, anchorObject, stepIdx, stepDirection) {
			if (stepIdx === STEP_MEMBERS) {
				updateMemberSections();
			}

			if (stepIdx === STEP_PAYMENT) {
				updatePaymentInstructions();
				updateAutoRenewalVisibility();
			}

			if (stepIdx === STEP_REVIEW) {
				populateReviewStep();
				requestQuote();
			}

			markCurrentStep(stepIdx);
			if (hasNavigated) {
				// Announce the new step (showStep fires after the slide animation).
				$wizard.find('.tab-pane').eq(stepIdx).children('h3').trigger('focus');
			}

			updateToolbarVisibility(stepIdx);
			stripDoneFromFutureSteps(stepIdx);
			setTimeout(function() { $wizard.smartWizard('fixHeight'); }, 300);
		});

		function markCurrentStep(currentIdx) {
			$wizard.find('.nav .nav-link').removeAttr('aria-current').eq(currentIdx).attr('aria-current', 'step');
		}
		markCurrentStep(STEP_PLAN);

		function stripDoneFromFutureSteps(currentIdx) {
			$wizard.find('.nav .nav-link').each(function(i) {
				if (i > currentIdx) {
					$(this).removeClass('done');
				}
			});
		}

		function updateToolbarVisibility(stepIdx) {
			var $toolbar = $wizard.find('.toolbar-bottom');
			if (stepIdx === STEP_REVIEW) {
				$toolbar.find('.sw-btn-next').hide();
			} else {
				$toolbar.find('.sw-btn-next').show();
			}
		}

		// --- Step validation ---
		function validateStep(stepIdx) {
			if (stepIdx === STEP_PLAN) {
				return !!$form.find('input[name="target_membership_type_id"]:checked').val();
			}
			if (stepIdx === STEP_MEMBERS) {
				return validateMembersStep();
			}
			if (stepIdx === STEP_PAYMENT) {
				return !!$form.find('input[name="payment_method"]:checked').val();
			}
			return true;
		}

		function validateMembersStep() {
			var typeName = getSelectedTypeName();
			if (typeName !== 'household' && typeName !== 'duo') {
				return true;
			}
			var totalFamily = getRetainedFamilyIds().length + getNewFamilyMembers().length;
			if (typeName === 'duo' && totalFamily !== 1) {
				updateFamilyHint();
				return false;
			}
			if (typeName === 'household' && (totalFamily < 2 || totalFamily > maxFamily)) {
				updateFamilyHint();
				return false;
			}
			if (!validateNewMemberFields($newFamilyContainer)) {
				return false;
			}
			if (typeName === 'household' && !validateNewMemberFields($newExtrasContainer)) {
				return false;
			}
			return true;
		}

		function validateNewMemberFields($container) {
			var valid = true;
			$container.find('.stsrc-new-member-row').each(function() {
				var $row = $(this);
				var first = $.trim($row.find('.stsrc-new-member-first').val());
				var last = $.trim($row.find('.stsrc-new-member-last').val());
				setNameError($row.find('.stsrc-new-member-first'), !first);
				setNameError($row.find('.stsrc-new-member-last'), !last);
				if (!first || !last) {
					valid = false;
				}
			});
			$container.find('.stsrc-field-error').first().trigger('focus');
			return valid;
		}

		function setNameError($input, hasError) {
			$input.toggleClass('stsrc-field-error', hasError).attr('aria-invalid', hasError ? 'true' : 'false');
			$input.siblings('.stsrc-inline-error').prop('hidden', !hasError);
			$wizard.smartWizard('fixHeight');
		}

		// --- Helpers ---
		function getSelectedTypeName() {
			return ($form.find('input[name="target_membership_type_id"]:checked').data('type-name') || '').toLowerCase();
		}

		function getSelectedTypeLabel() {
			return $form.find('input[name="target_membership_type_id"]:checked').data('type-label') || '';
		}

		function getSelectedTypePrice() {
			return parseFloat($form.find('input[name="target_membership_type_id"]:checked').data('type-price') || 0);
		}

		function getRetainedFamilyIds() {
			var ids = [];
			$form.find('input[name="retain_family_member_ids[]"]:checked').each(function() {
				ids.push(parseInt($(this).val(), 10));
			});
			return ids;
		}

		function getRetainedExtraIds() {
			var ids = [];
			$form.find('input[name="retain_extra_member_ids[]"]:checked').each(function() {
				ids.push(parseInt($(this).val(), 10));
			});
			return ids;
		}

		function getMemberPayload() {
			var typeName = getSelectedTypeName();
			var payload = {};

			if (typeName === 'household' || typeName === 'duo') {
				payload.retain_family_member_ids = getRetainedFamilyIds();
				var newFamily = getNewFamilyMembers();
				payload.new_family_member_count = newFamily.length;
				payload.new_family_members = newFamily;
			}

			if (typeName === 'household') {
				payload.retain_extra_member_ids = getRetainedExtraIds();
				var newExtras = getNewExtraMembers();
				payload.new_extra_member_count = newExtras.length;
				payload.new_extra_members = newExtras;
			}

			return payload;
		}

		function getNewFamilyMembers() {
			var members = [];
			$newFamilyContainer.find('.stsrc-new-member-row').each(function() {
				var $row = $(this);
				var first = $.trim($row.find('.stsrc-new-member-first').val());
				var last = $.trim($row.find('.stsrc-new-member-last').val());
				if (first && last) {
					members.push({
						first_name: first,
						last_name: last,
						email: $.trim($row.find('.stsrc-new-member-email').val())
					});
				}
			});
			return members;
		}

		function getNewExtraMembers() {
			var members = [];
			$newExtrasContainer.find('.stsrc-new-member-row').each(function() {
				var $row = $(this);
				var first = $.trim($row.find('.stsrc-new-member-first').val());
				var last = $.trim($row.find('.stsrc-new-member-last').val());
				if (first && last) {
					members.push({
						first_name: first,
						last_name: last,
						email: $.trim($row.find('.stsrc-new-member-email').val())
					});
				}
			});
			return members;
		}

		function getExtrasMemberAmount() {
			var typeName = getSelectedTypeName();
			if (typeName !== 'household') {
				return 0;
			}
			var retainedCount = getRetainedExtraIds().length;
			var newCount = getNewExtraMembers().length;
			return (retainedCount + newCount) * extraPrice;
		}

		function updateMemberSections() {
			var typeName = getSelectedTypeName();
			var showFamily = typeName === 'household' || typeName === 'duo';
			var showExtras = typeName === 'household';

			if (showFamily) {
				$familyGroup.show();
			} else {
				$familyGroup.hide();
			}

			if (showExtras) {
				$extrasGroup.show();
			} else {
				$extrasGroup.hide();
				$newExtrasContainer.empty();
			}

			updateFamilyHint();
			updateAddButtons();
		}

		function updateFamilyHint() {
			var typeName = getSelectedTypeName();
			if (!$familyHint.length) {
				return;
			}
			var totalFamily = getRetainedFamilyIds().length + countNewFamilyRows();
			if (typeName === 'duo') {
				if (totalFamily < 1) {
					$familyHint.text('Exactly 1 family member is required for the Duo plan.').show();
				} else if (totalFamily > 1) {
					$familyHint.text('Only 1 family member is allowed for the Duo plan. Please remove extras.').show();
				} else {
					$familyHint.hide();
				}
			} else if (typeName === 'household') {
				if (totalFamily < 2) {
					$familyHint.text('At least 2 family members required for the Household plan.').show();
				} else if (totalFamily > maxFamily) {
					$familyHint.text('Maximum of ' + maxFamily + ' family members allowed for the Household plan.').show();
				} else {
					$familyHint.hide();
				}
			} else {
				$familyHint.hide();
			}
		}

		function countNewFamilyRows() {
			return $newFamilyContainer.find('.stsrc-new-member-row').length;
		}

		function countNewExtraRows() {
			return $newExtrasContainer.find('.stsrc-new-member-row').length;
		}

		function updateAddButtons() {
			var typeName = getSelectedTypeName();
			var totalFamily = getRetainedFamilyIds().length + countNewFamilyRows();
			if (typeName === 'duo') {
				$addFamilyBtn.prop('disabled', totalFamily >= 1);
			} else if (typeName === 'household') {
				$addFamilyBtn.prop('disabled', totalFamily >= maxFamily);
			} else {
				$addFamilyBtn.prop('disabled', true);
			}

			var totalExtras = getRetainedExtraIds().length + countNewExtraRows();
			$addExtraBtn.prop('disabled', totalExtras >= maxExtras);
		}

		function formatCurrency(value) {
			var parsed = Number(value || 0);
			return '$' + parsed.toFixed(2);
		}

		function getPaymentMethod() {
			return $form.find('input[name="payment_method"]:checked').val() || 'card';
		}

		var paymentMethodLabels = {
			card: 'Credit/Debit Card',
			ach: 'Bank Account (ACH)',
			zelle: 'Zelle',
			check: 'Check',
			cash: 'Cash',
			payment_plan: 'Payment Plan'
		};

		function getPaymentMethodLabel() {
			return paymentMethodLabels[getPaymentMethod()] || getPaymentMethod();
		}

		// --- Quote calculation ---
		function calcFallbackQuote() {
			var membership = getSelectedTypePrice();
			var extras = getExtrasMemberAmount();
			var subtotal = Math.max(0, membership + extras + balanceOwed);
			var paymentMethod = getPaymentMethod();
			var fee = 0;

			if (paymentMethod === 'card') {
				fee = (subtotal * 0.029) + 0.30;
			} else if (paymentMethod === 'ach' || paymentMethod === 'bank_account' || paymentMethod === 'us_bank_account') {
				fee = Math.min(subtotal * 0.008, 5.0);
			}

			fee = Number(fee.toFixed(2));
			return {
				membership_base: membership,
				extra_members_amount: extras,
				processing_fee: fee,
				total: Number((subtotal + fee).toFixed(2))
			};
		}

		function renderQuote(quote) {
			if (!quote) {
				return;
			}

			$membershipAmount.text(formatCurrency(quote.membership_base || 0));

			var extrasAmt = quote.extra_members_amount || 0;
			$extrasAmount.text(formatCurrency(extrasAmt));
			if (extrasAmt > 0) {
				$extrasRow.show();
			} else {
				$extrasRow.hide();
			}

			$feeAmount.text(formatCurrency(quote.processing_fee || 0));
			$totalAmount.text(formatCurrency(quote.total || 0));
		}

		function requestQuote() {
			var membershipTypeId = $form.find('input[name="target_membership_type_id"]:checked').val();
			var paymentMethod = getPaymentMethod();
			if (!membershipTypeId) {
				return;
			}

			var fallbackQuote = calcFallbackQuote();
			if (!ajaxUrl || !renewalConfig || !renewalConfig.nonce) {
				renderQuote(fallbackQuote);
				return;
			}

			$.ajax({
				url: ajaxUrl,
				type: 'POST',
				data: $.extend({
					action: quoteAction,
					nonce: renewalConfig.nonce,
					target_membership_type_id: membershipTypeId,
					payment_method: paymentMethod,
					season_key: renewalConfig.seasonKey || '',
					member_id: renewalConfig.member ? renewalConfig.member.member_id : 0
				}, getMemberPayload())
			}).done(function(response) {
				var serverQuote = response && response.success && response.data ? response.data.quote : null;
				renderQuote(serverQuote || fallbackQuote);
			}).fail(function() {
				renderQuote(fallbackQuote);
			});
		}

		// --- Review step population ---
		function populateReviewStep() {
			var typeName = getSelectedTypeName();
			$('#stsrc-review-plan').text(getSelectedTypeLabel() + ' — ' + formatCurrency(getSelectedTypePrice()));

			$('#stsrc-review-payment').text(getPaymentMethodLabel());

			var $membersRow = $('#stsrc-review-members-row');
			if (typeName === 'household' || typeName === 'duo') {
				var parts = [];
				var familyCount = getRetainedFamilyIds().length + getNewFamilyMembers().length;
				if (familyCount > 0) {
					parts.push(familyCount + ' family member' + (familyCount !== 1 ? 's' : ''));
				}
				if (typeName === 'household') {
					var extraCount = getRetainedExtraIds().length + getNewExtraMembers().length;
					if (extraCount > 0) {
						parts.push(extraCount + ' extra member' + (extraCount !== 1 ? 's' : '') + ' (+' + formatCurrency(extraCount * extraPrice) + ')');
					}
				}
				$('#stsrc-review-members').text(parts.length ? parts.join(', ') : 'None');
				$membersRow.show();
			} else {
				$membersRow.hide();
			}

			var stripePaymentMethods = ['card', 'ach'];
			var $autoRenewalRow = $('#stsrc-review-auto-renewal-row');
			var method = getPaymentMethod();
			if (stripePaymentMethods.indexOf(method) !== -1) {
				var isOptedIn = $('#stsrc-renewal-auto-renewal-optin').is(':checked');
				$('#stsrc-review-auto-renewal').text(isOptedIn ? 'Yes' : 'No');
				$autoRenewalRow.show();
			} else {
				$autoRenewalRow.hide();
			}
		}

		// --- Payment step interactions ---
		$membershipRows.on('click', function() {
			$membershipRows.removeClass('is-current');
			$(this).addClass('is-current');
		});

		var $instructionsWrap = $('#stsrc-renewal-payment-instructions');
		function updatePaymentInstructions() {
			var method = getPaymentMethod();
			$instructionsWrap.find('.stsrc-renewal-instruction').hide();
			var $match = $instructionsWrap.find('[data-method="' + method + '"]');
			if ($match.length) {
				$match.show();
				$instructionsWrap.show();
			} else {
				$instructionsWrap.hide();
			}
		}
		$form.on('change', 'input[name="payment_method"]', updatePaymentInstructions);

		var $autoRenewalSection = $('#stsrc-renewal-auto-renewal');
		var $autoRenewalCheckbox = $('#stsrc-renewal-auto-renewal-optin');
		var stripePaymentMethods = ['card', 'ach'];
		function updateAutoRenewalVisibility() {
			var method = getPaymentMethod();
			if (stripePaymentMethods.indexOf(method) !== -1) {
				$autoRenewalSection.slideDown(200);
			} else {
				$autoRenewalSection.slideUp(200);
				$autoRenewalCheckbox.prop('checked', false);
			}
		}
		$form.on('change', 'input[name="payment_method"]', updateAutoRenewalVisibility);

		// --- Add / remove member rows ---
		function buildNewMemberRow(index, prefix) {
			var id = 'stsrc-' + prefix + '-' + index;
			return '<div class="stsrc-new-member-row" data-index="' + index + '">' +
				'<div class="stsrc-new-member-row__field">' +
					'<label for="' + id + '-first">First Name *</label>' +
					'<input type="text" id="' + id + '-first" aria-describedby="' + id + '-first-error" class="stsrc-new-member-first" name="' + prefix + '[' + index + '][first_name]" required>' +
					'<span class="stsrc-inline-error" id="' + id + '-first-error" hidden>Enter a first name.</span>' +
				'</div>' +
				'<div class="stsrc-new-member-row__field">' +
					'<label for="' + id + '-last">Last Name *</label>' +
					'<input type="text" id="' + id + '-last" aria-describedby="' + id + '-last-error" class="stsrc-new-member-last" name="' + prefix + '[' + index + '][last_name]" required>' +
					'<span class="stsrc-inline-error" id="' + id + '-last-error" hidden>Enter a last name.</span>' +
				'</div>' +
				'<div class="stsrc-new-member-row__field">' +
					'<label for="' + id + '-email">Email</label>' +
					'<input type="email" id="' + id + '-email" class="stsrc-new-member-email" name="' + prefix + '[' + index + '][email]">' +
				'</div>' +
				'<button type="button" class="stsrc-new-member-row__remove" aria-label="Remove this ' + (prefix === 'new_family_members' ? 'family' : 'extra') + ' member"><span aria-hidden="true">&times;</span></button>' +
			'</div>';
		}

		$addFamilyBtn.on('click', function() {
			var typeName = getSelectedTypeName();
			var totalFamily = getRetainedFamilyIds().length + countNewFamilyRows();
			var limit = typeName === 'duo' ? 1 : maxFamily;
			if (totalFamily >= limit) {
				return;
			}
			$newFamilyContainer.append(buildNewMemberRow(familyRowIndex++, 'new_family_members'));
			$newFamilyContainer.find('.stsrc-new-member-first').last().trigger('focus');
			updateAddButtons();
			updateFamilyHint();
			$wizard.smartWizard('fixHeight');
		});

		$addExtraBtn.on('click', function() {
			var totalExtras = getRetainedExtraIds().length + countNewExtraRows();
			if (totalExtras >= maxExtras) {
				return;
			}
			$newExtrasContainer.append(buildNewMemberRow(extraRowIndex++, 'new_extra_members'));
			$newExtrasContainer.find('.stsrc-new-member-first').last().trigger('focus');
			updateAddButtons();
			$wizard.smartWizard('fixHeight');
		});

		$form.on('click', '.stsrc-new-member-row__remove', function() {
			var $addBtn = $(this).closest('.stsrc-renewal-members__group').find('.stsrc-add-member-btn');
			$(this).closest('.stsrc-new-member-row').remove();
			updateAddButtons();
			$addBtn.trigger('focus');
			updateFamilyHint();
			$wizard.smartWizard('fixHeight');
		});

		$form.on('change', 'input[name="retain_family_member_ids[]"]', function() {
			updateFamilyHint();
			updateAddButtons();
		});
		$form.on('change', 'input[name="retain_extra_member_ids[]"]', updateAddButtons);

		// --- Error handling ---
		var $errorBanner = $('<div class="stsrc-renewal-notice stsrc-renewal-notice--error" role="alert" style="display:none;"></div>');
		$form.closest('.stsrc-renewal-section').prepend($errorBanner);

		function showRenewalError(message) {
			$errorBanner
				.html('<p>' + $('<span/>').text(message).html() + '</p><button type="button" class="stsrc-renewal-notice__dismiss" aria-label="Dismiss">&times;</button>')
				.slideDown(200);
			$errorBanner.find('.stsrc-renewal-notice__dismiss').on('click', function() {
				$errorBanner.slideUp(200);
			});
		}

		function clearRenewalError() {
			$errorBanner.slideUp(150);
		}

		// --- Submit ---
		$continueBtn.on('click', function() {
			clearRenewalError();

			var membershipTypeId = $form.find('input[name="target_membership_type_id"]:checked').val();
			var paymentMethod = getPaymentMethod();
			var memberId = $form.find('input[name="member_id"]').val();
			var seasonKey = $form.find('input[name="season_key"]').val();
			var nonce = $form.find('input[name="nonce"]').val();
			var submitAction = renewalConfig && renewalConfig.actions ? renewalConfig.actions.submit : 'stsrc_renewal_submit';

			if (!membershipTypeId) {
				return;
			}

			$continueBtn.prop('disabled', true).text('Processing…');

			$.ajax({
				url: ajaxUrl,
				type: 'POST',
				data: $.extend({
					action: submitAction,
					nonce: nonce,
					target_membership_type_id: membershipTypeId,
					payment_method: paymentMethod,
					season_key: seasonKey,
					member_id: memberId,
					auto_renewal_optin: $autoRenewalCheckbox.is(':checked') ? '1' : '0'
				}, getMemberPayload())
			}).done(function(response) {
				if (response && response.success && response.data) {
					if (response.data.redirect_url) {
						window.location.href = response.data.redirect_url;
						return;
					}
					var portalUrl = window.location.pathname + '?renewal=pending&payment_method=' + encodeURIComponent(paymentMethod);
					window.location.href = portalUrl;
					return;
				}
				$continueBtn.prop('disabled', false).text('Continue to Renewal Payment');
			}).fail(function(xhr) {
				var msg = 'Something went wrong. Please try again.';
				if (xhr.responseJSON && xhr.responseJSON.data && xhr.responseJSON.data.message) {
					msg = xhr.responseJSON.data.message;
				}
				showRenewalError(msg);
				$continueBtn.prop('disabled', false).text('Continue to Renewal Payment');
			});
		});

		$form.on('change', 'input[name="target_membership_type_id"]', function() {
			$membershipRows.removeClass('is-current');
			$(this).closest('.stsrc-renewal-card').addClass('is-current');
			updateAddButtons();
			updateFamilyHint();
		});
	}

	function initRenewalCancelButton() {
		var $notice = $('#stsrc-renewal-cancel-notice');
		if ($notice.length === 0) {
			return;
		}

		var $btn     = $('#stsrc-renewal-cancel-btn');
		var $spinner = $notice.find('.stsrc-renewal-cancel-spinner');
		var $wrap    = $('#stsrc-renewal-form-wrap');
		var ajaxUrl  = (window.stsrcPublic && window.stsrcPublic.ajaxUrl) ? window.stsrcPublic.ajaxUrl : '';
		var renewalId = parseInt($notice.data('renewal-id'), 10);
		var nonce     = $('#stsrc-renewal-form input[name="nonce"]').val();

		$btn.on('click', function() {
			$btn.prop('disabled', true);
			$spinner.show();

			$.ajax({
				url: ajaxUrl,
				type: 'POST',
				data: {
					action: 'stsrc_renewal_member_cancel',
					nonce: nonce,
					renewal_id: renewalId
				}
			}).done(function(response) {
				if (response && response.success) {
					$notice.slideUp(200, function() {
						$notice.remove();
						$wrap.slideDown(200);
					});
				} else {
					var msg = (response && response.data && response.data.message)
						? response.data.message
						: 'Unable to cancel. Please try again or contact the club.';
					$notice.find('p').text(msg);
					$btn.prop('disabled', false);
					$spinner.hide();
				}
			}).fail(function() {
				$notice.find('p').text('Something went wrong. Please try again or contact the club.');
				$btn.prop('disabled', false);
				$spinner.hide();
			});
		});
	}

	function initReferralCopyButton() {
		const $button = $('#copy-referral-btn');
		if ($button.length === 0) {
			return;
		}

		$button.on('click', function() {
			const $btn = $(this);
			const referralUrl = String($btn.data('url') || '');
			const defaultText = String($btn.data('default-text') || 'Copy Referral Link');
			if (!referralUrl) {
				return;
			}

			const setCopiedState = function() {
				$btn.text('Copied!').addClass('is-copied');
				window.setTimeout(function() {
					$btn.text(defaultText).removeClass('is-copied');
				}, 2000);
			};

			if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
				navigator.clipboard.writeText(referralUrl).then(setCopiedState).catch(function() {
					copyWithFallback(referralUrl, setCopiedState);
				});
				return;
			}

			copyWithFallback(referralUrl, setCopiedState);
		});
	}

	function copyWithFallback(text, onSuccess) {
		const input = document.createElement('input');
		input.value = text;
		input.setAttribute('readonly', 'readonly');
		input.style.position = 'absolute';
		input.style.left = '-9999px';
		document.body.appendChild(input);
		input.select();
		input.setSelectionRange(0, input.value.length);

		const successful = document.execCommand('copy');
		document.body.removeChild(input);
		if (successful && typeof onSuccess === 'function') {
			onSuccess();
		}
	}
})(jQuery);
