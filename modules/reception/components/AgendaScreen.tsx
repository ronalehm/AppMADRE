import { SAMPLE_APPOINTMENTS, SAMPLE_CLIENTS, SAMPLE_PATIENTS } from "../data/sample";
import { AgendaView } from "./AgendaView";

export function AgendaScreen() {
  return (
    <AgendaView appointments={SAMPLE_APPOINTMENTS} patients={SAMPLE_PATIENTS} clients={SAMPLE_CLIENTS} />
  );
}
