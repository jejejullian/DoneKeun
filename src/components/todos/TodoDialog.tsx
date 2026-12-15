"use client";

import { useState } from "react";
import { Plus, CalendarIcon, X, Pencil } from "lucide-react";
import z from "zod";
import { CreateTodoSchema, MAX_TAG_NAME, MAX_TAGS_PER_TODO } from "@/lib/validations/todo";
import { TodoStatus } from "@/generated/prisma/enums";
import { createTodo, updateTodo, getTags } from "@/app/(app)/todos/actions";
import { STATUS_OPTIONS } from "@/lib/todo-status";
import { MAX_DESCRIPTION } from "@/lib/validations/todo";
import { formatDateUTC, toInputDateString, fromInputDateString, toUTCDateFromInput } from "@/lib/date";

import { Dialog, DialogClose, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { toast } from "@/components/ui/toast";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

type TodoDialogProps = {
  todo?: { id: string; title: string; description: string | null; status: TodoStatus; dueDate: string; tags: string[] };
};

export default function TodoDialog({ todo }: TodoDialogProps) {
  const isEdit = todo !== undefined;
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState(todo?.title ?? "");
  const [status, setStatus] = useState<TodoStatus>(todo?.status ?? TodoStatus.TODO);
  const [description, setDescription] = useState(todo?.description ?? "");
  const [dueDate, setDueDate] = useState(todo?.dueDate ?? "");
  const [dueOpen, setDueOpen] = useState(false);
  const [tags, setTags] = useState<string[]>(todo?.tags ?? []);
  const [tagInput, setTagInput] = useState("");
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
  const [loading, setLoading] = useState(false);

  function resetForm() {
    setTitle(todo?.title ?? "");
    setDescription(todo?.description ?? "");
    setDueDate(todo?.dueDate ?? "");
    setDueOpen(false);
    setStatus(todo?.status ?? TodoStatus.TODO);
    setTags(todo?.tags ?? []);
    setTagInput("");
    setFieldErrors({});
    setError("");
  }

  function addTag() {
    const name = tagInput.trim().toLowerCase();
    if (!name) return;
    if (tags.includes(name)) {
      setTagInput("");
      return;
    }
    if (tags.length >= MAX_TAGS_PER_TODO) return;
    setTags([...tags, name]);
    setTagInput("");
  }

  function selectTag(name: string) {
    if (tags.includes(name) || tags.length >= MAX_TAGS_PER_TODO) return;
    setTags([...tags, name]);
  }

  function removeTag(name: string) {
    setTags(tags.filter((t) => t !== name));
  }

  function handleOpenChange(next: boolean, eventDetails?: { reason: string; cancel: () => void }) {
    if (!next && eventDetails?.reason === "escape-key") {
      eventDetails.cancel();
      return;
    }
    setOpen(next);
    if (next) {
      resetForm();
      getTags()
        .then(setSuggestions)
        .catch(() => setSuggestions([]));
    }
  }

  async function handleSubmit(e: React.SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    if (loading) return;
    setError("");
    setFieldErrors({});

    const parsed = CreateTodoSchema.safeParse({ title, status, description, dueDate, tags });
    if (!parsed.success) {
      setFieldErrors(z.flattenError(parsed.error).fieldErrors);
      return;
    }

    setLoading(true);
    try {
      const result = isEdit ? await updateTodo({ id: todo.id, title, status, description, dueDate, tags }) : await createTodo({ title, status, description, dueDate, tags });

      if (!result.success) {
        if (result.fieldErrors) setFieldErrors(result.fieldErrors);
        else if (result.message) setError(result.message);

        return;
      }

      toast.add({
        type: "success",
        description: isEdit ? "Todo updated" : "Todo created",
      });

      handleOpenChange(false);
    } catch (err) {
      console.error("Failed to create todo.", err);
      setError("An unexpected error occurred. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  const available = suggestions.filter((s) => !tags.includes(s) && s.includes(tagInput.trim().toLowerCase()));

  return (
    <Dialog disablePointerDismissal open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger
        render={
          isEdit ? (
            <Button className="cursor-pointer" variant="ghost" size="icon-sm" aria-label="Edit todo">
              <Pencil />
            </Button>
          ) : (
            <Button aria-label="Add todo" className="flex items-center px-4 h-8 cursor-pointer rounded-2xl bg-primary text-primary-foreground hover:bg-primary-hover">
              <Plus className="size-5" /> Add todo
            </Button>
          )
        }
      />

      <DialogContent className="sm:max-w-lg">
        <form onSubmit={handleSubmit} noValidate className="grid gap-4">
          <DialogHeader>
            <DialogTitle>{isEdit ? "Edit Todo" : "Add Todo"}</DialogTitle>
          </DialogHeader>

          <FieldGroup>
            <Field data-invalid={!!fieldErrors.title}>
              <FieldLabel htmlFor="todo-title">Title</FieldLabel>
              <Input id="todo-title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Enter your title" aria-invalid={!!fieldErrors.title} className="h-10" />
              {fieldErrors.title?.[0] && <FieldError>{fieldErrors.title[0]}</FieldError>}
            </Field>

            <Field data-invalid={!!fieldErrors.status}>
              <FieldLabel htmlFor="todo-status">Status</FieldLabel>
              <Select
                items={STATUS_OPTIONS}
                value={status}
                onValueChange={(v) => {
                  if (v) setStatus(v as TodoStatus);
                }}
              >
                <SelectTrigger id="todo-status" className="py-5 w-full" aria-invalid={!!fieldErrors.status}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    {STATUS_OPTIONS.map((o) => (
                      <SelectItem className="h-10 cursor-pointer" key={o.value} value={o.value}>
                        {o.label}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
              {fieldErrors.status?.[0] && <FieldError>{fieldErrors.status[0]}</FieldError>}
            </Field>

            <Field data-invalid={!!fieldErrors.dueDate}>
              <FieldLabel htmlFor="todo-due-date">Due date</FieldLabel>
              <div className="flex gap-2">
                <Popover open={dueOpen} onOpenChange={setDueOpen}>
                  <PopoverTrigger id="todo-due-date" render={<Button type="button" variant="outline" className="h-10 flex-1 justify-start" aria-invalid={!!fieldErrors.dueDate} />}>
                    <CalendarIcon className="size-4" />
                    {dueDate ? formatDateUTC(toUTCDateFromInput(dueDate)!) : "Pick a date"}
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0">
                    <Calendar
                      mode="single"
                      selected={fromInputDateString(dueDate)}
                      defaultMonth={fromInputDateString(dueDate)}
                      onSelect={(d) => {
                        setDueDate(d ? toInputDateString(d) : "");
                        setDueOpen(false);
                      }}
                    />
                  </PopoverContent>
                </Popover>

                {dueDate && (
                  <Button type="button" variant="ghost" size="icon" className="size-10 cursor-pointer" aria-label="Clear due date" onClick={() => setDueDate("")}>
                    <X className="size-4" />
                  </Button>
                )}
              </div>
              {fieldErrors.dueDate?.[0] && <FieldError>{fieldErrors.dueDate[0]}</FieldError>}
            </Field>

            <Field data-invalid={!!fieldErrors.description}>
              <FieldLabel htmlFor="todo-description">Description</FieldLabel>
              <Textarea id="todo-description" className="resize-none" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Enter your Description" aria-invalid={!!fieldErrors.description} />
              <FieldDescription className={description.length > MAX_DESCRIPTION ? "text-destructive" : ""}>
                {description.length}/{MAX_DESCRIPTION}
              </FieldDescription>
              {fieldErrors.description?.[0] && <FieldError>{fieldErrors.description[0]}</FieldError>}
            </Field>

            <Field data-invalid={!!fieldErrors.tags}>
              <FieldLabel htmlFor="todo-tags">Tags</FieldLabel>

              {tags.length > 0 && (
                <div className="flex flex-wrap gap-1">
                  {tags.map((name) => (
                    <span key={name} className="select-none inline-flex items-center gap-1 rounded-full border border-border bg-muted/20 hover:bg-muted pl-2 pr-1 text-sm">
                      {name}
                      <button type="button" aria-label={`Remove tag ${name}`} onClick={() => removeTag(name)}>
                        <X className="size-3 cursor-pointer" />
                      </button>
                    </span>
                  ))}
                </div>
              )}

              <Input
                id="todo-tags"
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    addTag();
                  }
                }}
                maxLength={MAX_TAG_NAME}
                disabled={tags.length >= MAX_TAGS_PER_TODO}
                placeholder="Type a tag and press Enter"
                className="h-10"
              />

              {tags.length < MAX_TAGS_PER_TODO && available.length > 0 && (
                <div className="flex flex-wrap gap-1">
                  {available.map((name) => (
                    <button type="button" key={name} onClick={() => selectTag(name)} className="inline-flex cursor-pointer items-center rounded-full border border-dashed border-border px-2 text-sm text-muted-foreground hover:bg-muted/30">
                      + {name}
                    </button>
                  ))}
                </div>
              )}

              <FieldDescription>
                {tags.length}/{MAX_TAGS_PER_TODO}
              </FieldDescription>
              {fieldErrors.tags?.[0] && <FieldError>{fieldErrors.tags[0]}</FieldError>}
            </Field>

            {/* Global Error (dari server) */}
            {error && <FieldError>{error}</FieldError>}
          </FieldGroup>

          <DialogFooter>
            <DialogClose className="cursor-pointer" render={<Button type="button" variant="outline" />}>
              Cancel
            </DialogClose>
            <Button className="cursor-pointer" type="submit" disabled={loading}>
              {loading && <Spinner />} Save
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
