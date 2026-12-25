import { Button } from "@/components/ui/button";

type TypeStyle = {
  name: string;
  spec: string;
  className: string;
  sample: string;
};

// Scale from docs/handoff/05 §5.3, exposed as Tailwind utilities in app/globals.css (R2).
const TYPE_STYLES: TypeStyle[] = [
  { name: "Título de página", spec: "page-title · 32/38 · 700", className: "text-page-title", sample: "Agenda del día" },
  { name: "Título", spec: "title · 22/28 · 700", className: "text-title", sample: "Próximas citas" },
  { name: "Subtítulo", spec: "subtitle · 17/22 · 600", className: "text-subtitle", sample: "Datos del servicio" },
  { name: "Cuerpo", spec: "body · 14/19 · 400", className: "text-body", sample: "La sesión dura cincuenta minutos." },
  { name: "Etiqueta", spec: "label · 13/17 · 500", className: "text-label", sample: "Nombre del servicio" },
  { name: "Nota", spec: "note · 12/16 · 400", className: "text-note", sample: "Actualizado hace cinco minutos." },
  {
    name: "Encabezado de fila",
    spec: "body · 14/19 · 600",
    className: "text-body font-semibold",
    sample: "Servicio",
  },
];

export function TypeScale() {
  return (
    <ul className="flex flex-col divide-y overflow-hidden rounded-xl bg-card shadow-card">
      {TYPE_STYLES.map((style) => (
        <li key={style.name} className="flex flex-wrap items-baseline gap-x-6 gap-y-1 px-4 py-3">
          <div className="flex w-48 shrink-0 flex-col">
            <span className="text-label">{style.name}</span>
            <span className="text-note text-muted-foreground">{style.spec}</span>
          </div>
          <span className={style.className}>{style.sample}</span>
        </li>
      ))}
      <li className="flex flex-wrap items-center gap-x-6 gap-y-1 px-4 py-3">
        <div className="flex w-48 shrink-0 flex-col">
          <span className="text-label">Botón</span>
          <span className="text-note text-muted-foreground">14/18 · 500</span>
        </div>
        <Button type="button">Guardar cambios</Button>
      </li>
    </ul>
  );
}
