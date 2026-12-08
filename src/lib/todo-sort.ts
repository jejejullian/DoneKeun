import type { Prisma } from "@/generated/prisma/client";
import type { TodoSearchParams } from "./validations/todo";

export const SORT_ORDER_BY: Record<TodoSearchParams["sort"], Prisma.TodoOrderByWithRelationInput[]> = {
  "created-desc": [{ createdAt: "desc" }],
  "created-asc": [{ createdAt: "asc" }],
  "due-asc": [{ dueDate: { sort: "asc", nulls: "last" } }, { createdAt: "desc" }],
  "due-desc": [{ dueDate: { sort: "desc", nulls: "last" } }, { createdAt: "desc" }],
};
