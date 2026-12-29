"use client";

import { Check } from "lucide-react";
import { useId, useState } from "react";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";

import type { CatalogService } from "../types/catalog.types";
import { filterServices, formatSoles, PACKAGE_SIZES, packageTotalCents } from "../utils/catalogRules";

function ServiceName({ service }: { service: CatalogService }) {
  return (
    <TableCell className="whitespace-normal">
      <span className="block font-medium">{service.name}</span>
      <span className="block text-xs text-muted-foreground">{service.code}</span>
    </TableCell>
  );
}

function PerSessionTable({ category, services }: { category: string; services: CatalogService[] }) {
  return (
    <Table aria-label={category}>
      <TableHeader>
        <TableRow>
          <TableHead>Servicio</TableHead>
          <TableHead className="text-right">1 sesión</TableHead>
          {PACKAGE_SIZES.map((sessions) => (
            <TableHead key={sessions} className="text-right">
              {sessions} sesiones
            </TableHead>
          ))}
        </TableRow>
      </TableHeader>
      <TableBody>
        {services.map((service) => (
          <TableRow key={service.code}>
            <ServiceName service={service} />
            <TableCell className="text-right tabular-nums">{formatSoles(service.priceCents)}</TableCell>
            {PACKAGE_SIZES.map((sessions) => (
              <TableCell key={sessions} className="text-right tabular-nums">
                {formatSoles(packageTotalCents(service.priceCents, sessions))}
              </TableCell>
            ))}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

function FixedTotalTable({ category, services }: { category: string; services: CatalogService[] }) {
  return (
    <Table aria-label={category}>
      <TableHeader>
        <TableRow>
          <TableHead>Servicio</TableHead>
          <TableHead className="text-right">Precio total</TableHead>
          <TableHead>Incluye</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {services.map((service) => (
          <TableRow key={service.code}>
            <ServiceName service={service} />
            <TableCell className="text-right tabular-nums">{formatSoles(service.priceCents)}</TableCell>
            <TableCell className="whitespace-normal">{service.scope}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

function CategoryCard({ category, services }: { category: string; services: CatalogService[] }) {
  // The columns depend on how a service is charged, never on the category name.
  const perSession = services.filter(({ billing }) => billing === "per_session");
  const fixedTotal = services.filter(({ billing }) => billing === "fixed_total");

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2>{category}</h2>
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {perSession.length > 0 && <PerSessionTable category={category} services={perSession} />}
        {fixedTotal.length > 0 && <FixedTotalTable category={category} services={fixedTotal} />}
      </CardContent>
    </Card>
  );
}

export function CatalogView({ services }: { services: CatalogService[] }) {
  const searchId = useId();
  const [query, setQuery] = useState("");
  const [chosen, setChosen] = useState<string>();
  const searching = query.trim() !== "";
  const visible = filterServices(services, query);
  const categories = [...new Set(services.map(({ category }) => category))];
  const selected = chosen ?? categories[0];
  // One category at a time; a search looks in all of them.
  const shown = searching ? [...new Set(visible.map(({ category }) => category))] : [selected];

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <h1 className="text-page-title">Servicios</h1>
      <p className="text-muted-foreground">Precios del centro. Solo consulta.</p>
      {services.length === 0 ? (
        <p>Todavía no hay servicios cargados.</p>
      ) : (
        <>
          <div className="flex flex-col gap-2">
            <Label htmlFor={searchId}>Buscar servicio</Label>
            <Input
              id={searchId}
              type="search"
              className="h-11 sm:max-w-md"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          </div>
          {!searching && (
            <ToggleGroup
              aria-label="Categoría"
              variant="outline"
              className="w-full flex-wrap"
              value={[selected]}
              onValueChange={(value: string[]) => {
                // Pressing the marked category again must not unmark it.
                if (value[0]) setChosen(value[0]);
              }}
            >
              {categories.map((category) => (
                <ToggleGroupItem
                  key={category}
                  value={category}
                  className="h-11 px-4 aria-pressed:border-foreground aria-pressed:font-semibold"
                >
                  {selected === category && <Check aria-hidden />}
                  {category}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
          )}
          <p className="text-sm text-muted-foreground">
            Precios de paquete regular. Incluyen IGV. Las ofertas no están incluidas.
          </p>
          {shown.length === 0 && <p role="status">No hay servicios con ese nombre.</p>}
          {shown.map((category) => (
            <CategoryCard
              key={category}
              category={category}
              services={visible.filter((service) => service.category === category)}
            />
          ))}
        </>
      )}
    </div>
  );
}
