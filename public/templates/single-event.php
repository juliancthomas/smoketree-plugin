<?php
/**
 * Template: Single Event Detail
 *
 * @package    Smoketree_Plugin
 * @subpackage Smoketree_Plugin/public/templates
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

// Bootstrap the post.
if ( have_posts() ) {
	the_post();
}

$start_date  = get_field( 'start_date' );
$end_date    = get_field( 'end_date' );
$location    = get_field( 'location' );
$event_cost  = get_field( 'event_cost' );
$sign_up_url = get_field( 'sign_up_url' );

$start_ts = $start_date ? strtotime( $start_date ) : false;
$end_ts   = $end_date   ? strtotime( $end_date )   : false;
$is_past  = $end_ts ? $end_ts < time() : ( $start_ts && $start_ts < time() );

$date_display = '';
if ( $start_ts ) {
	$date_display = wp_date( 'F j, Y g:i a', $start_ts );
	if ( $end_date ) {
		// Same day → show only time range on same line.
		if ( wp_date( 'Y-m-d', $start_ts ) === wp_date( 'Y-m-d', $end_ts ) ) {
			$date_display .= ' &ndash; ' . wp_date( 'g:i a', $end_ts );
		} else {
			$date_display .= ' &ndash; ' . wp_date( 'F j, Y g:i a', $end_ts );
		}
	}
}

$schema = [
	'@context'  => 'https://schema.org',
	'@type'     => 'Event',
	'name'      => get_the_title(),
	'url'       => get_permalink(),
	'eventStatus' => $is_past ? 'https://schema.org/EventScheduled' : 'https://schema.org/EventScheduled',
];
if ( $start_ts ) {
	$schema['startDate'] = wp_date( 'c', $start_ts );
}
if ( $end_ts ) {
	$schema['endDate'] = wp_date( 'c', $end_ts );
}
if ( $location ) {
	$schema['location'] = [
		'@type' => 'Place',
		'name'  => $location,
	];
}
if ( $event_cost ) {
	$schema['offers'] = [
		'@type' => 'Offer',
		'price' => $event_cost,
	];
}
if ( has_post_thumbnail() ) {
	$schema['image'] = get_the_post_thumbnail_url( null, 'full' );
}
?>
<script type="application/ld+json"><?php echo wp_json_encode( $schema, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE ); ?></script>

<?php
require_once plugin_dir_path( __FILE__ ) . 'header.php';
?>

<main id="stsrc-main" tabindex="-1" class="stsrc-event-single">

	<!-- Hero -->
	<div class="stsrc-event-single__hero">
		<?php if ( has_post_thumbnail() ) : ?>
			<?php $hero_alt = get_post_meta( get_post_thumbnail_id(), '_wp_attachment_image_alt', true ) ?: get_the_title(); ?>
			<button type="button" class="stsrc-event-single__hero-btn" aria-label="<?php echo esc_attr( 'Expand image: ' . get_the_title() ); ?>" onclick="document.getElementById('stsrc-hero-dialog').showModal()">
				<?php the_post_thumbnail( 'full', array( 'class' => 'stsrc-event-single__hero-img', 'alt' => $hero_alt ) ); ?>
				<span class="stsrc-event-single__hero-expand" aria-hidden="true">
					<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/></svg>
				</span>
			</button>

			<dialog id="stsrc-hero-dialog" class="stsrc-event-single__dialog" aria-label="<?php echo esc_attr( 'Image: ' . get_the_title() ); ?>" onclick="if(event.target===this)this.close()">
				<button type="button" class="stsrc-event-single__dialog-close" onclick="this.closest('dialog').close()" aria-label="Close image">
					<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
				</button>
				<?php the_post_thumbnail( 'full', array( 'class' => 'stsrc-event-single__dialog-img', 'alt' => $hero_alt ) ); ?>
			</dialog>
		<?php else : ?>
			<div class="stsrc-event-single__hero-placeholder"></div>
		<?php endif; ?>

		<?php if ( $start_ts ) : ?>
		<span class="stsrc-event-single__badge" aria-hidden="true">
			<span class="stsrc-event-single__badge-month"><?php echo esc_html( wp_date( 'M', $start_ts ) ); ?></span>
			<span class="stsrc-event-single__badge-day"><?php echo esc_html( wp_date( 'j', $start_ts ) ); ?></span>
		</span>
		<?php endif; ?>
	</div>

	<!-- Body -->
	<div class="stsrc-event-single__body">

		<?php if ( $is_past ) : ?>
		<div class="stsrc-event-single__past-notice" role="status">
			This event has already taken place.
		</div>
		<?php endif; ?>

		<h1 class="stsrc-event-single__title"><?php the_title(); ?></h1>

		<ul class="stsrc-event-single__meta">
			<?php if ( $date_display ) : ?>
			<li class="stsrc-event-single__meta-item">
				<svg class="stsrc-event-single__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
				<?php echo wp_kses( $date_display, array() ); ?>
			</li>
			<?php endif; ?>
			<?php if ( $location ) : ?>
			<li class="stsrc-event-single__meta-item">
				<svg class="stsrc-event-single__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 1 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>
				<?php echo esc_html( $location ); ?>
			</li>
			<?php endif; ?>
			<?php if ( $event_cost ) : ?>
			<li class="stsrc-event-single__meta-item">
				<svg class="stsrc-event-single__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>
				<?php echo esc_html( $event_cost ); ?>
			</li>
			<?php endif; ?>
		</ul>

		<?php if ( get_the_content() ) : ?>
			<div class="stsrc-event-single__content">
				<?php the_content(); ?>
			</div>
		<?php endif; ?>

		<div class="stsrc-event-single__actions">
			<?php if ( $sign_up_url ) : ?>
				<a href="<?php echo esc_url( $sign_up_url ); ?>" class="stsrc-event-single__cta" target="_blank" rel="noopener noreferrer">
					Sign Up <span aria-hidden="true">&rarr;</span><span class="stsrc-sr-only"> (opens in a new tab)</span>
				</a>
			<?php endif; ?>
			<a href="<?php echo esc_url( home_url( '/events/' ) ); ?>" class="stsrc-event-single__back">
				<span aria-hidden="true">&larr;</span> Back to Events
			</a>
		</div>

	</div>

</main>

<style>
	.stsrc-event-single {
		max-width: 52rem;
		margin: 0 auto;
		padding-bottom: 4rem;
	}

	/* Hero */
	.stsrc-event-single__hero {
		position: relative;
		width: 100%;
		aspect-ratio: 16 / 7;
		background: #f3f4f6;
		overflow: hidden;
	}
	/* Hero button wrapper */
	.stsrc-event-single__hero-btn {
		display: block;
		width: 100%;
		height: 100%;
		padding: 0;
		border: none;
		background: none;
		cursor: zoom-in;
		position: relative;
	}
	.stsrc-event-single__hero-btn:focus-visible {
		outline: 4px solid #111827;
		outline-offset: -4px;
		box-shadow: inset 0 0 0 7px #ffffff;
	}
	.stsrc-event-single__hero-btn:focus-visible .stsrc-event-single__hero-img {
		outline: 3px solid #ffffff;
		outline-offset: -7px;
	}
	.stsrc-event-single__hero-img {
		width: 100%;
		height: 100%;
		object-fit: cover;
		display: block;
		transition: filter 0.2s ease;
	}
	.stsrc-event-single__hero-btn:hover .stsrc-event-single__hero-img {
		filter: brightness(0.88);
	}

	/* Expand icon hint */
	.stsrc-event-single__hero-expand {
		position: absolute;
		bottom: 0.625rem;
		right: 0.625rem;
		width: 2rem;
		height: 2rem;
		background: rgba(0,0,0,0.55);
		border-radius: 0.375rem;
		display: flex;
		align-items: center;
		justify-content: center;
		opacity: 0;
		transition: opacity 0.2s ease;
		pointer-events: none;
	}
	.stsrc-event-single__hero-expand svg {
		width: 1rem;
		height: 1rem;
		color: #ffffff;
	}
	.stsrc-event-single__hero-btn:hover .stsrc-event-single__hero-expand {
		opacity: 1;
	}

	/* Dialog */
	.stsrc-event-single__dialog {
		padding: 0;
		border: none;
		border-radius: 0.5rem;
		background: transparent;
		max-width: min(90vw, 1200px);
		max-height: 90vh;
		overflow: visible;
	}
	.stsrc-event-single__dialog::backdrop {
		background: rgba(0,0,0,0.82);
		backdrop-filter: blur(4px);
		cursor: zoom-out;
	}
	.stsrc-event-single__dialog-img {
		display: block;
		max-width: 100%;
		max-height: 90vh;
		width: auto;
		height: auto;
		border-radius: 0.5rem;
	}
	.stsrc-event-single__dialog-close {
		position: absolute;
		top: -0.875rem;
		right: -0.875rem;
		width: 1.75rem;
		height: 1.75rem;
		border-radius: 50%;
		border: none;
		background: #ffffff;
		cursor: pointer;
		display: flex;
		align-items: center;
		justify-content: center;
		box-shadow: 0 2px 6px rgba(0,0,0,0.3);
		padding: 0;
		z-index: 1;
	}
	.stsrc-event-single__dialog-close svg {
		width: 1rem;
		height: 1rem;
		color: #1f2937;
	}
	.stsrc-event-single__dialog-close:hover {
		background: #f3f4f6;
	}
	.stsrc-event-single__hero-placeholder {
		width: 100%;
		height: 100%;
		background: linear-gradient(135deg, #e0f2fe 0%, #c3e1e1 100%);
	}

	/* Date badge */
	.stsrc-event-single__badge {
		position: absolute;
		top: 1rem;
		left: 1rem;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		width: 3.75rem;
		height: 4rem;
		background: #ffffff;
		border-radius: 0.625rem;
		box-shadow: 0 2px 8px rgba(0,0,0,0.15);
		line-height: 1;
	}
	.stsrc-event-single__badge-month {
		font-size: 0.7rem;
		font-weight: 700;
		text-transform: uppercase;
		letter-spacing: 0.05em;
		color: #047857;
	}
	.stsrc-event-single__badge-day {
		font-size: 1.4rem;
		font-weight: 700;
		color: #1f2937;
	}

	/* Past event notice */
	.stsrc-event-single__past-notice {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		background: #fef3c7;
		border: 1px solid #fcd34d;
		color: #92400e;
		font-size: 0.875rem;
		font-weight: 500;
		padding: 0.625rem 1rem;
		border-radius: 0.5rem;
		margin-bottom: 1.25rem;
	}
	.stsrc-event-single__past-notice::before {
		content: '';
		display: inline-block;
		width: 0.5rem;
		height: 0.5rem;
		background: #d97706;
		border-radius: 50%;
		flex-shrink: 0;
	}

	/* Body */
	.stsrc-event-single__body {
		padding: 2rem 1rem 0;
	}
	@media (min-width: 640px) {
		.stsrc-event-single__body { padding: 2.5rem 1.5rem 0; }
	}

	.stsrc-event-single__title {
		font-size: 1.75rem;
		font-weight: 700;
		color: #1f2937;
		margin: 0 0 1.25rem;
		line-height: 1.25;
	}
	@media (min-width: 640px) {
		.stsrc-event-single__title { font-size: 2.25rem; }
	}

	/* Meta */
	.stsrc-event-single__meta {
		list-style: none;
		margin: 0 0 1.75rem;
		padding: 0;
		display: flex;
		flex-direction: column;
		gap: 0.6rem;
		border-left: 3px solid #047857;
		padding-left: 1rem;
	}
	.stsrc-event-single__meta-item {
		display: flex;
		align-items: flex-start;
		gap: 0.5rem;
		font-size: 0.95rem;
		color: #374151;
		line-height: 1.45;
	}
	.stsrc-event-single__icon {
		width: 1.1rem;
		height: 1.1rem;
		flex-shrink: 0;
		margin-top: 0.15rem;
		color: #047857;
	}

	/* Content */
	.stsrc-event-single__content {
		color: #374151;
		font-size: 1rem;
		line-height: 1.75;
		margin-bottom: 2rem;
	}
	.stsrc-event-single__content p { margin: 0 0 1em; }
	.stsrc-event-single__content p:last-child { margin-bottom: 0; }

	/* Actions */
	.stsrc-event-single__actions {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 1rem;
		margin-top: 2rem;
	}
	.stsrc-event-single__cta {
		display: inline-block;
		padding: 0.625rem 1.5rem;
		background-color: #047857;
		color: #ffffff;
		font-weight: 600;
		font-size: 0.95rem;
		border-radius: 0.5rem;
		text-decoration: none;
		transition: background-color 0.2s ease;
	}
	.stsrc-event-single__cta:hover { background-color: #065f46; }
	.stsrc-event-single__back {
		font-size: 0.875rem;
		color: #6b7280;
		text-decoration: none;
		transition: color 0.2s ease;
	}
	.stsrc-event-single__back:hover { color: #374151; }
</style>

<?php require_once plugin_dir_path( __FILE__ ) . 'footer.php'; ?>
