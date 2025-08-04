import React, { ChangeEvent } from 'react';
import { InlineField, Input, Stack } from '@grafana/ui';
import { QueryEditorProps } from '@grafana/data';
import { DataSource } from '../datasource';
import { MyDataSourceOptions, MyQuery } from '../types';

type Props = QueryEditorProps<DataSource, MyQuery, MyDataSourceOptions>;

export function QueryEditor({ query, onChange, onRunQuery }: Props) {

  const onDeviceIdChange = (event: ChangeEvent<HTMLInputElement>) => {
    onChange({ ...query, device_id: parseFloat(event.target.value) });
    // executes the query
    onRunQuery();
  };

  const {device_id} = query;

  return (
    <Stack gap={0}>
      <InlineField label="Device Id">
        <Input
          id="query-editor-device_id"
          onChange={onDeviceIdChange}
          value={device_id}
          required
          width={16}
          type="number"
          min = "1"
        />
      </InlineField>
      
    </Stack>
  );
}
