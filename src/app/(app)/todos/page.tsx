import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import Link from "next/link";
import prisma from "@/lib/prisma";
import type { Prisma } from "@/generated/prisma/client";
import TodoDialog from "@/components/todos/TodoDialog";
import TodoBoard from "@/components/todos/TodoBoard";
import TodoTabs from "@/components/todos/TodoTabs";
import TodoToolbar from "@/components/todos/TodoToolbar";
import { TodoStatus } from "@/generated/prisma/enums";
import { getDoneCutoff } from "@/lib/date";
import { TodoSearchParamsSchema } from "@/lib/validations/todo";
import { STATUS_FROM_URL } from "@/lib/todo-status";
import { SORT_ORDER_BY } from "@/lib/todo-sort";
import { todoInclude } from "@/lib/todo-types";
import { buildTodosHref } from "@/lib/todo-href";
import TagDeleteButton from "@/components/todos/TagDeleteButton";
import { X } from "lucide-react";

export default async function TodosPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session) {
    redirect("/login");
  }

  const cutoff = getDoneCutoff();

  const parsed = TodoSearchParamsSchema.parse(await searchParams);
  const { status, older: isShowOlder, q, sort, tag } = parsed;

  const escapedQ = q.replace(/[\\%_]/g, "\\$&");

  const searchFilter: Prisma.TodoWhereInput = escapedQ
    ? {
        OR: [{ title: { contains: escapedQ, mode: "insensitive" } }, { description: { contains: escapedQ, mode: "insensitive" } }],
      }
    : {};

  const tagFilter: Prisma.TodoWhereInput = tag ? { todoTag: { some: { tag: { name: tag } } } } : {};

  const doneFilter: Prisma.TodoWhereInput = {
    status: TodoStatus.DONE,
    ...(isShowOlder ? {} : { OR: [{ completedAt: null }, { completedAt: { gte: cutoff } }] }),
  };

  let statusFilter: Prisma.TodoWhereInput;
  if (status === "all") {
    statusFilter = { OR: [{ status: { not: TodoStatus.DONE } }, doneFilter] };
  } else if (status === "done") {
    statusFilter = doneFilter;
  } else {
    statusFilter = { status: STATUS_FROM_URL[status] };
  }

  const [todos, olderCount, doneCount, totalCount] = await Promise.all([
    prisma.todo.findMany({
      where: { AND: [statusFilter, searchFilter, tagFilter], userId: session.user.id },
      orderBy: SORT_ORDER_BY[sort],
      include: todoInclude,
    }),
    prisma.todo.count({
      where: {
        userId: session.user.id,
        status: TodoStatus.DONE,
        completedAt: { lt: cutoff },
      },
    }),
    prisma.todo.count({
      where: {
        userId: session.user.id,
        status: TodoStatus.DONE,
      },
    }),
    prisma.todo.count({
      where: {
        userId: session.user.id,
      },
    }),
  ]);

  const clearTagHref = buildTodosHref({ status, older: isShowOlder, sort, q, tag: "" });

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold">My Todos</h1>
        <TodoDialog />
      </div>

      <TodoTabs status={status} sort={sort} q={q} tag={tag} />

      <TodoToolbar status={status} older={isShowOlder} sort={sort} q={q} tag={tag} />

      {tag && (
        <div className="flex items-center gap-2 text-sm">
          <span className="text-muted-foreground">Filtered by tag:</span>
          <Link
            href={clearTagHref}
            aria-label={`Remove tag filter ${tag}`}
            className="inline-flex items-center gap-1 rounded-full border border-border bg-muted/20 pl-2 pr-1 hover:bg-muted"
          >
            {tag}
            <X className="size-3" />
          </Link>
          <TagDeleteButton name={tag} afterHref={clearTagHref} />
        </div>
      )}

      {totalCount === 0 ? (
        <p className="text-muted-foreground">No todos yet.</p>
      ) : (q || tag) && todos.length === 0 ? (
        <p className="text-muted-foreground">{`No results${q ? ` for "${q}"` : ""}${tag ? ` with tag "${tag}"` : ""}.`}</p>
      ) : (
        <TodoBoard todos={todos} olderCount={olderCount} showOlder={isShowOlder} doneCount={doneCount} status={status} sort={sort} q={q} tag={tag} />
      )}
    </div>
  );
}
