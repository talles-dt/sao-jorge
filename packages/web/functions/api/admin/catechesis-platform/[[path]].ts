import { proxyCatechesis } from "../../../../lib/catechesis-proxy";
export function onRequest(context: { request: Request; env: { CATECHESIS_LOCAL_ORIGIN?: string } }) {
  return proxyCatechesis(context.request, fetch, context.env.CATECHESIS_LOCAL_ORIGIN);
}
