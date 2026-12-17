import type { TodoSearchParams } from "./validations/todo";

export function buildTodosHref(next: TodoSearchParams) {
  const params = new URLSearchParams();
  if (next.status !== "all") params.set("status", next.status);
  if (next.older) params.set("older", "1");
  if (next.sort !== "created-desc") params.set("sort", next.sort);
  if (next.q) params.set("q", next.q);
  if (next.tag) params.set('tag', next.tag)
  const query = params.toString();
  return query ? `/todos?${query}` : "/todos";
}
