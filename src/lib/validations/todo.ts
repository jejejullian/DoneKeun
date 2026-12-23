import { z } from "zod";
import { TodoStatus } from "@/generated/prisma/enums";

export const MAX_TITLE = 100;
export const MAX_DESCRIPTION = 200;
export const MAX_SEARCH = 100;
export const MAX_TAG_NAME = 20;
export const MAX_TAGS_PER_TODO = 3;
export const MAX_TAGS_PER_USER = 10;
export const MAX_TODOS_PER_USER = 100;
export const MAX_TODOS_DEMO =5;

export const TagNameSchema = z.string().trim().toLowerCase().min(1, "Tag is required").max(MAX_TAG_NAME, `Tag name must be at most ${MAX_TAG_NAME}`);

export const TagsSchema = z
  .array(TagNameSchema)
  .max(MAX_TAGS_PER_TODO, `You can add at most ${MAX_TAGS_PER_TODO} tags`)
  .refine((tags) => new Set(tags).size === tags.length, "Duplicated tags are not allowed");

export const DeleteTagSchema = z.object({
  name: TagNameSchema,
});

export const CreateTodoSchema = z.object({
  title: z.string().trim().min(1, "Title is required").max(MAX_TITLE, `Title must be at most ${MAX_TITLE} characters`),
  description: z
    .string()
    .trim()
    .max(MAX_DESCRIPTION, `Description must be at most ${MAX_DESCRIPTION} characters`)
    .transform((val) => (val === "" ? null : val))
    .optional(),
  status: z.enum(TodoStatus),
  dueDate: z.iso
    .date("Invalid date")
    .or(z.literal(""))
    .nullable()
    .optional()
    .transform((v) => (v === "" ? null : v)),
  tags: TagsSchema.default([]),
});

export const UpdateTodoSchema = CreateTodoSchema.extend({
  id: z.cuid2(),
});

export const UpdateStatusSchema = z.object({
  id: z.cuid2(),
  status: z.enum(TodoStatus),
});

export const DeleteTodoSchema = z.object({
  id: z.cuid2(),
});

export const TodoSearchParamsSchema = z.object({
  status: z.enum(["all", "todo", "in-progress", "done"]).catch("all"),
  older: z
    .string()
    .transform((val) => val === "1")
    .catch(false),
  sort: z.enum(["created-desc", "created-asc", "due-asc", "due-desc"]).catch("created-desc"),
  q: z.string().trim().max(MAX_SEARCH).catch(""),
  tag: z.string().trim().toLowerCase().max(MAX_TAG_NAME).catch(""),
});

export type TodoSearchParams = z.infer<typeof TodoSearchParamsSchema>;
