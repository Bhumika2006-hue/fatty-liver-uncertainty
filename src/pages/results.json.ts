import { results } from "../lib/data";

// The same checked data the page is built from.
export const GET = () => new Response(JSON.stringify(results, null, 2), { headers: { "Content-Type": "application/json" } });
