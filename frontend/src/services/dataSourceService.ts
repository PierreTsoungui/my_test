import { request } from "../config/api";
import type { DataSource, DataSourceType } from "../types/dataSource";

const PATH_DATA_SOURCES = "/data-sources";

export async function getDataSources(
  signal?: AbortSignal,
): Promise<DataSource[]> {
  const response = await request(PATH_DATA_SOURCES, { signal });

  return (await response.json()) as DataSource[];
}

export async function triggerDataSourceUpdate(
  source?: DataSourceType,
): Promise<void> {
  const endpoint = source
    ? `${PATH_DATA_SOURCES}/${source}/update`
    : `${PATH_DATA_SOURCES}/update`;

  await request(endpoint, {
    method: "POST",
  });
}