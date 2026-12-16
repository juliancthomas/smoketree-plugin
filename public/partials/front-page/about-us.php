<?php
/**
 * About Us Section Partial
 *
 * Uses ACF repeater field 'about_us' on the current page.
 *
 * @package    Smoketree_Plugin
 * @subpackage Smoketree_Plugin/public/partials/front-page
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}
?>

<?php if ( have_rows( 'about_us' ) ) : ?>
<section id="about_us" class="stsrc-about">
	<div class="stsrc-about__inner">
		<h2 class="stsrc-about__title">About Us</h2>

		<?php $row_index = 0; ?>
		<?php while ( have_rows( 'about_us' ) ) : the_row(); ?>
			<?php
				$text  = get_sub_field( 'text' );
				$image = get_sub_field( 'image' );
				$row_classes = 'stsrc-about__row';
				if ( $row_index % 2 !== 0 ) {
					$row_classes .= ' stsrc-about__row--reversed';
				}
			?>
			<div class="<?php echo esc_attr( $row_classes ); ?>">
				<div class="stsrc-about__text">
					<?php echo wp_kses_post( $text ); ?>
				</div>
				<?php if ( $image ) : ?>
				<div class="stsrc-about__image-col">
					<?php
					$image_id    = attachment_url_to_postid( $image );
					$image_sizes = '(min-width: 640px) min(50vw, 32rem), 100vw';

					if ( $image_id ) :
						// Build a WebP srcset from the converted copies that exist on disk
						// (WebP Converter for Media writes them to uploads-webpc/).
						$uploads     = wp_get_upload_dir();
						$webp_srcset = array();
						foreach ( explode( ',', (string) wp_get_attachment_image_srcset( $image_id, 'large' ) ) as $candidate ) {
							$parts = preg_split( '/\s+/', trim( $candidate ) );
							if ( empty( $parts[0] ) || 0 !== strpos( $parts[0], $uploads['baseurl'] ) ) {
								continue;
							}
							$relative  = substr( $parts[0], strlen( $uploads['baseurl'] ) );
							$webp_path = WP_CONTENT_DIR . '/uploads-webpc/uploads' . $relative . '.webp';
							if ( file_exists( $webp_path ) ) {
								$webp_srcset[] = content_url( '/uploads-webpc/uploads' . $relative . '.webp' ) . ' ' . ( $parts[1] ?? '' );
							}
						}
						$image_alt = get_post_meta( $image_id, '_wp_attachment_image_alt', true );
						?>
						<picture>
							<?php if ( $webp_srcset ) : ?>
								<source type="image/webp" srcset="<?php echo esc_attr( implode( ', ', $webp_srcset ) ); ?>" sizes="<?php echo esc_attr( $image_sizes ); ?>">
							<?php endif; ?>
							<?php
							echo wp_get_attachment_image(
								$image_id,
								'large',
								false,
								array(
									'class'   => 'stsrc-about__image',
									'sizes'   => $image_sizes,
									'loading' => 'lazy',
									'alt'     => $image_alt ? $image_alt : 'Smoketree Swim and Recreation Club',
								)
							);
							?>
						</picture>
					<?php else : ?>
						<img
							loading="lazy"
							src="<?php echo esc_url( $image ); ?>"
							alt="Smoketree Swim and Recreation Club"
							class="stsrc-about__image"
						>
					<?php endif; ?>
				</div>
				<?php endif; ?>
			</div>
			<?php $row_index++; ?>
		<?php endwhile; ?>
	</div>
</section>
<?php endif; ?>
