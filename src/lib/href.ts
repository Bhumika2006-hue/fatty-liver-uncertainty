// Internal links must include the base path used on GitHub Pages.
export const href = (path: string) => `${import.meta.env.BASE_URL.replace(/\/$/, "")}${path}`;
