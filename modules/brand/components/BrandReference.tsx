import Image from "next/image";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";
import { ColorPalette } from "./ColorPalette";
import { TypeScale } from "./TypeScale";

// Rendered size keeps the 1692 × 572 viewBox ratio of the logo SVGs.
const LOGO = { light: "/brand/madre-logo.svg", dark: "/brand/madre-logo-dark.svg", width: 333, height: 113 };
const MARK_SRC = "/brand/madre-mark.svg";
const MARK_SIZES = [24, 28, 32] as const;

const SERVICE_ITEMS: Record<string, string> = {
  initial: "Evaluación inicial",
  individual: "Terapia individual",
  group: "Taller grupal",
};

// Fictitious, non-personal sample rows.
const SAMPLE_ROWS = [
  { service: "Evaluación inicial", duration: "50 min", status: "active" },
  { service: "Terapia individual", duration: "50 min", status: "active" },
  { service: "Terapia de pareja", duration: "80 min", status: "draft" },
  { service: "Taller grupal", duration: "90 min", status: "paused" },
] as const;

const STATUS_BADGES = {
  active: { label: "Activo", variant: "secondary", className: "bg-success-soft text-success" },
  draft: { label: "Borrador", variant: "secondary", className: "bg-warning-soft text-warning" },
  paused: { label: "Pausado", variant: "outline", className: "" },
} as const;

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-title">{title}</h2>
      {children}
    </section>
  );
}

// Fixed panels, independent of the active theme (spec R6): the dark one applies the `.dark`
// tokens locally; the light one uses `bg-white`, the only exception to R1 allowed by the spec.
function LogoPanel({ tone, caption, children }: { tone: "light" | "dark"; caption: string; children: React.ReactNode }) {
  return (
    <figure className="flex flex-col gap-2">
      <div
        className={cn(
          "flex min-h-40 items-center justify-center gap-6 rounded-xl p-6 ring-1 ring-border",
          tone === "light" ? "bg-white" : "dark bg-background",
        )}
      >
        {children}
      </div>
      <figcaption className="text-note text-muted-foreground">{caption}</figcaption>
    </figure>
  );
}

function MarkSizes() {
  return (
    <>
      <Image src={MARK_SRC} alt="" width={96} height={96} />
      {MARK_SIZES.map((size) => (
        <Image key={size} src={MARK_SRC} alt="" width={size} height={size} />
      ))}
    </>
  );
}

function LogoSection() {
  return (
    <Section title="Logo">
      <div className="grid gap-4 lg:grid-cols-2">
        <LogoPanel tone="light" caption="Logo completo sobre fondo claro (madre-logo.svg)">
          <Image src={LOGO.light} alt="Centro Psicológico MADRE" width={LOGO.width} height={LOGO.height} className="h-auto w-full max-w-80" />
        </LogoPanel>
        <LogoPanel tone="dark" caption="Logo completo sobre fondo oscuro (madre-logo-dark.svg)">
          <Image src={LOGO.dark} alt="Centro Psicológico MADRE" width={LOGO.width} height={LOGO.height} className="h-auto w-full max-w-80" />
        </LogoPanel>
        <LogoPanel tone="light" caption="Isotipo sobre fondo claro: 96, 24, 28 y 32 px (madre-mark.svg)">
          <MarkSizes />
        </LogoPanel>
        <LogoPanel tone="dark" caption="Isotipo sobre fondo oscuro: 96, 24, 28 y 32 px (madre-mark.svg)">
          <MarkSizes />
        </LogoPanel>
      </div>
      <figure className="flex flex-col gap-2">
        <div className="flex min-h-32 items-center justify-center rounded-xl bg-background p-6 ring-1 ring-border">
          <Image src={LOGO.light} alt="Centro Psicológico MADRE" width={LOGO.width} height={LOGO.height} className="h-auto dark:hidden" />
          <Image src={LOGO.dark} alt="Centro Psicológico MADRE" width={LOGO.width} height={LOGO.height} className="hidden h-auto dark:block" />
        </div>
        <figcaption className="text-note text-muted-foreground">Logo según el tema activo</figcaption>
      </figure>
    </Section>
  );
}

