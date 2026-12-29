"use client";

import { type RefObject, useId, useRef, useState, useTransition } from "react";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import { createCategoryAction, renameCategoryAction } from "../actions/catalog.actions";
import type { CatalogCategory } from "../types/catalog.types";

type FormProps = {
  category?: CatalogCategory;
  onSaved?: (name: string) => void;
  onClose: () => void;
  // Set while a write is in flight: the dialog must not be dismissed and lose its result.
  busyRef: RefObject<boolean>;
};

// Mounted on each open, so the input starts from the current name.
function CategoryForm({ category, onSaved, onClose, busyRef }: FormProps) {
  const [name, setName] = useState(category?.name ?? "");
  const [error, setError] = useState<{ field?: string; message: string }>();
  const [isPending, startTransition] = useTransition();
  const nameId = useId();
  const errorId = useId();

  function submit() {
    setError(undefined);
    busyRef.current = true;
    startTransition(async () => {
      const result = category
        ? await renameCategoryAction({ id: category.id, data: { name } })
        : await createCategoryAction({ name });
      busyRef.current = false;
      if (!result.ok) {
        setError({ field: result.field, message: result.error });
        return;
      }
      onSaved?.(name.trim());
      onClose();
    });
  }

  return (
    <form
      noValidate
      className="grid gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
    >
      <DialogHeader>
        <DialogTitle>{category ? "Renombrar categoría" : "Nueva categoría"}</DialogTitle>
      </DialogHeader>
      <div className="grid gap-1.5">
        <Label htmlFor={nameId}>Nombre</Label>
        <Input
          id={nameId}
          className="h-11"
          value={name}
          maxLength={120}
          aria-invalid={error?.field === "name" ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          onChange={(event) => setName(event.target.value)}
        />
        {error ? (
          <p id={errorId} role="alert" className="text-sm text-destructive">
            {error.message}
          </p>
        ) : null}
      </div>
      <DialogFooter>
        <Button type="button" variant="outline" className="h-11" disabled={isPending} onClick={onClose}>
          Cancelar
        </Button>
        <Button type="submit" className="h-11" disabled={isPending}>
          Guardar
        </Button>
      </DialogFooter>
    </form>
  );
}

export function CategoryFormDialog({
  open,
  onOpenChange,
  ...formProps
}: Omit<FormProps, "onClose" | "busyRef"> & { open: boolean; onOpenChange: (open: boolean) => void }) {
  const busyRef = useRef(false);

  return (
    <Dialog open={open} onOpenChange={(next) => (next || !busyRef.current) && onOpenChange(next)}>
      <DialogContent showCloseButton={false}>
        <CategoryForm {...formProps} onClose={() => onOpenChange(false)} busyRef={busyRef} />
      </DialogContent>
    </Dialog>
  );
}
