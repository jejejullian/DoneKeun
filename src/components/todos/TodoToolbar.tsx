"use client";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { MAX_SEARCH, type TodoSearchParams } from "@/lib/validations/todo";
import { buildTodosHref } from "@/lib/todo-href";
import { SORT_OPTIONS } from "@/lib/todo-sort";
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "../ui/select";
import { Input } from "../ui/input";
import { X } from "lucide-react";

export default function TodoToolbar({ status, older, sort, q, tag }: TodoSearchParams) {
  const router = useRouter();
  const [text, setText] = useState(q);
  const lastSentRef = useRef(q);

  useEffect(() => {
    if (q === lastSentRef.current) return;
    lastSentRef.current = q;
    setText(q);
  }, [q]);

  useEffect(() => {
    const value = text.trim();
    if (value === q) return;
    const id = setTimeout(() => {
      lastSentRef.current = value;
      router.replace(buildTodosHref({ status, older, sort, q: value, tag }));
    }, 300);
    return () => clearTimeout(id);
  }, [text, q, status, older, sort, tag, router]);

  return (
    <div className="flex flex-col gap-3 sm:flex-row">
      <div className="relative flex-1">
        <Input value={text} onChange={(e) => setText(e.target.value)} maxLength={MAX_SEARCH} placeholder="Search todos..." aria-label="Search todos" className="pr-9" />
        {text && (
          <button
            type="button"
            onClick={() => setText("")}
            aria-label="Clear search"
            className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-sm"
          >
            <X className="h-4 w-4 cursor-pointer" />
          </button>
        )}
      </div>
      <Select
        items={SORT_OPTIONS}
        value={sort}
        onValueChange={(v) => {
          if (v) router.replace(buildTodosHref({ status, older, sort: v as TodoSearchParams["sort"], q, tag }));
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
    </div>
  );
}
