"use client";

import { type RefObject, useId, useRef, useState, useTransition } from "react";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import { createCategoryAction, renameCategoryAction } from "../actions/catalog.actions";
import { suggestAbbreviation } from "../schemas/catalog.schema";
import type { CatalogCategory } from "../types/catalog.types";

type FormProps = {
  category?: CatalogCategory;
  onSaved?: (name: string) => void;
  onClose: () => void;
  // Set while a write is in flight: the dialog must not be dismissed and lose its result.
  busyRef: RefObject<boolean>;
};

// Mounted on each open, so the inputs start from the current values.
function CategoryForm({ category, onSaved, onClose, busyRef }: FormProps) {
  const [name, setName] = useState(category?.name ?? "");
  // null until written by hand: meanwhile the letters follow the name.
  const [typedAbbreviation, setTypedAbbreviation] = useState<string | null>(category?.abbreviation ?? null);
  const abbreviation = typedAbbreviation ?? suggestAbbreviation(name);
  const [error, setError] = useState<{ field?: string; message: string }>();
  const [isPending, startTransition] = useTransition();
  const nameId = useId();
  const abbreviationId = useId();
  const errorId = useId();
  // Any other error is about the form as a whole and shows under the name.
  const errorField = error?.field === "abbreviation" ? "abbreviation" : "name";

  const invalid = (field: "name" | "abbreviation") =>
    error && errorField === field
      ? { "aria-invalid": error.field === field ? true : undefined, "aria-describedby": errorId }
      : {};
  const errorText = (field: "name" | "abbreviation") =>
    error && errorField === field ? (
      <p id={errorId} role="alert" className="text-sm text-destructive">
        {error.message}
      </p>
    ) : null;

  function submit() {
    setError(undefined);
    busyRef.current = true;
    startTransition(async () => {
      const result = category
        ? await renameCategoryAction({ id: category.id, data: { name, abbreviation } })
        : await createCategoryAction({ name, abbreviation });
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
          onChange={(event) => setName(event.target.value)}
          {...invalid("name")}
        />
        {errorText("name")}
      </div>
      <div className="grid gap-1.5">
        <Label htmlFor={abbreviationId}>Abreviatura</Label>
        <Input
          id={abbreviationId}
          className="h-11"
          value={abbreviation}
          maxLength={3}
          onChange={(event) => setTypedAbbreviation(event.target.value)}
          {...invalid("abbreviation")}
        />
        {errorText("abbreviation")}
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
