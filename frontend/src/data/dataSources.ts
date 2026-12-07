
import type { DataSource } from "../types/dataSource";

// Szenario 1: Zwei erfolgreiche Quellen, eine fehlgeschlagene Quelle

export const MOCK_DATA_SOURCES: DataSource[] = [
  {
    source: "sbom",
    updatePlan: "Täglich um 01:00 Uhr",
    lastRunStatus: "SUCCESS",
    lastRunAt: "2026-12-06T01:04:00+01:00",
    lastSuccessfulAt: "2026-12-06T01:04:00+01:00",
    errorMessage: null,
    isRunning: false,
  },
  {
    source: "osv",
    updatePlan: "Alle 10 Stunden",
    lastRunStatus: "FAILED",
    lastRunAt: "2026-12-06T02:00:00+01:00",
    lastSuccessfulAt: "2026-12-05T16:05:00+01:00",
    errorMessage:
      "Zeitüberschreitung bei der Anfrage an die OSV-API. Der Server hat nicht rechtzeitig geantwortet.",
    isRunning: false,
  },
  {
    source: "eol",
    updatePlan: "Täglich um 04:00 Uhr",
    lastRunStatus: "SUCCESS",
    lastRunAt: "2026-12-06T04:04:00+01:00",
    lastSuccessfulAt: "2026-12-06T04:04:00+01:00",
    errorMessage: null,
    isRunning: false,
  },
];

// Szenario 2: Alle Quellen erfolgreich

export const MOCK_DATA_SOURCES_ALL_SUCCESS: DataSource[] =
  MOCK_DATA_SOURCES.map((source) => ({
    ...source,
    lastRunStatus: "SUCCESS",
    lastRunAt: "2026-12-06T05:30:00+01:00",
    lastSuccessfulAt: "2026-12-06T05:30:00+01:00",
    errorMessage: null,
    isRunning: false,
  }));

// Szenario 3: OSV wird gerade aktualisiert

export const MOCK_DATA_SOURCES_RUNNING: DataSource[] =
  MOCK_DATA_SOURCES.map((source) =>
    source.source === "osv"
      ? {
          ...source,
          isRunning: true,
        }
      : source,
  );

// Szenario 4: Alle Quellen fehlgeschlagen

export const MOCK_DATA_SOURCES_ALL_FAILED: DataSource[] =
  MOCK_DATA_SOURCES.map((source) => ({
    ...source,
    lastRunStatus: "FAILED",
    lastRunAt: "2026-12-06T05:30:00+01:00",
    lastSuccessfulAt: "2026-12-05T05:30:00+01:00",
    errorMessage:
      source.source === "sbom"
        ? "Die Verbindung zur internen SBOM-API konnte nicht hergestellt werden."
        : source.source === "osv"
          ? "Zeitüberschreitung bei der Anfrage an die OSV-API."
          : "Die Anfrage an die endoflife.date-API ist fehlgeschlagen.",
    isRunning: false,
  }));
