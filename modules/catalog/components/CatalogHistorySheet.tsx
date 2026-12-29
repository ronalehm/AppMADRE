"use client";

import { X } from "lucide-react";
import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { Sheet, SheetClose, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";

import { getCatalogHistoryAction, type CatalogHistoryResult } from "../actions/catalog.actions";
import type { CatalogChange, CatalogEntity } from "../types/catalog.types";

export type HistoryTarget = { entity: CatalogEntity; id: number; name: string };

const ACTION_WORDS: Record<CatalogChange["action"], string> = {
  create: "Creó",
  update: "Editó",
  activate: "Activó",
  deactivate: "Desactivó",
};

const LIMA_DATE = new Intl.DateTimeFormat("es-PE", {
  timeZone: "America/Lima",
  dateStyle: "medium",
  timeStyle: "short",
});

const LOAD_ERROR = "No se pudo cargar el historial. Ciérralo e inténtalo de nuevo.";

// Mounted on each open (the popup unmounts when closed), so the history is asked for every time.
function HistoryBody({ entity, id }: Pick<HistoryTarget, "entity" | "id">) {
  const [result, setResult] = useState<CatalogHistoryResult>();

  useEffect(() => {
    let active = true;
    getCatalogHistoryAction({ entity, id }).then(
      (loaded) => active && setResult(loaded),
      () => active && setResult({ ok: false, error: LOAD_ERROR }),
    );
    return () => {
      active = false;
    };
  }, [entity, id]);

  if (!result) return <Skeleton className="h-24 w-full" aria-label="Cargando" />;
  if (!result.ok) {
    return (
      <p role="alert" className="text-destructive">
        {result.error}
      </p>
    );
  }
  if (result.changes.length === 0) return <p>Todavía no hay cambios registrados.</p>;

  return (
    <ol className="flex flex-col gap-4">
      {result.changes.map((change) => (
        <li key={change.id}>
          <article className="flex flex-col gap-2 border-b pb-4">
            <p className="flex flex-wrap gap-x-2">
              <span className="font-semibold">{ACTION_WORDS[change.action]}</span>
              <span className="break-words">{change.actor}</span>
              <time dateTime={change.at} className="text-muted-foreground">
                {LIMA_DATE.format(new Date(change.at))}
              </time>
            </p>
            {change.action === "update" && change.fields.length === 0 && <p>Sin cambios en los datos.</p>}
            <dl className="flex flex-col gap-2">
              {change.fields.map(({ label, before, after }) => (
                <div key={label}>
                  <dt className="text-xs text-muted-foreground">{label}</dt>
                  <dd className="break-words">Antes: {before ?? "—"}</dd>
                  <dd className="break-words">Ahora: {after ?? "—"}</dd>
                </div>
              ))}
            </dl>
          </article>
        </li>
      ))}
    </ol>
  );
}

export function CatalogHistorySheet({
  open,
  onOpenChange,
  target,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  // Kept while the panel animates out, so its title does not empty.
  target?: HistoryTarget;
}) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent showCloseButton={false} className="gap-0 data-[side=right]:w-full data-[side=right]:sm:max-w-105">
        <SheetHeader className="flex-row items-center justify-between gap-2 border-b px-5 py-3">
          <SheetTitle>Historial de {target?.name}</SheetTitle>
          <SheetClose render={<Button variant="ghost" className="size-11 shrink-0" aria-label="Cerrar" />}>
            <X />
          </SheetClose>
        </SheetHeader>
        <div className="flex-1 overflow-y-auto px-5 py-4">
          {target && <HistoryBody key={`${target.entity}-${target.id}`} entity={target.entity} id={target.id} />}
        </div>
      </SheetContent>
    </Sheet>
  );
}
