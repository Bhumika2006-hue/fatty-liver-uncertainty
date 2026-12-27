import { results } from "../../lib/data";
import { rowsToCsv } from "../../lib/results";

// One static CSV for each experiment that has numbers; none while everything is pending.
export const getStaticPaths = () =>
  Object.entries(results.experiments)
    .filter(([, e]) => e.status === "reported")
    .map(([experiment, e]) => ({ params: { experiment }, props: { rows: e.data } }));

export const GET = ({ props }: { props: { rows: object[] } }) =>
  new Response("\uFEFF" + rowsToCsv(props.rows), { headers: { "Content-Type": "text/csv; charset=utf-8" } });
