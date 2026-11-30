"use client";

import { useState, useTransition } from "react";
import { LoaderCircle } from "lucide-react";
import { deleteCategoryAction } from "@/app/admin/(dashboard)/services/actions";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { Notice } from "@/components/ui/Notice";

export function DeleteCategoryButton({ id, name }: { id: string; name: string }) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();

  function confirm() {
    setError("");
    startTransition(async () => {
      const result = await deleteCategoryAction(id);
      if (result.error) setError(result.error);
      else setOpen(false);
    });
  }

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setError("");
          setOpen(true);
        }}
        className="text-sm font-medium text-danger underline underline-offset-4"
      >
        Delete
      </button>

      <Dialog open={open} onClose={() => setOpen(false)} label={`Delete ${name}`}>
        <div className="p-6">
          <h2 className="text-xl font-bold text-ink">Delete {name}?</h2>
          <p className="mt-2 text-muted">
            This category has no services, so nothing else is affected. This cannot be undone.
          </p>

          {error ? (
            <div className="mt-4">
              <Notice>{error}</Notice>
            </div>
          ) : null}

          <div className="mt-6 flex justify-end gap-3">
            <Button variant="ghost" onClick={() => setOpen(false)} disabled={pending}>
              Cancel
            </Button>
            <Button variant="danger" onClick={confirm} disabled={pending}>
              {pending ? <LoaderCircle className="size-4 animate-spin" aria-hidden /> : null}
              Delete category
            </Button>
          </div>
        </div>
      </Dialog>
    </>
  );
}