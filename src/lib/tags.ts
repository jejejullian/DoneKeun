import { Prisma } from "@/generated/prisma/client";
import { MAX_TAGS_PER_USER } from "./validations/todo";

export async function deleteOrphanTags(tx: Prisma.TransactionClient, userId: string) {
  await tx.tag.deleteMany({
    where: {
      userId,
      todoTag: { none: {} },
    },
  });
}

export async function setTodoTags(tx: Prisma.TransactionClient, userId: string, todoId: string, names: string[]) {
  const tagIds: string[] = [];

  for (const name of names) {
    const tag = await tx.tag.upsert({
      where: { userId_name: { userId, name } },
      update: {},
      create: { userId, name },
    });
    tagIds.push(tag.id);
  }

  await tx.todoTag.deleteMany({
    where: { todoId },
  });

  if (tagIds.length > 0) {
    await tx.todoTag.createMany({
      data: tagIds.map((tagId) => ({
        todoId,
        tagId,
      })),
    });
  }

await deleteOrphanTags(tx, userId);

  const total = await tx.tag.count({ where: { userId } });

  if (total > MAX_TAGS_PER_USER) {
    throw new TagLimitError();
  }
}

export class TagLimitError extends Error {
  constructor() {
    super(`You can have at most ${MAX_TAGS_PER_USER} tags`);
  }
}