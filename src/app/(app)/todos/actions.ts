"use server";

import { auth } from "@/lib/auth";
import { CreateTodoSchema, DeleteTagSchema, DeleteTodoSchema, UpdateStatusSchema, UpdateTodoSchema, MAX_TODOS_PER_USER, MAX_TODOS_DEMO } from "@/lib/validations/todo";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { toUTCDateFromInput } from "@/lib/date";
import prisma from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { TodoStatus } from "@/generated/prisma/enums";
import { deleteOrphanTags, setTodoTags, TagLimitError } from "@/lib/tags";
import z from "zod";
import { isDemoEmail } from "@/lib/demo";

async function getSession() {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session) {
    redirect("/login");
  }

  return session;
}

export async function createTodo(data: z.input<typeof CreateTodoSchema>) {
  const session = await getSession();

  const parsed = CreateTodoSchema.safeParse(data);

  if (!parsed.success) {
    return {
      success: false as const,
      fieldErrors: z.flattenError(parsed.error).fieldErrors,
    };
  }

  const limit = isDemoEmail(session.user.email) ? MAX_TODOS_DEMO : MAX_TODOS_PER_USER

  const todoCount = await prisma.todo.count({ where: { userId: session.user.id } });
  if (todoCount >= limit) {
    return {
      success: false as const,
      message: `You can have at most ${limit} todos.`,
    };
  }
  const completedAt = parsed.data.status === TodoStatus.DONE ? new Date() : null;

  const dueDate = toUTCDateFromInput(parsed.data.dueDate);

  try {
    await prisma.$transaction(async (tx) => {
      const todo = await tx.todo.create({
        data: {
          title: parsed.data.title,
          description: parsed.data.description,
          status: parsed.data.status,
          dueDate,
          completedAt,
          userId: session.user.id,
        },
      });
      await setTodoTags(tx, session.user.id, todo.id, parsed.data.tags);
    });
    revalidatePath("/todos");
    return { success: true as const };
  } catch (err) {
    if (err instanceof TagLimitError) {
      return { success: false as const, message: err.message };
    }
    console.error("Failed save todo", err);
    return { success: false as const, message: "Failed to save todo." };
  }
}

export async function updateTodoStatus(data: z.input<typeof UpdateStatusSchema>) {
  const session = await getSession();

  const parsed = UpdateStatusSchema.safeParse(data);

  if (!parsed.success) {
    return {
      success: false as const,
      fieldErrors: z.flattenError(parsed.error).fieldErrors,
    };
  }

  const { id, status } = parsed.data;
  const completedAt = status === TodoStatus.DONE ? new Date() : null;

  try {
    const { count: updateCount } = await prisma.todo.updateMany({
      where: {
        id,
        userId: session.user.id,
      },
      data: {
        status,
        completedAt,
      },
    });

    if (updateCount === 0) {
      return {
        success: false as const,
        message: "Todo not found",
      };
    }

    revalidatePath("/todos");
    return { success: true as const };
  } catch (err) {
    console.error("Failed update todo", err);
    return { success: false as const, message: "Failed to update todo." };
  }
}

export async function deleteTodo(data: z.input<typeof DeleteTodoSchema>) {
  const session = await getSession();

  const parsed = DeleteTodoSchema.safeParse(data);

  if (!parsed.success) {
    return {
      success: false as const,
      fieldErrors: z.flattenError(parsed.error).fieldErrors,
    };
  }

  const { id } = parsed.data;

  try {
    const deleteCount = await prisma.$transaction(async (tx) => {
      const { count } = await tx.todo.deleteMany({
        where: {
          id,
          userId: session.user.id,
        },
      });

      await deleteOrphanTags(tx, session.user.id);
      return count;
    });

    if (deleteCount === 0) {
      return { success: false as const, message: "Todo not found" };
    }

    revalidatePath("/todos");
    return { success: true as const };
  } catch (err) {
    console.error("Failed delete todo", err);
    return { success: false as const, message: "Failed to delete todo." };
  }
}

export async function updateTodo(data: z.input<typeof UpdateTodoSchema>) {
  const session = await getSession();

  const parsed = UpdateTodoSchema.safeParse(data);

  if (!parsed.success) {
    return {
      success: false as const,
      fieldErrors: z.flattenError(parsed.error).fieldErrors,
    };
  }

  const { id, title, description, status, dueDate, tags } = parsed.data;
  const dueDateConverted = toUTCDateFromInput(dueDate);

  try {
    const result = await prisma.$transaction(async (tx) => {
      const existing = await tx.todo.findFirst({
        where: {
          id,
          userId: session.user.id,
        },
      });

      if (!existing) {
        return {
          success: false as const,
          message: "Todo not found",
        };
      }

      let completedAt: Date | null = null;

      if (status === TodoStatus.DONE) {
        completedAt = existing.status === TodoStatus.DONE ? existing.completedAt : new Date();
      }

      await tx.todo.updateMany({
        where: {
          id,
          userId: session.user.id,
        },
        data: {
          title,
          description,
          status,
          dueDate: dueDateConverted,
          completedAt,
        },
      });

      await setTodoTags(tx, session.user.id, id, tags);
      return { success: true as const };
    });

    if (!result.success) return { success: false as const, message: result.message };

    revalidatePath("/todos");
    return { success: true as const };
  } catch (err) {
    if (err instanceof TagLimitError) {
      return { success: false as const, message: err.message };
    }
    console.error("Failed to update todo", err);
    return {
      success: false as const,
      message: "Failed to update todo.",
    };
  }
}

export async function clearDoneTodos() {
  const session = await getSession();

  try {
    const count = await prisma.$transaction(async (tx) => {
      const { count } = await tx.todo.deleteMany({
        where: { userId: session.user.id, status: TodoStatus.DONE },
      });
      await deleteOrphanTags(tx, session.user.id);
      return count;
    });

    revalidatePath("/todos");
    return { success: true as const, count };
  } catch (err) {
    console.error("Failed to clear done todos", err);
    return { success: false as const, message: "Failed to clear done todos." };
  }
}

export async function getTags() {
  const session = await getSession();

  const tags = await prisma.tag.findMany({
    where: {
      userId: session.user.id,
    },
    orderBy: {
      name: "asc",
    },
    select: { name: true },
  });

  return tags.map((t) => t.name);
}

export async function deleteTag(data: z.input<typeof DeleteTagSchema>) {
  const session = await getSession();
  const parsed = DeleteTagSchema.safeParse(data);
  if (!parsed.success) {
    return {
      success: false as const,
      fieldErrors: z.flattenError(parsed.error).fieldErrors,
    };
  }

  try {
    const { count } = await prisma.tag.deleteMany({
      where: {
        userId: session.user.id,
        name: parsed.data.name,
      },
    });

    if (count === 0) {
      return { success: false as const, message: "Tag not found" };
    }

    revalidatePath("/todos");
    return { success: true as const };
  } catch (err) {
    console.error("Failed delete tag", err);
    return { success: false as const, message: "Failed to delete tag." };
  }
}
