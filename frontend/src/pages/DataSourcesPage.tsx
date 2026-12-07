
import { useCallback, useEffect, useState } from "react";

import {
  getDataSources,
  triggerDataSourceUpdate,
} from "../services/dataSourceService";
import { useApiData } from "../hooks/useApiData";
// für  Mocks
import { MOCK_DATA_SOURCES } from "../data/dataSources";
//
import type {
  DataSource,
  DataSourceType,
} from "../types/dataSource";

// -----
const SOURCE_ORDER: DataSourceType[] = [
  "sbom",
  "osv",
  "eol",
];

export const DATA_SOURCE_CONFIG: Record<
  DataSourceType,
  {
    title: string;
    provider: string;
  }
> = {
  sbom: {
    title: "Komponenten",
    provider: "Interne SBOM-API",
  },
  osv: {
    title: "Schwachstellen",
    provider: "OSV-API",
  },
  eol: {
    title: "Lebenszyklus",
    provider: "endoflife.date-API",
  },
};

// --------------------------------------------------
// Hilfsfunktionen
// --------------------------------------------------

function formatDateTime(value: string | null): string {
  if (!value) return "-";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "-";

  return new Intl.DateTimeFormat("de-DE", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Europe/Berlin",
  }).format(date);
}

function getErrorMessage(error: unknown): string {
  return error instanceof Error
    ? error.message
    : "Ein unbekannter Fehler ist aufgetreten.";
}

// --------------------------------------------------
// InfoRow
// --------------------------------------------------

interface InfoRowProps {
  label: string;
  value: string;
}

function InfoRow({ label, value }: InfoRowProps) {
  return (
    <div className="grid grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] items-start gap-3">
      <dt className="min-w-0 text-sm text-gray-600">
        {label}
      </dt>

      <dd className="min-w-0 break-words text-right text-sm font-medium text-gray-900">
        {value}
      </dd>
    </div>
  );
}

// --------------------------------------------------
// FailureOverview
// --------------------------------------------------

interface FailureOverviewProps {
  sources: DataSource[];
}

