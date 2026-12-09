
import { useCallback, useEffect, useState } from "react";

import {
  getDataSources,
  triggerDataSourceUpdate,
} from "../services/dataSourceService";
import { useApiData } from "../hooks/useApiData";

// Für Mock-Tests
import { MOCK_DATA_SOURCES } from "../data/dataSources";

import type {
  DataSource,
  DataSourceType,
} from "../types/dataSource";

// --------------------------------------------------
// Konfiguration
// --------------------------------------------------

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
// Statusanzeige
// --------------------------------------------------

function getSourceStatus(source: DataSource) {
  if (source.isRunning) {
    return {
      label: "Wird aktualisiert",
      badgeClass: "bg-blue-50 text-blue-800 ring-blue-200",
      dotClass: "bg-blue-600",
    };
  }

  if (source.lastRunStatus === "FAILED") {
    return {
      label: "Fehlgeschlagen",
      badgeClass: "bg-red-50 text-red-800 ring-red-200",
      dotClass: "bg-red-600",
    };
  }

  if (source.lastRunStatus === "SUCCESS") {
    return {
      label: "Erfolgreich",
      badgeClass: "bg-emerald-50 text-emerald-800 ring-emerald-200",
      dotClass: "bg-emerald-600",
    };
  }

  return {
    label: "Noch nicht ausgeführt",
    badgeClass: "bg-slate-100 text-slate-700 ring-slate-200",
    dotClass: "bg-slate-400",
  };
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
    <div className="grid grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)] items-start gap-3 border-b border-slate-200/80 py-3 last:border-0">
      <dt className="min-w-0 break-words text-sm text-slate-500">
        {label}
      </dt>

      <dd className="min-w-0 break-words text-right text-sm font-medium text-slate-800">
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
      className="overflow-hidden rounded-xl border border-red-200 bg-white shadow-sm"
    >
      <div className="flex flex-col gap-2 border-b border-red-100 bg-red-50/60 p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2
            id="failure-heading"
            className="font-semibold text-red-900"
          >
            Fehlgeschlagene Aktualisierungen
          </h2>

          <p className="mt-1 text-sm text-red-800/80">
            Bei folgenden Datenquellen ist die letzte Aktualisierung fehlgeschlagen.
          </p>
        </div>

        <span className="w-fit rounded-full bg-red-100 px-3 py-1 text-xs font-semibold text-red-800">
          {sources.length} von {SOURCE_ORDER.length}
        </span>
      </div>

      <ul className="divide-y divide-slate-200">
        {sources.map((source) => {
          const config = DATA_SOURCE_CONFIG[source.source];

          return (
            <li
              key={source.source}
              className="grid grid-cols-1 gap-2 p-5 sm:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] sm:gap-6"
            >
              <div className="min-w-0">
                <p className="font-medium text-slate-900">
                  {config.title}
                </p>

                <p className="mt-1 break-words text-sm text-slate-500">
                  {config.provider}
                </p>
              </div>

              <div className="min-w-0">
                <p className="text-xs font-medium text-slate-500">
                  Zeitpunkt: {formatDateTime(source.lastRunAt)}
                </p>

                <p className="mt-1 break-words text-sm text-red-800">
                  {source.errorMessage ??
                    "Keine Fehlerbeschreibung verfügbar."}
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
  const status = getSourceStatus(dataSource);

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
      ? "Wird gestartet ..."
      : "Jetzt aktualisieren";

  return (
    <article
      aria-labelledby={`source-${dataSource.source}`}
      aria-busy={dataSource.isRunning || isRequestPending}
      className="flex min-w-0 flex-col rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition duration-200 hover:border-slate-300 hover:shadow-md sm:p-6"
    >
      {/* Kartenkopf */}

      <header className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3
            id={`source-${dataSource.source}`}
            className="text-lg font-semibold tracking-tight text-slate-900"
          >
            {config.title}
          </h3>

          <p className="mt-1 break-words text-sm text-slate-500">
            {config.provider}
          </p>
        </div>

        <span
          className={`inline-flex shrink-0 items-center gap-2 rounded-full px-2.5 py-1.5 text-xs font-medium ring-1 ring-inset ${status.badgeClass}`}
        >
          <span
            aria-hidden="true"
            className={`h-1.5 w-1.5 rounded-full ${status.dotClass}`}
          />
          {status.label}
        </span>
      </header>

      {/* Informationen */}

      <dl className="mt-6 rounded-lg bg-slate-50 px-4">
        <InfoRow
          label="Datenquelle"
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

      {/* Einzelaktion */}

      <div className="mt-auto pt-6">
        <button
          type="button"
          disabled={disabled || dataSource.isRunning}
          onClick={() => onRefresh(dataSource.source)}
          aria-label={`${config.title}: ${buttonLabel}`}
          className="inline-flex min-h-11 w-full items-center justify-center rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition-colors hover:border-slate-400 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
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
  // Für den produktiven Betrieb:
 /* const fetchDataSources = useCallback(
    (signal: AbortSignal) => getDataSources(signal),
    [],
  );*/

  // Für Mock-Tests stattdessen:
  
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
  // Screenreader-Ankündigungen
  // ------------------------------------------------

  const runningSources = orderedSources.filter(
    (source) => source.isRunning,
  );

  const runningAnnouncement =
    runningSources.length > 0
      ? `Aktualisierung läuft für ${runningSources
          .map(
            (source) =>
              DATA_SOURCE_CONFIG[source.source].title,
          )
          .join(", ")}.`
      : "";

  // ------------------------------------------------
  // Darstellung
  // ------------------------------------------------

  return (
    <main className="mx-auto min-h-full w-full max-w-7xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">

      <div className="space-y-8">

        {/* Seitenkopf und globale Aktion */}

        <header className="flex flex-col gap-5 border-b border-slate-200 pb-7 lg:flex-row lg:items-end lg:justify-between">

          <div className="max-w-2xl">
            

            <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
              Datenquellen
            </h1>

            <p className="mt-2 text-sm leading-6 text-slate-600 sm:text-base">
              Verwalten Sie die Datenversorgung und überwachen
              Sie den Aktualisierungsstand der angebundenen Dienste.
            </p>
          </div>

          <div className="flex w-full flex-col gap-2 sm:w-auto sm:items-start lg:items-end">

            <button
              type="button"
              onClick={handleRefreshAll}
              disabled={
                pendingAction !== null ||
                hasRunningSource ||
                isLoading ||
                sources.length !== SOURCE_ORDER.length
              }
              aria-describedby="refresh-all-description"
              aria-busy={pendingAction === "ALL"}
              className="inline-flex min-h-11 w-full items-center justify-center rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-blue-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
            >
              <span aria-live="polite" aria-atomic="true">
                {pendingAction === "ALL"
                  ? "Aktualisierung wird gestartet ..."
                  : "Alle Quellen aktualisieren"}
              </span>
            </button>


          </div>
        </header>

        {/* Ladefehler */}

        {error && (
          <div
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 p-5"
          >
            <p className="font-semibold text-red-900">
              Datenquellen konnten nicht geladen werden.
            </p>

            <p className="mt-1 break-words text-sm text-red-800">
              {error}
            </p>

            <button
              type="button"
              onClick={reload}
              className="mt-3 min-h-10 rounded font-semibold text-red-900 underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-700 focus-visible:ring-offset-2"
            >
              Erneut versuchen
            </button>
          </div>
        )}

        {/* Fehler beim Starten eines Jobs */}

        {actionError && (
          <div
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 p-5"
          >
            <p className="font-semibold text-red-900">
              Die Aktualisierung konnte nicht gestartet werden.
            </p>

            <p className="mt-1 break-words text-sm text-red-800">
              {actionError}
            </p>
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

        {/* Globale Fehlerübersicht */}

        {failedSources.length > 0 && (
          <FailureOverview sources={failedSources} />
        )}

        {/* Alles erfolgreich */}

        {allSuccessful && (
          <section
            aria-label="Gesamtstatus"
            className="flex items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50/70 p-4"
          >
            <span
              aria-hidden="true"
              className="h-2.5 w-2.5 shrink-0 rounded-full bg-emerald-600"
            />

            <p className="text-sm font-medium text-emerald-900">
              Alle Datenquellen wurden erfolgreich aktualisiert.
            </p>
          </section>
        )}

        {/* Datenquellen */}

        <section aria-labelledby="data-sources-heading">

          <div className="mb-5 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2
                id="data-sources-heading"
                className="text-lg font-semibold tracking-tight text-slate-900"
              >
                Datenbereiche
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                Status, Aktualisierungsintervalle und Verwaltung der Datenquellen.
              </p>
            </div>

            <span className="w-fit rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600">
              {sources.length} Datenquellen
            </span>
          </div>

          {data === null && isLoading ? (
            <div
              role="status"
              className="rounded-xl border border-slate-200 bg-white p-8 text-center shadow-sm"
            >
              <p className="text-sm font-medium text-slate-700">
                Datenquellen werden geladen ...
              </p>
            </div>
          ) : sources.length === 0 ? (
            <div className="rounded-xl border border-slate-200 bg-white p-8 text-center">
              <p className="font-medium text-slate-800">
                Keine Datenquellen vorhanden.
              </p>

              <p className="mt-1 text-sm text-slate-500">
                Es konnten keine Datenbereiche gefunden werden.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 items-stretch gap-5 xl:grid-cols-3">
              {orderedSources.map((source) => (
                <DataSourceCard
                  key={source.source}
                  dataSource={source}
                  onRefresh={handleRefreshSource}
                  disabled={
                    pendingAction !== null || isLoading
                  }
                  isRequestPending={
                    pendingAction === source.source
                  }
                />
              ))}
            </div>
          )}

        </section>

      </div>
    </main>
  );
}
