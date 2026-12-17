import Link from "next/link";
import { cn } from "@/lib/utils";
import type { TodoSearchParams } from "@/lib/validations/todo";
import { buildTodosHref } from "@/lib/todo-href";

type Status = TodoSearchParams["status"];

const TABS: { value: Status; label: string }[] = [
  { value: "all", label: "All" },
  { value: "todo", label: "Todo" },
  { value: "in-progress", label: "In-progress" },
  { value: "done", label: "Done" },
];

export default function TodoTabs({ status, sort, q, tag }: { status: Status; sort: TodoSearchParams["sort"]; q: string; tag: string }) {
  return (
    <nav aria-label="Filter todos by status" className="mx-auto flex w-fit max-w-full flex-wrap gap-1 rounded-3xl bg-primary p-1">
      {TABS.map((tab) => {
        const href = buildTodosHref({ status: tab.value, older: false, sort, q, tag });
        const isActive = tab.value === status;

        return (
          <Link
            key={tab.value}
            href={href}
            aria-current={isActive ? "page" : undefined}
            className={cn("rounded-full px-2.5 py-1.5 text-sm font-medium transition-colors sm:px-4", isActive ? "bg-background text-foreground" : "text-primary-foreground/70 hover:text-primary-foreground")}
          >
            {tab.label}
          </Link>
        );
      })}
    </nav>
  );
}
