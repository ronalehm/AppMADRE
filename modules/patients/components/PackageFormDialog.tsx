"use client";

import { type RefObject, useId, useRef, useState, useTransition } from "react";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";

import { createPackageAction, updatePackageAction } from "../actions/patients.actions";
import type { Failure, PackageBilling, SchedulePackage } from "../types/patients.types";
import { packageRequiresPayment } from "../utils/packageRules";

const GENERIC_ERROR = "No se pudo completar la acción. Inténtalo de nuevo.";
const BILLING_ITEMS: Record<PackageBilling, string> = { package: "Paquete de sesiones", per_session: "Por sesión" };

// Empty is "no value"; any other non-digit text becomes NaN so the server rejects it instead of erasing it.
function toCount(value: string): number | null {
  const text = value.trim();
  if (!text) return null;
  return /^\d+$/.test(text) ? Number(text) : Number.NaN;
}

// The rejection goes next to the field that solves it; anything else goes under the form.
function errorsOf({ reason, error, fieldErrors }: Failure): Record<string, string> {
  if (reason === "paymentRequired") return { paymentVerified: error };
  if (reason === "totalBelowSessions") return { totalSessions: error };
  return fieldErrors && Object.keys(fieldErrors).length > 0 ? { ...fieldErrors } : { form: error };
}

type FormProps = {
  patientId: string;
  // Absent when creating.
  schedulePackage?: SchedulePackage;
  // The write returns no package: the caller reloads the schedule.
  onSaved: () => void;
  onClose: () => void;
  // Set while a write is in flight: the dialog must not be dismissed and lose its result.
  busyRef: RefObject<boolean>;
};

// Mounted on each open, so the inputs start from the current values.
function PackageForm({ patientId, schedulePackage, onSaved, onClose, busyRef }: FormProps) {
  // Kept as opened: a reload underneath must not pair old inputs with a new version (RN-36).
  const [original] = useState(schedulePackage);
  const [billing, setBilling] = useState<PackageBilling>(original?.billing ?? "package");
  const [total, setTotal] = useState(String(original?.totalSessions ?? ""));
  const [frequency, setFrequency] = useState(String(original?.frequencyPerWeek ?? ""));
  const [paymentVerified, setPaymentVerified] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isPending, startTransition] = useTransition();
  const billingId = useId();
  const totalId = useId();
  const frequencyId = useId();
  const paymentId = useId();
  const errorId = useId();

  const totalSessions = billing === "package" ? toCount(total) : null;
  const needsPayment = packageRequiresPayment(original ?? null, { billing, totalSessions });

  const invalid = (field: string) =>
    errors[field] ? { "aria-invalid": true as const, "aria-describedby": `${errorId}-${field}` } : {};
  const errorText = (field: string) =>
    errors[field] ? (
      <p id={`${errorId}-${field}`} className="text-sm text-destructive" role="alert">
        {errors[field]}
      </p>
    ) : null;

  function submit() {
    const data = {
      billing,
      totalSessions,
      frequencyPerWeek: toCount(frequency),
      ...(needsPayment && { paymentVerified }),
    };
    setErrors({});
    busyRef.current = true;
    startTransition(async () => {
      const result = await (
        original
          ? updatePackageAction({ packageId: original.id, version: original.version, ...data })
          : createPackageAction({ patientId, ...data })
      ).catch((): Failure => ({ ok: false, error: GENERIC_ERROR }));
      busyRef.current = false;
      if (!result.ok) {
        setErrors(errorsOf(result));
        return;
      }
      onSaved();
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
        <DialogTitle>{original ? "Editar paquete" : "Nuevo paquete"}</DialogTitle>
      </DialogHeader>

      <div className="grid gap-1.5">
        <Label htmlFor={billingId}>Modalidad</Label>
        <Select
          id={billingId}
          items={BILLING_ITEMS}
          value={billing}
          onValueChange={(value) => value && setBilling(value as PackageBilling)}
        >
          <SelectTrigger className="w-full data-[size=default]:h-11" {...invalid("billing")}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="package">{BILLING_ITEMS.package}</SelectItem>
            <SelectItem value="per_session">{BILLING_ITEMS.per_session}</SelectItem>
          </SelectContent>
        </Select>
        {errorText("billing")}
      </div>
      {billing === "package" ? (
        <div className="grid gap-1.5">
          <Label htmlFor={totalId}>Total de sesiones</Label>
          <Input
            id={totalId}
            className="h-11"
            inputMode="numeric"
            value={total}
            onChange={(event) => setTotal(event.target.value)}
            {...invalid("totalSessions")}
          />
          {errorText("totalSessions")}
        </div>
      ) : null}
      <div className="grid gap-1.5">
        <Label htmlFor={frequencyId}>Frecuencia semanal (opcional)</Label>
        <Input
          id={frequencyId}
          className="h-11"
          inputMode="numeric"
          value={frequency}
          onChange={(event) => setFrequency(event.target.value)}
          {...invalid("frequencyPerWeek")}
        />
        {errorText("frequencyPerWeek")}
      </div>
      {needsPayment ? (
        <div className="grid gap-1.5">
          <div className="flex min-h-11 items-center gap-3">
            <Switch
              id={paymentId}
              checked={paymentVerified}
              onCheckedChange={setPaymentVerified}
              {...invalid("paymentVerified")}
            />
            <Label htmlFor={paymentId}>Pago verificado en recepción</Label>
          </div>
          {errorText("paymentVerified")}
        </div>
      ) : null}

      {errorText("form")}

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

export function PackageFormDialog({
  open,
  onOpenChange,
  ...formProps
}: Omit<FormProps, "onClose" | "busyRef"> & { open: boolean; onOpenChange: (open: boolean) => void }) {
  const busyRef = useRef(false);

  return (
    <Dialog open={open} onOpenChange={(next) => (next || !busyRef.current) && onOpenChange(next)}>
      <DialogContent showCloseButton={false} className="max-h-[90dvh] overflow-y-auto sm:max-w-md">
        <PackageForm {...formProps} onClose={() => onOpenChange(false)} busyRef={busyRef} />
      </DialogContent>
    </Dialog>
  );
}
