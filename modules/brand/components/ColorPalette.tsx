import { cn } from "@/lib/utils";

type Swatch = {
  token: string;
  swatchClassName: string;
  light: string;
  dark: string;
  contrast: string;
};

// HEX values appear here only as visible text labels (brand spec, CA-03).
// Contrast ratios come from the spec's WCAG table ("Asignación a tokens").
const BRAND_SWATCHES: Swatch[] = [
  {
    token: "primary",
    swatchClassName: "bg-primary",
    light: "#21366D",
    dark: "#8AA0DB",
    contrast: "11.58:1 sobre blanco · 6.59:1 sobre #1C1C1E",
  },
  {
    token: "primary-foreground",
    swatchClassName: "bg-primary-foreground",
    light: "#FFFFFF",
    dark: "#1C1C1E",
    contrast: "11.58:1 sobre primary (claro) · 6.59:1 (oscuro)",
  },
  {
    token: "primary-soft",
    swatchClassName: "bg-primary-soft",
    light: "#21366D al 10 %",
    dark: "#8AA0DB al 20 %",
    contrast: "Texto primario encima: 9.71:1 (claro) · 4.66:1 (oscuro)",
  },
  {
    token: "brand-pink",
    swatchClassName: "bg-brand-pink",
    light: "#E43870",
    dark: "#E43870",
    contrast: "4.12:1 sobre blanco · 4.13:1 sobre #1C1C1E · solo gráfico, no texto",
  },
  {
    token: "brand-teal",
    swatchClassName: "bg-brand-teal",
    light: "#67C1C1",
    dark: "#67C1C1",
    contrast: "2.11:1 sobre blanco · 8.08:1 sobre #1C1C1E · decorativo en claro",
  },
];

const NEUTRAL_SWATCHES: Swatch[] = [
  {
    token: "background",
    swatchClassName: "bg-background",
    light: "#FFFFFF",
    dark: "#1C1C1E",
    contrast: "Fondo de página",
  },
  {
    token: "foreground",
    swatchClassName: "bg-foreground",
    light: "#1D1D1F",
    dark: "#F5F5F7",
    contrast: "16.83:1 sobre background (claro) · 15.63:1 (oscuro)",
  },
  {
    token: "muted",
    swatchClassName: "bg-muted",
    light: "#F5F5F7",
    dark: "#121214",
    contrast: "Superficie secundaria",
  },
  {
    token: "muted-foreground",
    swatchClassName: "bg-muted-foreground",
    light: "#6E6E73",
    dark: "#98989D",
    contrast: "5.07:1 sobre background (claro) · 5.93:1 (oscuro)",
  },
];

function SwatchItem({ swatch }: { swatch: Swatch }) {
  return (
    <li className="flex items-start gap-3 rounded-xl bg-card p-3 shadow-card">
      <span
        aria-hidden
        className={cn("size-12 shrink-0 rounded-lg ring-1 ring-border", swatch.swatchClassName)}
      />
      <div className="flex min-w-0 flex-col gap-0.5">
        <span className="text-label">{swatch.token}</span>
        <span className="text-note text-muted-foreground">
          Claro {swatch.light} · Oscuro {swatch.dark}
        </span>
        <span className="text-note text-muted-foreground">{swatch.contrast}</span>
      </div>
    </li>
  );
}

function SwatchGroup({ title, swatches }: { title: string; swatches: Swatch[] }) {
  return (
    <div className="flex flex-col gap-2">
      <h3 className="text-subtitle">{title}</h3>
      <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {swatches.map((swatch) => (
          <SwatchItem key={swatch.token} swatch={swatch} />
        ))}
      </ul>
    </div>
  );
}

export function ColorPalette() {
  return (
    <div className="flex flex-col gap-6">
      <SwatchGroup title="Marca" swatches={BRAND_SWATCHES} />
      <SwatchGroup title="Neutros" swatches={NEUTRAL_SWATCHES} />
    </div>
  );
}
