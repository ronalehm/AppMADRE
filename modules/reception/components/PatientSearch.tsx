"use client";

import { useId, useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { Client, Patient } from "@/modules/reception/types/reception.types";
import { searchPatients } from "@/modules/reception/utils/searchPatients";

type PatientSearchProps = { patients: Patient[]; clients: Client[] };

export function PatientSearch({ patients, clients }: PatientSearchProps) {
  const inputId = useId();
  const [query, setQuery] = useState("");
  const matches = searchPatients(query, patients, clients);
  const hasNoMatch = query.trim() !== "" && matches.length === 0;

  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor={inputId}>Buscar por nombre, DNI o CE</Label>
      <Input
        id={inputId}
        type="search"
        autoComplete="off"
        className="h-11"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
      />
      <p role="status" className="text-sm text-muted-foreground">
        {hasNoMatch ? "No encontramos a nadie con ese nombre o documento" : ""}
      </p>
      {matches.length > 0 && (
        <ul className="flex flex-col gap-2">
          {matches.map(({ patient, client }) => (
            <li key={patient.id}>
              <Card size="sm">
                <CardContent className="flex flex-col gap-2 break-words">
                  <div>
                    <p className="font-medium">{patient.fullName}</p>
                    <p className="text-muted-foreground">
                      {patient.docType} {patient.docNumber}
                    </p>
                  </div>
                  <div role="group" aria-label="Cliente que paga">
                    <p className="text-muted-foreground">Cliente que paga</p>
                    <p>{client.fullName}</p>
                    {client.fullName === patient.fullName && <p>Es la misma persona que el paciente</p>}
                    <p>Teléfono del cliente: {client.phone}</p>
                  </div>
                </CardContent>
              </Card>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
