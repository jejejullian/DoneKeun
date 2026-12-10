"use client";
import { useRouter } from "next/navigation";
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "../ui/select";
import { buildTodosHref } from "@/lib/todo-href";
import { SORT_OPTIONS } from "@/lib/todo-sort";
import type { TodoSearchParams } from "@/lib/validations/todo";

export default function TodoToolbar({ status, older, sort, q }: TodoSearchParams) {
  const router = useRouter();

  return (
    <Select
      items={SORT_OPTIONS}
      value={sort}
      onValueChange={(v) => {
        if (v) router.replace(buildTodosHref({ status, older, sort: v as TodoSearchParams["sort"], q }));
      }}
    >
      <SelectTrigger aria-label="Sort todos" className="w-full sm:w-52">
        <SelectValue />
      </SelectTrigger>

      <SelectContent>
        <SelectGroup>
          {SORT_OPTIONS.map((o) => (
            <SelectItem className="h-10 cursor-pointer" key={o.value} value={o.value}>
              {o.label}
            </SelectItem>
          ))}
        </SelectGroup>
      </SelectContent>
    </Select>
  );
}
