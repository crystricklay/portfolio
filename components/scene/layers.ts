/**
 * Decorative layer: rendered by the main camera, ignored by ContactShadows (which renders layer 0).
 * Bees would smear and thin flowers cast heavy blobs, so both live here. The raycaster includes it,
 * so flowers stay clickable.
 */
export const DECOR_LAYER = 1;