function FailureOverview({ sources }: FailureOverviewProps) {
  if (sources.length === 0) return null;

  return (
    <section
      aria-labelledby="failure-heading"
      className="rounded-xl border border-red-200 bg-red-50/50 p-4 sm:p-5"
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h2
          id="failure-heading"
          className="font-semibold text-red-900"
        >
          Fehlgeschlagene Aktualisierungen
        </h2>

        <span className="rounded-full bg-red-100 px-2.5 py-1 text-xs font-medium text-red-800">
          {sources.length} von {SOURCE_ORDER.length}
        </span>
      </div>

      {/* Spaltenüberschriften */}

      <div className="mb-2 hidden grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] gap-4 sm:grid">
        <span className="text-xs font-semibold uppercase tracking-wide text-gray-600">
          Quelle
        </span>

        <span className="text-xs font-semibold uppercase tracking-wide text-gray-600">
          Zeitpunkt / Fehlerursache
        </span>
      </div>

      <ul className="divide-y divide-red-200">
        {sources.map((source) => {
          const config = DATA_SOURCE_CONFIG[source.source];

          return (
            <li
              key={source.source}
              className="grid grid-cols-1 gap-2 py-3 sm:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] sm:gap-4"
            >
              <div className="min-w-0">
                <span className="mb-1 block text-xs font-semibold text-gray-600 sm:hidden">
                  Quelle
                </span>

                <p className="font-medium text-gray-900">
                  {config.title}
                </p>

                <p className="break-words text-sm text-gray-600">
                  {config.provider}
                </p>
              </div>

              <div className="min-w-0">
                <span className="mb-1 block text-xs font-semibold text-gray-600 sm:hidden">
                  Zeitpunkt / Fehlerursache
                </span>

                <p className="mb-1 text-sm font-medium text-gray-900">
                  {formatDateTime(source.lastRunAt)}
                </p>

                <p className="break-words text-sm text-gray-700">
                  {source.errorMessage ?? "Keine Fehlerbeschreibung verfügbar."}
                </p>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

// --------------------------------------------------
// DataSourceCard
// --------------------------------------------------

interface DataSourceCardProps {
  dataSource: DataSource;
  onRefresh: (source: DataSourceType) => void;
  disabled: boolean;
  isRequestPending: boolean;
}

function DataSourceCard({
  dataSource,
  onRefresh,
  disabled,
  isRequestPending,
}: DataSourceCardProps) {
  const config = DATA_SOURCE_CONFIG[dataSource.source];

  // Während eines Laufs oder nach einem Fehler
  // zeigen wir den letzten erfolgreichen Datenstand.
  const showLastSuccessful =
    dataSource.isRunning ||
    dataSource.lastRunStatus === "FAILED";

  const dateLabel = showLastSuccessful
    ? "Letzte erfolgreiche Aktualisierung"
    : "Letzte Ausführung";

  const dateValue = showLastSuccessful
    ? formatDateTime(dataSource.lastSuccessfulAt)
    : formatDateTime(dataSource.lastRunAt);

  const buttonLabel = dataSource.isRunning
    ? "Wird ausgeführt ..."
    : isRequestPending
      ? "wird gestartet..."
      : "Jetzt aktualisieren";

  return (
    <article
      aria-labelledby={`source-${dataSource.source}`}
      aria-busy={dataSource.isRunning || isRequestPending}
      className="
        flex min-w-0 flex-col
        rounded-xl border border-gray-200
        bg-white p-4 shadow-sm
        transition-all duration-200 ease-in-out
        hover:border-gray-300 hover:shadow-md
        "
    >
      <header>
        <h3
          id={`source-${dataSource.source}`}
          className="text-lg font-semibold text-gray-900"
        >
          {config.title}
        </h3>
      </header>

      <dl className="mt-5 space-y-4">
        <InfoRow
          label="Quelle"
          value={config.provider}
        />

        <InfoRow
          label="Update-Plan"
          value={dataSource.updatePlan}
        />

        <InfoRow
          label={dateLabel}
          value={dateValue}
        />
      </dl>

      <div className="mt-auto pt-6">
        <button
          type="button"
          disabled={disabled || dataSource.isRunning}
          onClick={() => onRefresh(dataSource.source)}
          aria-label={`${config.title}: ${buttonLabel}`}
          className="min-h-11 w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm font-medium text-gray-800 transition-colors hover:bg-gray-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <span aria-live="polite" aria-atomic="true">
            {buttonLabel}
          </span>
        </button>
      </div>
    </article>
  );
}

// --------------------------------------------------
// DataSourcesPage
// --------------------------------------------------

export function DataSourcesPage() {
 
 /* const fetchDataSources = useCallback(
    (signal: AbortSignal) => getDataSources(signal),
    [],
  );*/
  //Mocked data for testing
const fetchDataSources = useCallback(
  (_signal: AbortSignal) =>
    Promise.resolve(MOCK_DATA_SOURCES),
  [],
);
  const {
    data,
    error,
    isLoading,
    reload,
  } = useApiData<DataSource[]>(fetchDataSources);

  const sources = data ?? [];

  // Nur den laufenden Start-Request lokal verwalten.
  // Der tatsächliche Jobstatus kommt vom Backend.

  const [pendingAction, setPendingAction] = useState<
    DataSourceType | "ALL" | null
  >(null);

  const [actionError, setActionError] = useState<string | null>(null);

  // Datenquellen sortieren

  const orderedSources = [...sources].sort(
    (a, b) =>
      SOURCE_ORDER.indexOf(a.source) -
      SOURCE_ORDER.indexOf(b.source),
  );

  // Status aus dem Backend ableiten

  const failedSources = orderedSources.filter(
    (source) =>
      !source.isRunning &&
      source.lastRunStatus === "FAILED",
  );

  const hasRunningSource = orderedSources.some(
    (source) => source.isRunning,
  );

  const allSuccessful =
    orderedSources.length === SOURCE_ORDER.length &&
    orderedSources.every(
      (source) =>
        !source.isRunning &&
        source.lastRunStatus === "SUCCESS",
    );

  // ------------------------------------------------
  // Status regelmäßig abfragen
  // ------------------------------------------------

  useEffect(() => {
    if (!hasRunningSource || isLoading) return;

    const timeoutId = window.setTimeout(() => {
      reload();
    }, 5000);

    return () => window.clearTimeout(timeoutId);
  }, [hasRunningSource, isLoading, reload]);

  // ------------------------------------------------
  // Einzelne Datenquelle aktualisieren
  // ------------------------------------------------

  const handleRefreshSource = async (source: DataSourceType) => {
    const sourceIsRunning = sources.some(
      (item) => item.source === source && item.isRunning,
    );

    if (pendingAction !== null || sourceIsRunning) return;

    setPendingAction(source);
    setActionError(null);

    try {
      await triggerDataSourceUpdate(source);
    } catch (error) {
      setActionError(getErrorMessage(error));
    } finally {
      // Den tatsächlichen Zustand erneut vom Backend laden.
      setPendingAction(null);
      reload();
    }
  };

  // ------------------------------------------------
  // Alle Datenquellen aktualisieren
  // ------------------------------------------------

  const handleRefreshAll = async () => {
    if (pendingAction !== null || hasRunningSource) return;

    setPendingAction("ALL");
    setActionError(null);

    try {
      await triggerDataSourceUpdate();
    } catch (error) {
      setActionError(getErrorMessage(error));
    } finally {
      setPendingAction(null);
      reload();
    }
  };

  // ------------------------------------------------
  // Darstellung
  // ------------------------------------------------

  // Screenreader-Ankündigung des laufenden Zustands

  const runningSources = orderedSources.filter(
    (source) => source.isRunning,
  );

  const runningAnnouncement = runningSources.length > 0
    ? `Aktualisierung läuft für ${runningSources
        .map((source) => DATA_SOURCE_CONFIG[source.source].title)
        .join(", ")}.`
    : "";

  return (
    <main className="space-y-6 p-4 sm:p-6">
      {/* Seitenkopf */}

      <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="sr-only">
            Datenquellen
          </h1>

          <p className="mt-1 text-sm text-gray-600">
            Datenversorgung und Aktualisierungsstand
          </p>
        </div>

        <button
          type="button"
          onClick={handleRefreshAll}
          disabled={
            pendingAction !== null ||
            hasRunningSource ||
            isLoading ||
            sources.length !== SOURCE_ORDER.length
          }
          className="inline-flex min-h-11 items-center justify-center rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-blue-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {pendingAction === "ALL"
            ? "Aktualisierung wird gestartet ..."
            : "Alle Daten aktualisieren"}
        </button>
      </header>

      {/* Ladefehler */}

      {error && (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800"
        >
          <p className="font-medium">
            Datenquellen konnten nicht geladen werden.
          </p>

          <p className="mt-1">{error}</p>

          <button
            type="button"
            onClick={reload}
            className="mt-2 min-h-10 font-semibold underline underline-offset-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700"
          >
            Erneut versuchen
          </button>
        </div>
      )}

      {/* Fehler beim Starten eines Jobs */}

      {actionError && (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800"
        >
          <p className="font-medium">
            Die Aktualisierung konnte nicht gestartet werden.
          </p>

          <p className="mt-1">{actionError}</p>
        </div>
      )}

      {/* Screenreader-Ankündigungen */}

      <p
        className="sr-only"
        role="status"
        aria-live="polite"
        aria-atomic="true"
      >
        {runningAnnouncement}
      </p>

      {/* Initialer Ladezustand */}

      {isLoading && data === null && (
        <p role="status" className="text-sm text-gray-600">
          Datenquellen werden geladen ...
        </p>
      )}

      {/* Globale Fehlerübersicht */}

      {failedSources.length > 0 && (
        <FailureOverview sources={failedSources} />
      )}

      {/* Alles erfolgreich */}

      {allSuccessful && (
        <section
          className="rounded-xl border border-green-200 bg-green-50 p-4"
        >
          <p className="font-medium text-green-900">
            Alle Datenquellen sind in Ordnung.
          </p>
        </section>
      )}

      {/* Datenquellen-Karten */}

      <section aria-labelledby="data-sources-heading">
        <h2
          id="data-sources-heading"
          className="mb-4 text-lg font-semibold text-gray-900"
        >
          Datenbereiche
        </h2>

        {data === null && isLoading ? null : sources.length === 0 ? (
          <p className="text-sm text-gray-600">
            Keine Datenquellen vorhanden.
          </p>
        ) : (
          <div className="grid grid-cols-1 items-stretch gap-4 md:grid-cols-2 xl:grid-cols-3">
            {orderedSources.map((source) => (
              <DataSourceCard
                key={source.source}
                dataSource={source}
                onRefresh={handleRefreshSource}
                disabled={
                  pendingAction !== null ||
                  isLoading
                }
                isRequestPending={
                  pendingAction === source.source
                }
              />
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
