"use client";

import { type RefObject, useId, useRef, useState, useTransition } from "react";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

import { createServiceAction, updateServiceAction } from "../actions/catalog.actions";
import { suggestAbbreviation } from "../schemas/catalog.schema";
import type { CatalogCategory, CatalogService, ManagedService } from "../types/catalog.types";
import { formatSoles } from "../utils/catalogRules";

const BILLING_ITEMS = { per_session: "Por sesión", fixed_total: "Precio total" };
const BAD_PRICE = "Escribe un precio válido, por ejemplo 45.50.";

// "45", "45.5" or "45,50" to cents; anything else is not a price.
function toCents(value: string): number | null {
  const text = value.trim().replace(",", ".");
  if (!/^\d+(\.\d{1,2})?$/.test(text)) return null;
  const cents = Math.round(Number(text) * 100);
  return cents > 0 ? cents : null;
}

type FormProps = {
  categories: CatalogCategory[];
  defaultCategoryId: number;
  service?: ManagedService;
  onClose: () => void;
  // Set while a write is in flight: the dialog must not be dismissed and lose its result.
  busyRef: RefObject<boolean>;
};

// Mounted on each open, so the inputs start from the current values.
function ServiceForm({ categories, defaultCategoryId, service, onClose, busyRef }: FormProps) {
  const [name, setName] = useState(service?.name ?? "");
  const [categoryId, setCategoryId] = useState(service?.categoryId ?? defaultCategoryId);
  // null until written by hand: meanwhile the letters follow the category and the name.
  // An existing service keeps its own, even when moved or renamed.
  const [typedAbbreviation, setTypedAbbreviation] = useState<string | null>(service?.abbreviation ?? null);
  const [billing, setBilling] = useState<CatalogService["billing"]>(service?.billing ?? "per_session");
  const [price, setPrice] = useState(service ? (service.priceCents / 100).toFixed(2) : "");
  const [scope, setScope] = useState(service?.scope ?? "");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [confirming, setConfirming] = useState(false);
  const [isPending, startTransition] = useTransition();
  const nameId = useId();
  const categoryFieldId = useId();
  const abbreviationId = useId();
  const billingId = useId();
  const priceId = useId();
  const scopeId = useId();
  const errorId = useId();

  const categoryLetters = categories.find(({ id }) => id === categoryId)?.abbreviation ?? "";
  const abbreviation = typedAbbreviation ?? (name.trim() ? categoryLetters + suggestAbbreviation(name) : "");
  const categoryItems = Object.fromEntries(categories.map((item) => [String(item.id), item.name]));

  const invalid = (field: string) =>
    errors[field] ? { "aria-invalid": true as const, "aria-describedby": `${errorId}-${field}` } : {};
  const errorText = (field: string) =>
    errors[field] ? (
      <p id={`${errorId}-${field}`} className="text-sm text-destructive" role="alert">
        {errors[field]}
      </p>
    ) : null;

  function submit() {
    const priceCents = toCents(price);
    if (priceCents === null) {
      setErrors({ priceCents: BAD_PRICE });
      return;
    }
    // A new price is money: show both amounts before writing it.
    if (service && priceCents !== service.priceCents && !confirming) {
      setErrors({});
      setConfirming(true);
      return;
    }

    const data = { name, categoryId, abbreviation, priceCents, scope: scope || null };
    setErrors({});
    busyRef.current = true;
    startTransition(async () => {
      const result = service
        ? await updateServiceAction({ id: service.id, data })
        : await createServiceAction({ ...data, billing });
      busyRef.current = false;
      if (result.ok) {
        onClose();
        return;
      }
      setConfirming(false);
      setErrors({ [result.field ?? "form"]: result.error });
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
        <DialogTitle>{service ? "Editar servicio" : "Nuevo servicio"}</DialogTitle>
      </DialogHeader>

      {confirming && service ? (
        <div className="grid gap-1 text-base">
          <p>Vas a cambiar el precio de «{service.name}».</p>
          <p>Antes: {formatSoles(service.priceCents)}</p>
          <p className="font-semibold">Ahora: {formatSoles(toCents(price) ?? 0)}</p>
        </div>
      ) : (
        <>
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
            <Label htmlFor={categoryFieldId}>Categoría</Label>
            <Select
              id={categoryFieldId}
              items={categoryItems}
              value={String(categoryId)}
              onValueChange={(value) => value && setCategoryId(Number(value))}
            >
              <SelectTrigger className="w-full data-[size=default]:h-11" {...invalid("categoryId")}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {categories.map((item) => (
                  <SelectItem key={item.id} value={String(item.id)}>
                    {item.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {errorText("categoryId")}
          </div>
          {service ? null : (
            <div className="grid gap-1.5">
              <Label htmlFor={billingId}>Cómo se cobra</Label>
              <Select
                id={billingId}
                items={BILLING_ITEMS}
                value={billing}
                onValueChange={(value) => value && setBilling(value as CatalogService["billing"])}
              >
                <SelectTrigger className="w-full data-[size=default]:h-11">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="per_session">{BILLING_ITEMS.per_session}</SelectItem>
                  <SelectItem value="fixed_total">{BILLING_ITEMS.fixed_total}</SelectItem>
                </SelectContent>
              </Select>
            </div>
          )}
          <div className="grid gap-1.5">
            <Label htmlFor={priceId}>Precio (S/)</Label>
            <Input
              id={priceId}
              className="h-11"
              inputMode="decimal"
              value={price}
              onChange={(event) => setPrice(event.target.value)}
              {...invalid("priceCents")}
            />
            {errorText("priceCents")}
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor={scopeId}>Incluye (opcional)</Label>
            <Input
              id={scopeId}
              className="h-11"
              value={scope}
              maxLength={200}
              onChange={(event) => setScope(event.target.value)}
              {...invalid("scope")}
            />
            {errorText("scope")}
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor={abbreviationId}>Abreviatura</Label>
            <Input
              id={abbreviationId}
              className="h-11"
              value={abbreviation}
              maxLength={6}
              onChange={(event) => setTypedAbbreviation(event.target.value)}
              {...invalid("abbreviation")}
            />
            {errorText("abbreviation")}
          </div>
        </>
      )}

      {errors.form ? (
        <p role="alert" className="text-sm text-destructive">
          {errors.form}
        </p>
      ) : null}

      <DialogFooter>
        <Button
          type="button"
          variant="outline"
          className="h-11"
          disabled={isPending}
          onClick={confirming ? () => setConfirming(false) : onClose}
        >
          {confirming ? "Volver" : "Cancelar"}
        </Button>
        <Button
          type="submit"
          className="h-11"
          disabled={isPending}
          // The second click of a double click lands here before anyone reads the prices.
          onClick={(event) => confirming && event.detail > 1 && event.preventDefault()}
        >
          {confirming ? "Confirmar cambio" : "Guardar"}
        </Button>
      </DialogFooter>
    </form>
  );
}

export function ServiceFormDialog({
  open,
  onOpenChange,
  ...formProps
}: Omit<FormProps, "onClose" | "busyRef"> & { open: boolean; onOpenChange: (open: boolean) => void }) {
  const busyRef = useRef(false);

  return (
    <Dialog open={open} onOpenChange={(next) => (next || !busyRef.current) && onOpenChange(next)}>
      <DialogContent showCloseButton={false} className="max-h-[90dvh] overflow-y-auto sm:max-w-md">
        <ServiceForm {...formProps} onClose={() => onOpenChange(false)} busyRef={busyRef} />
      </DialogContent>
    </Dialog>
  );
}
