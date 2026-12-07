export type DataSourceType = "sbom" | "osv" | "eol";

export type UpdateStatus = "SUCCESS" | "FAILED";

export interface DataSource {
  source: DataSourceType;
  updatePlan: string;
  lastRunStatus: UpdateStatus | null;
  lastRunAt: string | null;
  lastSuccessfulAt: string | null;
  errorMessage: string | null;
  isRunning: boolean;
}