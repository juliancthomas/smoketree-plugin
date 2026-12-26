<?php
/**
 * Member profile display partial
 *
 * @package    Smoketree_Plugin
 * @subpackage Smoketree_Plugin/public/partials
 */

// Prevent direct access
if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

$member = $data['member'] ?? array();
$membership_type = $data['membership_type'] ?? null;
$is_active_member = 'active' === ( $member['status'] ?? '' );
$affiliate_code   = sanitize_text_field( (string) ( $member['affiliate_code'] ?? '' ) );

if ( $is_active_member && '' === $affiliate_code && ! empty( $member['member_id'] ) ) {
	require_once plugin_dir_path( dirname( dirname( __FILE__ ) ) ) . 'includes/services/class-stsrc-discount-service.php';
	require_once plugin_dir_path( dirname( dirname( __FILE__ ) ) ) . 'includes/database/class-stsrc-member-db.php';

	$generated_code = STSRC_Discount_Service::generate_affiliate_code( (string) ( $member['last_name'] ?? '' ) );
	if ( '' !== $generated_code ) {
		$updated = STSRC_Member_DB::update_member(
			(int) $member['member_id'],
			array( 'affiliate_code' => $generated_code )
		);

		if ( $updated ) {
			$affiliate_code = $generated_code;
		}
	}
}

$referral_link = '';
if ( $is_active_member && '' !== $affiliate_code ) {
	$referral_link = add_query_arg( 'ref', $affiliate_code, home_url( '/register/' ) );
}
?>

<div class="stsrc-portal-section">
	<h2><?php echo esc_html__( 'Membership Information', 'smoketree-plugin' ); ?></h2>
	
	<div class="stsrc-member-info">
		<div class="stsrc-info-row">
			<strong><?php echo esc_html__( 'Name:', 'smoketree-plugin' ); ?></strong>
			<span><?php echo esc_html( $member['first_name'] . ' ' . $member['last_name'] ); ?></span>
		</div>
		
		<div class="stsrc-info-row">
			<strong><?php echo esc_html__( 'Email:', 'smoketree-plugin' ); ?></strong>
			<span><?php echo esc_html( $member['email'] ); ?></span>
		</div>
		
		<div class="stsrc-info-row">
			<strong><?php echo esc_html__( 'Phone:', 'smoketree-plugin' ); ?></strong>
			<span><?php echo esc_html( $member['phone'] ?? '' ); ?></span>
		</div>

		<?php
		$addr_line1 = trim( $member['street_1'] ?? '' );
		$addr_line2 = trim( $member['street_2'] ?? '' );
		$addr_city  = trim( $member['city'] ?? '' );
		$addr_state = trim( $member['state'] ?? '' );
		$addr_zip   = trim( $member['zip'] ?? '' );
		if ( $addr_line1 || $addr_line2 || $addr_city || $addr_state || $addr_zip ) :
			$addr_parts = array_filter( array( $addr_line1, $addr_line2 ) );
			$city_state_zip = trim( $addr_city . ( $addr_state ? ', ' . $addr_state : '' ) . ( $addr_zip ? ' ' . $addr_zip : '' ) );
			if ( $city_state_zip ) {
				$addr_parts[] = $city_state_zip;
			}
		?>
			<div class="stsrc-info-row">
				<strong><?php echo esc_html__( 'Address:', 'smoketree-plugin' ); ?></strong>
				<span><?php echo esc_html( implode( ', ', $addr_parts ) ); ?></span>
			</div>
		<?php endif; ?>

		<?php if ( ! empty( $membership_type ) ) : ?>
			<div class="stsrc-info-row">
				<strong><?php echo esc_html__( 'Membership Type:', 'smoketree-plugin' ); ?></strong>
				<span><?php echo esc_html( $membership_type['name'] ); ?></span>
			</div>
		<?php endif; ?>
		
		<div class="stsrc-info-row">
			<strong><?php echo esc_html__( 'Status:', 'smoketree-plugin' ); ?></strong>
			<span class="stsrc-status-badge <?php echo esc_attr( $member['status'] ); ?>">
				<?php echo esc_html( ucfirst( $member['status'] ) ); ?>
			</span>
		</div>

		
		<?php if ( ! empty( $member['expires_at'] ) ) : ?>
			<div class="stsrc-info-row">
				<strong><?php echo esc_html__( 'Expires:', 'smoketree-plugin' ); ?></strong>
				<span><?php echo esc_html( date_i18n( get_option( 'date_format' ), strtotime( $member['expires_at'] ) ) ); ?></span>
			</div>
		<?php endif; ?>
	</div>

	<?php if ( $is_active_member && '' !== $affiliate_code && '' !== $referral_link ) : ?>
		<div class="stsrc-affiliate-referral-block">
			<h3><?php echo esc_html__( 'Share & Save', 'smoketree-plugin' ); ?></h3>
			<p class="stsrc-affiliate-referral-line">
				<strong><?php echo esc_html__( 'Your Referral Code:', 'smoketree-plugin' ); ?></strong>
				<code><?php echo esc_html( $affiliate_code ); ?></code>
			</p>
			<p class="stsrc-affiliate-referral-line">
				<strong><?php echo esc_html__( 'Referral Link:', 'smoketree-plugin' ); ?></strong>
				<span class="stsrc-affiliate-referral-url"><?php echo esc_html( $referral_link ); ?></span>
			</p>
			<button
				type="button"
				class="stsrc-button stsrc-button-secondary stsrc-referral-copy-btn"
				id="copy-referral-btn"
				data-url="<?php echo esc_attr( $referral_link ); ?>"
				data-default-text="<?php echo esc_attr__( 'Copy Referral Link', 'smoketree-plugin' ); ?>"
			>
				<?php echo esc_html__( 'Copy Referral Link', 'smoketree-plugin' ); ?>
			</button>
		</div>
	<?php endif; ?>

	<div class="stsrc-portal-actions">
		<button type="button" class="stsrc-button stsrc-button-primary" id="stsrc-edit-profile-btn">
			<?php echo esc_html__( 'Edit Profile', 'smoketree-plugin' ); ?>
		</button>
		<button type="button" class="stsrc-button stsrc-button-secondary" id="stsrc-change-password-btn">
			<?php echo esc_html__( 'Change Password', 'smoketree-plugin' ); ?>
		</button>
	</div>
