/** Read a CSS custom property's current value. */
export const cssVar = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
