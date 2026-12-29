import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetClose, SheetContent, SheetFooter, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import type { Patient } from "../types/patients.types";
import { PatientSummary } from "./PatientSummary";

// UI-10: read only. It shows the row it is given, so nothing about the patient goes to the URL (RN-11).
export function PatientDetailSheet({
  open,
  onOpenChange,
  patient,
  finalFocus,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  patient: Patient | null;
  finalFocus: () => HTMLElement | null;
}) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        showCloseButton={false}
        finalFocus={finalFocus}
        className="gap-0 shadow-sheet data-[side=right]:w-full data-[side=right]:sm:max-w-105"
      >
        <SheetHeader className="flex-row items-center justify-between border-b px-5 py-3">
          <SheetTitle className="text-[17px] leading-[22px] font-semibold">Ficha de paciente</SheetTitle>
          <SheetClose render={<Button variant="ghost" size="icon-sm" aria-label="Cerrar" />}>
            <X />
          </SheetClose>
        </SheetHeader>

        <div className="flex-1 overflow-y-auto px-5 py-6">
          {patient ? <PatientSummary patient={patient} /> : null}
        </div>

        <SheetFooter className="flex-row justify-end border-t px-5 py-3">
          <SheetClose render={<Button variant="secondary" />}>Cerrar</SheetClose>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