</div>

<!-- Edit Profile Modal -->
<div class="stsrc-modal-overlay" id="stsrc-edit-profile-modal">
	<div class="stsrc-modal" role="dialog" aria-modal="true" aria-labelledby="stsrc-edit-profile-modal-title">
		<div class="stsrc-modal-header">
			<h2 id="stsrc-edit-profile-modal-title"><?php echo esc_html__( 'Edit Profile', 'smoketree-plugin' ); ?></h2>
			<button type="button" class="stsrc-modal-close" aria-label="<?php echo esc_attr__( 'Close', 'smoketree-plugin' ); ?>"><span aria-hidden="true">&times;</span></button>
		</div>
		<div class="stsrc-modal-body">
			<div class="stsrc-modal-messages" role="alert"></div>
			<form id="stsrc-edit-profile-form">
				<input type="hidden" name="action" value="stsrc_update_profile">
				<input type="hidden" name="nonce" value="<?php echo esc_attr( wp_create_nonce( 'stsrc_profile_nonce' ) ); ?>">
				
				<div class="stsrc-form-group">
					<label for="edit_first_name"><?php echo esc_html__( 'First Name', 'smoketree-plugin' ); ?></label>
					<input type="text" name="first_name" id="edit_first_name" value="<?php echo esc_attr( $member['first_name'] ); ?>" required>
				</div>
				
				<div class="stsrc-form-group">
					<label for="edit_last_name"><?php echo esc_html__( 'Last Name', 'smoketree-plugin' ); ?></label>
					<input type="text" name="last_name" id="edit_last_name" value="<?php echo esc_attr( $member['last_name'] ); ?>" required>
				</div>
				
				<div class="stsrc-form-group">
					<label for="edit_email"><?php echo esc_html__( 'Email', 'smoketree-plugin' ); ?></label>
					<input type="email" name="email" id="edit_email" value="<?php echo esc_attr( $member['email'] ); ?>" required>
				</div>
				
				<div class="stsrc-form-group">
					<label for="edit_phone"><?php echo esc_html__( 'Phone', 'smoketree-plugin' ); ?></label>
					<input type="tel" name="phone" id="edit_phone" value="<?php echo esc_attr( $member['phone'] ?? '' ); ?>" required>
				</div>
				
				<div class="stsrc-form-group">
					<label for="edit_street_1"><?php echo esc_html__( 'Street Address', 'smoketree-plugin' ); ?></label>
					<input type="text" name="street_1" id="edit_street_1" value="<?php echo esc_attr( $member['street_1'] ?? '' ); ?>" required>
				</div>
				
				<div class="stsrc-form-group">
					<label for="edit_street_2"><?php echo esc_html__( 'Apartment, Suite, etc.', 'smoketree-plugin' ); ?></label>
					<input type="text" name="street_2" id="edit_street_2" value="<?php echo esc_attr( $member['street_2'] ?? '' ); ?>">
				</div>
				
				<div class="stsrc-form-row">
					<div class="stsrc-form-group">
						<label for="edit_city"><?php echo esc_html__( 'City', 'smoketree-plugin' ); ?></label>
						<input type="text" name="city" id="edit_city" value="<?php echo esc_attr( $member['city'] ?? '' ); ?>" required>
					</div>
					
					<div class="stsrc-form-group">
						<label for="edit_state"><?php echo esc_html__( 'State', 'smoketree-plugin' ); ?></label>
						<input type="text" name="state" id="edit_state" value="<?php echo esc_attr( $member['state'] ?? '' ); ?>" maxlength="2" required>
					</div>
					
					<div class="stsrc-form-group">
						<label for="edit_zip"><?php echo esc_html__( 'ZIP Code', 'smoketree-plugin' ); ?></label>
						<input type="text" name="zip" id="edit_zip" value="<?php echo esc_attr( $member['zip'] ?? '' ); ?>" required>
					</div>
				</div>
				
				<div class="stsrc-modal-footer">
					<button type="button" class="stsrc-button stsrc-button-secondary stsrc-modal-close"><?php echo esc_html__( 'Cancel', 'smoketree-plugin' ); ?></button>
					<button type="submit" class="stsrc-button stsrc-button-primary"><?php echo esc_html__( 'Save Changes', 'smoketree-plugin' ); ?></button>
				</div>
			</form>
		</div>
	</div>
