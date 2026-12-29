export function ReceptionNoAccess() {
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <h1 className="text-page-title">Inicio</h1>
      <p className="max-w-prose break-words text-muted-foreground">
        Todavía no hay información para mostrar con tu usuario. No es un error. Si necesitas ver pacientes o
        la agenda, pídeselo a un administrador.
      </p>
    </div>
  );
}
