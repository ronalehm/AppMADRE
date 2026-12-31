// Client-safe entry point. Server-only reads live in server.ts.
export { CatalogView } from "./components/CatalogView";
export type { CatalogService } from "./types/catalog.types";
export { filterServices } from "./utils/catalogRules";