</div>

<!-- Change Password Modal -->
<div class="stsrc-modal-overlay" id="stsrc-change-password-modal">
	<div class="stsrc-modal" role="dialog" aria-modal="true" aria-labelledby="stsrc-change-password-modal-title">
		<div class="stsrc-modal-header">
			<h2 id="stsrc-change-password-modal-title"><?php echo esc_html__( 'Change Password', 'smoketree-plugin' ); ?></h2>
			<button type="button" class="stsrc-modal-close" aria-label="<?php echo esc_attr__( 'Close', 'smoketree-plugin' ); ?>"><span aria-hidden="true">&times;</span></button>
		</div>
		<div class="stsrc-modal-body">
			<div class="stsrc-modal-messages" role="alert"></div>
			<form id="stsrc-change-password-form">
				<input type="hidden" name="action" value="stsrc_change_password">
				<input type="hidden" name="nonce" value="<?php echo esc_attr( wp_create_nonce( 'stsrc_password_nonce' ) ); ?>">
				
				<div class="stsrc-form-group">
					<label for="current_password"><?php echo esc_html__( 'Current Password', 'smoketree-plugin' ); ?></label>
					<input type="password" name="current_password" id="current_password" autocomplete="current-password" required>
				</div>
				
				<div class="stsrc-form-group">
					<label for="new_password"><?php echo esc_html__( 'New Password', 'smoketree-plugin' ); ?></label>
					<input type="password" name="new_password" id="new_password" aria-describedby="stsrc-password-hint" autocomplete="new-password" required minlength="8">
					<small id="stsrc-password-hint"><?php echo esc_html__( 'Must be at least 8 characters long.', 'smoketree-plugin' ); ?></small>
				</div>
				
				<div class="stsrc-form-group">
					<label for="confirm_password"><?php echo esc_html__( 'Confirm New Password', 'smoketree-plugin' ); ?></label>
					<input type="password" name="confirm_password" id="confirm_password" autocomplete="new-password" required minlength="8">
				</div>
				
				<div class="stsrc-modal-footer">
					<button type="button" class="stsrc-button stsrc-button-secondary stsrc-modal-close"><?php echo esc_html__( 'Cancel', 'smoketree-plugin' ); ?></button>
					<button type="submit" class="stsrc-button stsrc-button-primary"><?php echo esc_html__( 'Change Password', 'smoketree-plugin' ); ?></button>
				</div>
			</form>
		</div>
	</div>
</div>