function ButtonsSection() {
  return (
    <Section title="Botones">
      <div className="flex flex-wrap items-center gap-3">
        <Button type="button">Primario</Button>
        <Button type="button" variant="secondary">
          Secundario
        </Button>
        <Button type="button" variant="outline">
          Contorno
        </Button>
        <Button type="button" variant="destructive">
          Eliminar
        </Button>
        <Button type="button" disabled>
          Deshabilitado
        </Button>
      </div>
    </Section>
  );
}

function FormSection() {
  return (
    <Section title="Formulario">
      <div className="grid max-w-180 gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="brand-sample-name">Nombre del servicio</Label>
          <Input id="brand-sample-name" placeholder="Ej. Terapia individual" />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="brand-sample-service">Tipo de servicio</Label>
          <Select items={SERVICE_ITEMS} defaultValue="individual">
            <SelectTrigger id="brand-sample-service" className="h-9 w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {Object.entries(SERVICE_ITEMS).map(([value, label]) => (
                <SelectItem key={value} value={value}>
                  {label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="brand-sample-duration">Duración (min)</Label>
          <Input
            id="brand-sample-duration"
            defaultValue="0"
            aria-invalid
            aria-describedby="brand-sample-duration-error"
          />
          <p id="brand-sample-duration-error" className="text-label text-destructive">
            La duración debe ser mayor que cero.
          </p>
        </div>
      </div>
    </Section>
  );
}

function BadgesSection() {
  return (
    <Section title="Badges">
      <div className="flex flex-wrap items-center gap-2">
        <Badge>Predeterminado</Badge>
        <Badge variant="secondary">Secundario</Badge>
        <Badge variant="outline">Contorno</Badge>
        <Badge variant="destructive">Destructivo</Badge>
        <Badge variant="ghost">Fantasma</Badge>
        <Badge variant="link">Enlace</Badge>
        <Badge variant="secondary" className={STATUS_BADGES.active.className}>Activo</Badge>
        <Badge variant="secondary" className={STATUS_BADGES.draft.className}>Borrador</Badge>
      </div>
    </Section>
  );
}

function TableSection() {
  return (
    <Section title="Tabla">
      <Card>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Servicio</TableHead>
                <TableHead>Duración</TableHead>
                <TableHead>Estado</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {SAMPLE_ROWS.map((row) => {
                const status = STATUS_BADGES[row.status];
                return (
                  <TableRow key={row.service}>
                    <TableCell>{row.service}</TableCell>
                    <TableCell>{row.duration}</TableCell>
                    <TableCell>
                      <Badge variant={status.variant} className={status.className}>
                        {status.label}
                      </Badge>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </Section>
  );
}

function CardSection() {
  return (
    <Section title="Card">
      <Card className="max-w-110">
        <CardHeader>
          <CardTitle>Terapia individual</CardTitle>
          <CardDescription>Sesión de 50 minutos con un profesional del centro.</CardDescription>
        </CardHeader>
        <CardContent className="text-body text-muted-foreground">
          Disponible de lunes a viernes, en modalidad presencial o en línea.
        </CardContent>
        <CardFooter className="gap-2">
          <Button type="button">Reservar</Button>
          <Button type="button" variant="outline">
            Ver detalle
          </Button>
        </CardFooter>
      </Card>
    </Section>
  );
}

// Internal visual reference for approving the MADRE identity (brand spec, R6).
export function BrandReference() {
  return (
    <div className="flex w-full max-w-300 flex-col gap-8">
      <header className="flex flex-col gap-1">
        <h1 className="text-page-title">Identidad visual</h1>
        <p className="text-body text-muted-foreground">
          Referencia interna de la marca MADRE: logo, paleta, tipografía y componentes.
        </p>
      </header>
      <LogoSection />
      <Separator />
      <Section title="Paleta">
        <ColorPalette />
      </Section>
      <Separator />
      <Section title="Tipografía">
        <TypeScale />
      </Section>
      <Separator />
      <ButtonsSection />
      <FormSection />
      <BadgesSection />
      <TableSection />
      <CardSection />
    </div>
  );
}
