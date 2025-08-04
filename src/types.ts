import { DataSourceJsonData } from '@grafana/data';
import { DataQuery } from '@grafana/schema';

export interface MyQuery extends DataQuery {
  device_id: number;
}

export const DEFAULT_QUERY: Partial<MyQuery> = {
  device_id: 0,
};

export interface DeviceParameter {
  id: number;
  name: string
  is_writable: number;
}

export interface DeviceResponse {
  id: number;
  parameters: DeviceParameter[];
}

export interface DataPoint {
  d: number;  // Unix timestamp
  v: string;  // Значение параметра как строка
  e: string;  // Ошибка (если есть)
  f: string;  // Форматированное значение
}

export interface ParameterData {
  id: number;
  values: DataPoint[];
}

export type DataSourceResponse = ParameterData[];

/**
 * These are options configured for each DataSource instance
 */
export interface MyDataSourceOptions extends DataSourceJsonData {
  path?: string;
  authToken?: string;
}

/**
 * Value that is used in the backend, but never sent over HTTP to the frontend
 */
export interface MySecureJsonData {
  apiKey?: string;
}