import type {
  ApiAlert,
  ApiIncident,
  ApiOperationsSnapshot,
  ApiResource,
} from "@/contracts/api.types";

export interface VantageDataSource<T = ApiOperationsSnapshot> {
  getSnapshot(): Promise<T>;
  getAlerts?(): Promise<ApiAlert[]>;
  getIncidents?(): Promise<ApiIncident[]>;
  getResources?(): Promise<ApiResource[]>;
}

export type DataSourceOptions<T = ApiOperationsSnapshot> = {
  useMockData: boolean;
  live: VantageDataSource<T>;
  mock: VantageDataSource<T>;
};

export function createVantageDataSource<T = ApiOperationsSnapshot>(
  options: DataSourceOptions<T>,
): VantageDataSource<T> {
  return options.useMockData ? options.mock : options.live;
}
