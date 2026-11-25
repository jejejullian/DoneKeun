import Link from "next/link";
import { cn } from "@/lib/utils";
import { STATUS_FROM_URL, STATUS_OPTIONS } from "@/lib/todo-status";
import type { Todo } from "@/generated/prisma/client";
import type { TodoSearchParams } from "@/lib/validations/todo";
import { TodoStatus } from "@/generated/prisma/enums";
import TodoCard from "./TodoCard";
import TodoClearButton from "./TodoClearButton";

type TodoBoardProps = {
  todos: Todo[];
  olderCount: number;
  showOlder: boolean;
  doneCount: number;
  status: TodoSearchParams["status"];
};

function buildTodosHref(status: TodoSearchParams["status"], older: boolean) {
  const params = new URLSearchParams();
  if (status !== "all") params.set("status", status);
  if (older) params.set('older', "1");
  const query = params.toString();
  return query ? `/todos?${query}` : "/todos";
}

export default function TodoBoard({ todos, olderCount, showOlder, doneCount, status }: TodoBoardProps) {
  const visibleColumns = status === "all" ? STATUS_OPTIONS : STATUS_OPTIONS.filter((col) => col.value === STATUS_FROM_URL[status]);
  const isSingle = status !== "all";
  return (
    <div className={cn("grid gap-6", isSingle ? "grid-cols-1" : "grid-cols-1 lg:grid-cols-3")}>
      {visibleColumns.map((col) => {
        const items = todos.filter((t) => t.status === col.value);

        return (
          <section key={col.value}>
            <div className="mb-3 flex items-center gap-2">
              <span className={`h-5 w-1 rounded-full ${col.color}`} />
              <h2 className="font-semibold">{col.label}</h2>
              <span className="text-sm text-muted-foreground">{items.length}</span>

              {col.value === TodoStatus.DONE && (
                <div className="ml-auto flex items-center gap-2 text-xs font-medium">
                  {doneCount > 0 && <TodoClearButton totalDone={doneCount} />}

                  {olderCount > 0 &&
                    (showOlder ? (
                      <Link href={buildTodosHref(status, false)} className="text-muted-foreground hover:text-foreground transition-colors underline-offset-4 hover:underline">
                        Hide older
                      </Link>
                    ) : (
                      <Link href={buildTodosHref(status, true)} className="text-muted-foreground hover:text-foreground transition-colors underline-offset-4 hover:underline">
                        Show older ({olderCount})
                      </Link>
                    ))}
                </div>
              )}
            </div>

            {items.length === 0 ? (
              <p className="text-sm text-muted-foreground">No todos</p>
            ) : (
             <ul className={cn(isSingle ? "grid gap-3 sm:grid-cols-2 lg:grid-cols-3" : "space-y-2")}>
                {items.map((todo) => (
                  <li key={todo.id}>
                    <TodoCard todo={todo} />
                  </li>
                ))}
              </ul>
            )}
          </section>
        );
      })}
    </div>
  );
}
