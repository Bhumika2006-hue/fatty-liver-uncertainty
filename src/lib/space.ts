/** The address that serves a Space's app, from either of the two addresses a person might paste. */
export function spaceAppUrl(address: string): string | null {
  const url = new URL(address);
  if (url.hostname.endsWith(".hf.space")) return url.origin;
  const match = url.hostname === "huggingface.co" && url.pathname.match(/^\/spaces\/([\w.-]+)\/([\w.-]+)\/?$/);
  if (!match) return null;
  // Subdomains are lowercase, with other punctuation turned into hyphens.
  const subdomain = `${match[1]}-${match[2]}`.toLowerCase().replace(/[^a-z0-9]+/g, "-");
  return `https://${subdomain}.hf.space`;
}
