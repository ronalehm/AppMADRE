"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Eye, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { cn } from "@/lib/utils";
import { listPatientsAction } from "../actions/patients.actions";
import type { Patient, PatientsPage } from "../types/patients.types";
import { PatientDetailSheet } from "./PatientDetailSheet";
import { MISSING_VALUE } from "./PatientSummary";

const SEARCH_DELAY_MS = 300;
const PAGE_SIZE = 8;
const GENERIC_ERROR = "No se pudo completar la acción. Inténtalo de nuevo.";
const HEAD_CLASS = "h-9 px-3 text-xs font-normal text-muted-foreground sm:px-4";
const CELL_CLASS = "px-3 py-3 sm:px-4";

// UI-09. Same pattern as the users list, but the term, the page and the open record live only in state:
// nothing about a patient goes to the URL (RN-11). The action checks permissions on the server.
export function PatientsView({ initialPage }: { initialPage: PatientsPage }) {
  const [search, setSearch] = useState("");
  // The page on screen and the term that produced it.
  const [shown, setShown] = useState({ ...initialPage, q: "" });
  const [isBusy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [detail, setDetail] = useState<Patient | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);
  const opener = useRef<HTMLElement | null>(null);
  const searchTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  // Only the answer to the latest request or keystroke is applied.
  const latest = useRef(0);

  useEffect(() => () => clearTimeout(searchTimer.current), []);

  const finalFocus = () => (opener.current?.isConnected ? opener.current : null);

  async function load(q: string, page: number) {
    clearTimeout(searchTimer.current);
    const request = ++latest.current;
    setBusy(true);
    setError(null);
    const result = await listPatientsAction({ q, page }).catch(() => null);
    if (request !== latest.current) return;
    setBusy(false);
    if (result?.ok) {
      setShown({ q, rows: result.rows, total: result.total, page: result.page, pageCount: result.pageCount });
    } else {
      setError(result?.error ?? GENERIC_ERROR);
    }
  }

  function onSearch(value: string) {
    setSearch(value);
    setBusy(true);
    latest.current++;
    clearTimeout(searchTimer.current);
    searchTimer.current = setTimeout(() => load(value, 1), SEARCH_DELAY_MS);
  }

  // A term that is not on screen yet always starts at page 1.
  const goToPage = (page: number) => load(search, search === shown.q ? page : 1);

  const from = shown.total === 0 ? 0 : (shown.page - 1) * PAGE_SIZE + 1;
  const to = (shown.page - 1) * PAGE_SIZE + shown.rows.length;

  return (
    <div className="flex w-full flex-col gap-6">
      <header>
        <h1 className="text-[32px] leading-[38px] font-bold tracking-[-0.01em]">Pacientes</h1>
      </header>

      <div className="relative w-full sm:w-75">
        <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-placeholder" aria-hidden />
        <Input
          type="search"
          value={search}
          onChange={(event) => onSearch(event.target.value)}
          placeholder="Buscar por nombre o documento"
          aria-label="Buscar por nombre o documento"
          autoComplete="off"
          className="border-0 bg-secondary pl-8 placeholder:text-placeholder dark:bg-secondary"
        />
      </div>

      {/* Always mounted so screen readers announce each new message; only its content changes. */}
      <p role="status" className="text-[13px] text-destructive empty:sr-only">
        {error}
      </p>

      <Card
        aria-busy={isBusy}
        className={cn("gap-0 rounded-xl py-0 shadow-card ring-0 transition-opacity", isBusy && "opacity-70")}
      >
        {shown.rows.length === 0 ? (
          <div className="flex min-h-110 flex-col items-center justify-center gap-2 px-6 py-12 text-center">
            <span className="mb-1 flex size-14 items-center justify-center rounded-full bg-secondary text-muted-foreground">
              <Search className="size-6" aria-hidden />
            </span>
            <p className="text-[17px] leading-[22px] font-semibold">Sin resultados</p>
            {shown.q ? (
              <p className="text-sm text-muted-foreground">Prueba con otro nombre o con el documento completo.</p>
            ) : null}
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead className={HEAD_CLASS}>Paciente</TableHead>
                <TableHead className={HEAD_CLASS}>Documento</TableHead>
                <TableHead className={HEAD_CLASS}>Edad</TableHead>
                <TableHead className={HEAD_CLASS}>
                  <span className="sr-only">Acciones</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {shown.rows.map((row) => (
                <TableRow key={row.id} className="hover:bg-accent">
                  <TableCell className={cn(CELL_CLASS, "font-semibold wrap-anywhere whitespace-normal")}>
                    {`${row.lastNames}, ${row.firstNames}`}
                  </TableCell>
                  <TableCell className={cn(CELL_CLASS, "whitespace-normal")}>{`${row.docType} ${row.docNumber}`}</TableCell>
                  <TableCell className={cn(CELL_CLASS, "text-muted-foreground")}>{row.age ?? MISSING_VALUE}</TableCell>
                  <TableCell className={cn(CELL_CLASS, "text-right")}>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      aria-label={`Ver ficha de ${row.firstNames} ${row.lastNames}`}
                      onClick={(event) => {
                        opener.current = event.currentTarget;
                        setDetail(row);
                        setDetailOpen(true);
                      }}
                    >
                      <Eye />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 border-t px-4 py-3 text-[13px] text-muted-foreground">
          <span>
            {shown.total === 0
              ? "0 resultados"
              : `${from}–${to} de ${shown.total} ${shown.total === 1 ? "paciente" : "pacientes"}`}
          </span>
          <div className="flex items-center gap-2">
            <span>
              Página {shown.page} de {shown.pageCount}
            </span>
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label="Página anterior"
              disabled={shown.page <= 1}
              onClick={() => goToPage(shown.page - 1)}
            >
              <ChevronLeft />
            </Button>
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label="Página siguiente"
              disabled={shown.page >= shown.pageCount}
              onClick={() => goToPage(shown.page + 1)}
            >
              <ChevronRight />
            </Button>
          </div>
        </div>
      </Card>

      {/* Closing only changes `open`: the record stays while the panel animates out. */}
      <PatientDetailSheet open={detailOpen} onOpenChange={setDetailOpen} patient={detail} finalFocus={finalFocus} />
    </div>
  );
}
