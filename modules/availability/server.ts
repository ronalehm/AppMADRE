import "server-only";

// Server-only entry point for the page. index.ts stays client-safe and does not re-export this.
export {
  getPlanningWeeks,
  getProfessional,
  getTemplateSet,
  getTemplateSuggestion,
  listProfessionals,
} from "./services/availability.service";
