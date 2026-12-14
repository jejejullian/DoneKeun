import { Prisma } from "@/generated/prisma/client";

export const todoInclude = {
  todoTag: {
    include: { tag: true },
    orderBy: { tag: { name: "asc" } },
  },
} satisfies Prisma.TodoInclude;

export type TodoWithTags = Prisma.TodoGetPayload<{include: typeof todoInclude}>
