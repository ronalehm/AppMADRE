"use client";

import { useState } from "react";
import {
  Combobox,
  ComboboxCollection,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxGroup,
  ComboboxInput,
  ComboboxItem,
  ComboboxLabel,
  ComboboxList,
} from "@/components/ui/combobox";
import { type CatalogService, filterServices } from "@/modules/catalog";
import type { AdmissionService } from "../types/admissions.types";

// A row of `listAdmissionCatalog()`.
export type AdmissionCatalogService = CatalogService & Pick<AdmissionService, "admissionRoute" | "participants">;

type Group = { value: string; items: AdmissionCatalogService[] };

const labelOf = ({ code, name }: AdmissionCatalogService) => `${code} · ${name}`;

// Keeps the catalog order of categories and services.
function byCategory(services: AdmissionCatalogService[]): Group[] {
  const groups = new Map<string, AdmissionCatalogService[]>();
  for (const service of services) groups.set(service.category, [...(groups.get(service.category) ?? []), service]);
  return Array.from(groups, ([value, items]) => ({ value, items }));
}

type ServiceSearchProps = {
  id: string;
  services: AdmissionCatalogService[];
  value: AdmissionCatalogService | null;
  onValueChange: (service: AdmissionCatalogService | null) => void;
  errorId?: string;
  autoFocus?: boolean;
};

// One field to find a service by name, category or code. It needs an external <label htmlFor={id}>.
export function ServiceSearch({ id, services, value, onValueChange, errorId, autoFocus }: ServiceSearchProps) {
  const [text, setText] = useState(value ? labelOf(value) : "");
  // The label of the chosen service is not a search: opening the list again shows everything.
  const query = value && text === labelOf(value) ? "" : text;
  const matches = new Set<CatalogService>(filterServices(services, query));
  // The closed field only shows code and name.
  const categoryId = value ? `${id}-category` : undefined;

  return (
    <Combobox
      items={byCategory(services)}
      filteredItems={byCategory(services.filter((service) => matches.has(service)))}
      value={value}
      onValueChange={onValueChange}
      inputValue={text}
      onInputValueChange={setText}
      itemToStringLabel={labelOf}
      autoHighlight
    >
      <ComboboxInput
        id={id}
        className="h-9 w-full"
        placeholder="Nombre, categoría o código"
        autoComplete="off"
        autoFocus={autoFocus}
        aria-invalid={errorId ? true : undefined}
        aria-describedby={[categoryId, errorId].filter(Boolean).join(" ") || undefined}
      />
      {value ? (
        <p id={categoryId} className="text-[13px] text-muted-foreground">
          Categoría: {value.category}
        </p>
      ) : null}
      <ComboboxContent>
        <ComboboxEmpty>No hay servicios con ese texto</ComboboxEmpty>
        <ComboboxList>
          {(group: Group) => (
            <ComboboxGroup key={group.value} items={group.items}>
              <ComboboxLabel>{group.value}</ComboboxLabel>
              <ComboboxCollection>
                {(service: AdmissionCatalogService) => (
                  <ComboboxItem
                    key={service.id}
                    value={service}
                    disabled={service.participants !== "single"}
                    className="min-h-9"
                  >
                    <span className="min-w-0 flex-1">{labelOf(service)}</span>
                    {service.participants === "single" ? null : (
                      <span className="text-xs text-muted-foreground">Disponible más adelante</span>
                    )}
                  </ComboboxItem>
                )}
              </ComboboxCollection>
            </ComboboxGroup>
          )}
        </ComboboxList>
      </ComboboxContent>
    </Combobox>
  );
}
