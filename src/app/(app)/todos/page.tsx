import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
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

export default async function TodosPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session) {
    redirect("/login");
  }

  const cutoff = getDoneCutoff();

  const parsed = TodoSearchParamsSchema.parse(await searchParams);
  const { status, older: isShowOlder, q, sort } = parsed;

  const escapedQ = q.replace(/[\\%_]/g, "\\$&");

  const searchFilter: Prisma.TodoWhereInput = escapedQ
    ? {
        OR: [{ title: { contains: escapedQ, mode: "insensitive" } }, { description: { contains: escapedQ, mode: "insensitive" } }],
      }
    : {};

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
      where: { AND: [statusFilter, searchFilter], userId: session.user.id },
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

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold">My Todos</h1>
        <TodoDialog />
      </div>

      <TodoTabs status={status} sort={sort} q={q} />

      <TodoToolbar status={status} older={isShowOlder} sort={sort} q={q} />

      {totalCount === 0 ? (
        <p className="text-muted-foreground">No todos yet.</p>
      ) : q && todos.length === 0 ? (
        <p className="text-muted-foreground">{`No results for "${q}".`}</p>
      ) : (
        <TodoBoard todos={todos} olderCount={olderCount} showOlder={isShowOlder} doneCount={doneCount} status={status} sort={sort} q={q} />
      )}
    </div>
  );
}
