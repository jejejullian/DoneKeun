"use client";
import { useRouter } from "next/navigation";
import { deleteTag} from "@/app/(app)/todos/actions";
import { ConfirmDialog } from "../shared/ConfirmDialog";
import { Button } from "../ui/button";
import { Trash2 } from "lucide-react";
import { toast } from "../ui/toast";

type TodoProps = {
  name: string;
  afterHref: string;
};

export default function TagDeleteButton({ name, afterHref }: TodoProps) {
  const router = useRouter()
  
  return (
    <ConfirmDialog
      trigger={
        <Button className="cursor-pointer" variant="ghost" size="icon-sm" aria-label={`Delete tag ${name}`}>
          <Trash2 />
        </Button>
      }
      title="Delete tag?"
      description={`"${name}" will be removed from all todos. The todos themselves are kept.`}
      confirmText="Delete"
      onConfirm={async () => {
        const result = await deleteTag({ name });
        if (!result.success) {
          toast.add({
            type: "error",
            description: result.message ?? "Failed to delete tag.",
          });
          return false
        }
        router.replace(afterHref)
        return true
      }}
    />
  );
}
