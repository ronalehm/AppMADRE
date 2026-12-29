"use client";

import { Check } from "lucide-react";
import { useId, useState, useTransition } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";

import { setServiceActiveAction } from "../actions/catalog.actions";
import type { CatalogCategory, CatalogService, ManagedService } from "../types/catalog.types";
import { filterServices, formatSoles, PACKAGE_SIZES, packageTotalCents } from "../utils/catalogRules";
import { CatalogHistorySheet, type HistoryTarget } from "./CatalogHistorySheet";
import { CategoryFormDialog } from "./CategoryFormDialog";
import { ServiceFormDialog } from "./ServiceFormDialog";

// Row controls, present only for those who administer the catalog.
type RowActions = {
  pending: boolean;
  edit: (service: CatalogService) => void;
  toggle: (service: CatalogService) => void;
  history: (service: CatalogService) => void;
};

const isInactive = (service: CatalogService) => "active" in service && service.active === false;

function ActionsCell({ service, actions }: { service: CatalogService; actions: RowActions }) {
  return (
    <TableCell>
      <div className="flex justify-end gap-2">
        <Button
          variant="outline"
          className="h-11"
          aria-label={`Editar ${service.name}`}
          onClick={() => actions.edit(service)}
        >
          Editar
        </Button>
        <Button
          variant="ghost"
          className="h-11"
          aria-label={`${isInactive(service) ? "Activar" : "Desactivar"} ${service.name}`}
          disabled={actions.pending}
          onClick={() => actions.toggle(service)}
        >
          {isInactive(service) ? "Activar" : "Desactivar"}
        </Button>
        <Button
          variant="ghost"
          className="h-11"
          aria-label={`Historial de ${service.name}`}
          onClick={() => actions.history(service)}
        >
          Historial
        </Button>
      </div>
    </TableCell>
  );
}

function ServiceName({ service }: { service: CatalogService }) {
  return (
    <TableCell className="whitespace-normal">
      <span className="block font-medium">{service.name}</span>
      <span className="block text-xs text-muted-foreground">{service.code}</span>
      {isInactive(service) && <Badge variant="outline">Desactivado</Badge>}
    </TableCell>
  );
}

type TableProps = { category: string; services: CatalogService[]; actions?: RowActions };

