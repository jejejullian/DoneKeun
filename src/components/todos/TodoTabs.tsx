import Link from "next/link";
import { cn } from "@/lib/utils";
import type { TodoSearchParams } from "@/lib/validations/todo";

type Status = TodoSearchParams["status"];

const TABS: { value: Status; label: string }[] = [
  { value: "all", label: "All" },
  { value: "todo", label: "Todo" },
  { value: "in-progress", label: "In-progress" },
  { value: "done", label: "Done" },
];

export default function TodoTabs({ status }: { status: Status }) {
  return (
    <nav aria-label="Filter todos by status" className="flex flex-wrap justify-center gap-1 ">
      {TABS.map((tab) => {
        const href = tab.value === "all" ? "/todos" : `/todos?status=${tab.value}`;
        const isActive = tab.value === status;

        return (
          <Link
            key={tab.value}
            href={href}
            aria-current={isActive ? "page" : undefined}
            className={cn("rounded-md px-3 py-1.5 text-sm font-medium transition-colors", isActive ? "bg-muted text-foreground" : "text-muted-foreground hover:bg-muted/50 hover:text-foreground")}
          >
            {tab.label}
          </Link>
        );
      })}
    </nav>
  );
}
