import { getBackendSrv, isFetchError } from '@grafana/runtime';
import {
  CoreApp,
  DataQueryRequest,
  DataQueryResponse,
  DataSourceApi,
  DataSourceInstanceSettings,
  createDataFrame,
  FieldType,
} from '@grafana/data';

import { MyQuery, MyDataSourceOptions, MySecureJsonData, DEFAULT_QUERY, DataSourceResponse, DeviceResponse } from './types';
import { lastValueFrom } from 'rxjs';

export class DataSource extends DataSourceApi<MyQuery, MyDataSourceOptions> {
  baseUrl: string;
  private authToken: string | undefined;

  constructor(instanceSettings: DataSourceInstanceSettings<MyDataSourceOptions>) {
    super(instanceSettings);
    this.baseUrl = 'http://localhost';
    this.authToken = instanceSettings.jsonData.authToken;
  }

  getDefaultQuery(_: CoreApp): Partial<MyQuery> {
    return DEFAULT_QUERY;
  }

  filterQuery(query: MyQuery): boolean {
    // if no query has been provided, prevent the query from being executed
    return query.device_id !== undefined;
  }

  async query(options: DataQueryRequest<MyQuery>): Promise<DataQueryResponse> {
    const { range } = options;
    const from = range!.from.valueOf();
    const to = range!.to.valueOf();

    const deviceIds = options.targets
      .filter(target => target.device_id && target.device_id > 0)
      .map(target => target.device_id)
      .filter((value, index, self) => self.indexOf(value) === index);
    
    if (deviceIds.length === 0){
      return { data: [] };
    }

    try{
      
      const formatToDateTimeString = (timestamp: number): string => {
        const date = new Date(timestamp);
        const pad = (num: number) => num.toString().padStart(2, '0');
        
        const year = date.getFullYear();
        const month = pad(date.getMonth() + 1);
        const day = pad(date.getDate());
        const hours = pad(date.getHours());
        const minutes = pad(date.getMinutes());
        const seconds = pad(date.getSeconds());
        
        return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`;
      };

      const deviceResponses = await Promise.all(
        deviceIds.map(deviceId => this.request(`/v1/device/${deviceId}`))
      );

      const devicesData = deviceResponses.map(response => response.data as unknown as DeviceResponse);

      const allParameters = devicesData.flatMap(device => device.parameters);

      const readableParameters = allParameters.filter(param => param.is_writable === 0);

      if (readableParameters.length === 0) {
        return { data: [] };
      }

      const requestBody = {
        ids: readableParameters.map(param => param.id),
        start: formatToDateTimeString(from),
        end: formatToDateTimeString(to),
        step: 1
      }
      
      console.log('Request body:', requestBody);
      const response = await this.request('/v1/parameters/data', '', {
        method: 'POST',
        data: requestBody
      })
      console.log('API response:', response.data);

      const apiData = await response.data;

      // Return a constant for each query.
      const data = readableParameters.map(parameter => {
        const parameterData = apiData.find(item => item.id === parameter.id);
        
        if (!parameterData) {
          return createDataFrame({
            fields: [
              { name: 'Time', values: [], type: FieldType.time },
              { name: `Value (${parameter.id})`, values: [], type: FieldType.number },
            ],
          });
        }

        const times: number[] = [];
        const values: number[] = [];
        
        parameterData.values.forEach(point => {
          times.push(point.d * 1000);
          values.push(parseFloat(point.v));
        });
        
        return createDataFrame({
          name: `Parameter ${parameter.name}`,
          fields: [
            { name: 'Time', values: times, type: FieldType.time },
            { name: ` `, values: values, type: FieldType.number },
          ],
        });
      });
      return { data };
    }

    catch (error) {
      console.error('Error fetching data:', error);
      return { data: [] };
    }

  }

  async request(url: string, params?: string, options: any = {}) {
    const requestUrl = `${this.baseUrl}${url}${params?.length ? `?${params}` : ''}`

    const requestOptions = {
      url: requestUrl,
      method: options.method || 'GET',
      headers: {
        'Authorization': `Bearer ${this.authToken}`
      },
      data: options.data
    };
    const response = getBackendSrv().fetch<DataSourceResponse>(requestOptions)
    return lastValueFrom(response);
  }

  /**
   * Checks whether we can connect to the API.
   */
  async testDatasource() {
    const defaultErrorMessage = 'Cannot connect to API';
    console.log('Testing datasource with URL:', this.baseUrl);

    try {
      const testUrl = `${this.baseUrl}`;
      console.log('Making request to:', testUrl);
      const response = await this.request('/v1/device/', '', {
        method: 'POST',
      });

      if (response.status === 200) {
        return {
          status: 'success',
          message: 'Success',
        };
      } else {
        return {
          status: 'error',
          message: response.statusText ? response.statusText : defaultErrorMessage,
        };
      }
    } catch (err) {
      let message = '';
      if (typeof err === 'string') {
        message = err;
      } else if (isFetchError(err)) {
        message = 'Fetch error: ' + (err.statusText ? err.statusText : defaultErrorMessage);
        if (err.data && err.data.error && err.data.error.code) {
          message += ': ' + err.data.error.code + '. ' + err.data.error.message;
        }
      }
      return {
        status: 'error',
        message,
      };
    }
  }
}
