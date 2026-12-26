/** True for someone who has asked their device to move less. */
export const lessMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches
