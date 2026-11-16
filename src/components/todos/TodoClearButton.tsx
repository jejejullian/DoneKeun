"use client";

import { clearDoneTodos } from "@/app/(app)/todos/actions";
import { ConfirmDialog } from "../shared/ConfirmDialog";
import { Button } from "../ui/button";
import { Trash2 } from "lucide-react";
import { toast } from "../ui/toast";

type TodoClearProps = {
  totalDone: number;
};

function todoWord(n: number) {
  return n === 1 ? "todo" : "todos";
}

export default function TodoClearButton({ totalDone }: TodoClearProps) {
  return (
    <ConfirmDialog
      trigger={
        <Button className="cursor-pointer" variant="ghost" size="xs">
          <Trash2 data-icon="inline-start" />
          Clear
        </Button>
      }
      title="Clear done todos?"
      description={`This will permanently delete ${totalDone} done ${todoWord(totalDone)}, including hidden ones.`}
      confirmText="Clear"
      onConfirm={async () => {
        const result = await clearDoneTodos();
        if (!result.success) {
          toast.add({
            type: "error",
            description: result.message ?? "Failed to clear done todos.",
          });
          return false;
        }

        toast.add({
          type: "success",
          description: `${result.count} done ${todoWord(result.count)} cleared.`,
        });

        return result.success;
      }}
    />
  );
}