function PerSessionTable({ category, services, actions }: TableProps) {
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
          {actions && <TableHead className="text-right">Acciones</TableHead>}
        </TableRow>
      </TableHeader>
      <TableBody>
        {services.map((service) => (
          <TableRow key={service.id}>
            <ServiceName service={service} />
            <TableCell className="text-right tabular-nums">{formatSoles(service.priceCents)}</TableCell>
            {PACKAGE_SIZES.map((sessions) => (
              <TableCell key={sessions} className="text-right tabular-nums">
                {formatSoles(packageTotalCents(service.priceCents, sessions))}
              </TableCell>
            ))}
            {actions && <ActionsCell service={service} actions={actions} />}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

function FixedTotalTable({ category, services, actions }: TableProps) {
  return (
    <Table aria-label={category}>
      <TableHeader>
        <TableRow>
          <TableHead>Servicio</TableHead>
          <TableHead className="text-right">Precio total</TableHead>
          <TableHead>Incluye</TableHead>
          {actions && <TableHead className="text-right">Acciones</TableHead>}
        </TableRow>
      </TableHeader>
      <TableBody>
        {services.map((service) => (
          <TableRow key={service.id}>
            <ServiceName service={service} />
            <TableCell className="text-right tabular-nums">{formatSoles(service.priceCents)}</TableCell>
            <TableCell className="whitespace-normal">{service.scope}</TableCell>
            {actions && <ActionsCell service={service} actions={actions} />}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

function CategoryCard({
  category,
  code,
  services,
  actions,
  onRename,
  onHistory,
}: TableProps & { code?: string; onRename?: () => void; onHistory?: () => void }) {
  // The columns depend on how a service is charged, never on the category name.
  const perSession = services.filter(({ billing }) => billing === "per_session");
  const fixedTotal = services.filter(({ billing }) => billing === "fixed_total");

  return (
    <Card>
      <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
        <CardTitle className="flex flex-wrap items-baseline gap-2">
          <h2>{category}</h2>
          <span className="text-xs font-normal text-muted-foreground">{code}</span>
        </CardTitle>
        <div className="flex flex-wrap gap-2">
          {onRename && (
            <Button variant="outline" className="h-11" aria-label={`Renombrar categoría ${category}`} onClick={onRename}>
              Renombrar categoría
            </Button>
          )}
          {onHistory && (
            <Button variant="ghost" className="h-11" aria-label={`Historial de la categoría ${category}`} onClick={onHistory}>
              Historial
            </Button>
          )}
        </div>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {services.length === 0 && <p>Esta categoría todavía no tiene servicios.</p>}
        {perSession.length > 0 && <PerSessionTable category={category} services={perSession} actions={actions} />}
        {fixedTotal.length > 0 && <FixedTotalTable category={category} services={fixedTotal} actions={actions} />}
      </CardContent>
    </Card>
  );
}

// With `categories` the view administers: the services then include the deactivated ones.
type CatalogViewProps =
  | { services: CatalogService[]; categories?: undefined }
  | { services: ManagedService[]; categories: CatalogCategory[] };

export function CatalogView(props: CatalogViewProps) {
  const { services } = props;
  const managed = props.categories ? { services: props.services, categories: props.categories } : null;
  const searchId = useId();
  const [query, setQuery] = useState("");
  const [chosen, setChosen] = useState<string>();
  // The record stays while its dialog animates out, so the title does not flip to "new".
  const [serviceForm, setServiceForm] = useState<{ open: boolean; record?: ManagedService }>({ open: false });
  const [categoryForm, setCategoryForm] = useState<{ open: boolean; record?: CatalogCategory }>({ open: false });
  const [history, setHistory] = useState<{ open: boolean; target?: HistoryTarget }>({ open: false });
  const [toggleError, setToggleError] = useState<string>();
  const [isPending, startTransition] = useTransition();
  const searching = query.trim() !== "";
  const visible = filterServices(services, query);
  const categories = managed
    ? managed.categories.map(({ name }) => name)
    : [...new Set(services.map(({ category }) => category))];
  // The chosen name disappears when its category is renamed.
  const selected = chosen && categories.includes(chosen) ? chosen : categories[0];
  // One category at a time; a search looks in all of them.
  const shown = searching ? [...new Set(visible.map(({ category }) => category))] : selected ? [selected] : [];
  const selectedId = managed?.categories.find(({ name }) => name === selected)?.id;

  const byId = (id: number) => managed?.services.find((service) => service.id === id);
  const actions: RowActions | undefined = managed
    ? {
        pending: isPending,
        edit: ({ id }) => {
          setToggleError(undefined);
          setServiceForm({ open: true, record: byId(id) });
        },
        toggle: ({ id }) => {
          const service = byId(id);
          if (!service) return;
          setToggleError(undefined);
          startTransition(async () => {
            const result = await setServiceActiveAction({ id: service.id, active: !service.active });
            if (!result.ok) setToggleError(`${service.name}: ${result.error}`);
          });
        },
        history: ({ id, name }) => setHistory({ open: true, target: { entity: "service", id, name } }),
      }
    : undefined;

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <h1 className="text-page-title">Servicios</h1>
      <p className="text-muted-foreground">
        {managed ? "Precios del centro." : "Precios del centro. Solo consulta."}
      </p>
      {managed && (
        <div className="flex flex-wrap gap-2">
          <Button className="h-11" disabled={selectedId === undefined} onClick={() => setServiceForm({ open: true })}>
            Nuevo servicio
          </Button>
          <Button variant="outline" className="h-11" onClick={() => setCategoryForm({ open: true })}>
            Nueva categoría
          </Button>
        </div>
      )}
      {toggleError && (
        <p role="alert" className="text-destructive">
          {toggleError}
        </p>
      )}
      {categories.length === 0 ? (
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
              onChange={(event) => {
                setToggleError(undefined);
                setQuery(event.target.value);
              }}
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
                if (!value[0]) return;
                setToggleError(undefined);
                setChosen(value[0]);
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
          {shown.map((category) => {
            const record = managed?.categories.find(({ name }) => name === category);
            const inCategory = visible.filter((service) => service.category === category);
            return (
              <CategoryCard
                key={category}
                category={category}
                // Readers get the code with each service; an empty category only has its record.
                code={record?.code ?? inCategory[0]?.categoryCode}
                services={inCategory}
                actions={actions}
                onRename={record && (() => setCategoryForm({ open: true, record }))}
                onHistory={
                  record &&
                  (() => setHistory({ open: true, target: { entity: "category", id: record.id, name: record.name } }))
                }
              />
            );
          })}
        </>
      )}
      {managed && selectedId !== undefined && (
        <ServiceFormDialog
          open={serviceForm.open}
          onOpenChange={(open) => setServiceForm((current) => ({ ...current, open }))}
          categories={managed.categories}
          defaultCategoryId={selectedId}
          service={serviceForm.record}
        />
      )}
      {managed && (
        <CategoryFormDialog
          open={categoryForm.open}
          onOpenChange={(open) => setCategoryForm((current) => ({ ...current, open }))}
          category={categoryForm.record}
          onSaved={setChosen}
        />
      )}
      {managed && (
        <CatalogHistorySheet
          open={history.open}
          onOpenChange={(open) => setHistory((current) => ({ ...current, open }))}
          target={history.target}
        />
      )}
    </div>
  );
}
