// The brand name lives in exactly one place so it is a one-line change.
// The wordmark is split so the header can colour the second half ("Style" + "Fit").
export const BRAND_WORDMARK = ['Style', 'Fit'] as const;
export const BRAND_NAME = BRAND_WORDMARK.join('');
export const BRAND_TAGLINE = 'Wear what you dream up.';
