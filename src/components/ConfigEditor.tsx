import React, { ChangeEvent } from 'react';
import { InlineField, Input, SecretInput } from '@grafana/ui';
import { DataSourcePluginOptionsEditorProps } from '@grafana/data';
import { MyDataSourceOptions, MySecureJsonData } from '../types';

interface Props extends DataSourcePluginOptionsEditorProps<MyDataSourceOptions, MySecureJsonData> {}

export function ConfigEditor(props: Props) {
  const { onOptionsChange, options } = props;
  const { jsonData, secureJsonFields, secureJsonData } = options;

  const onAuthTokenChange = (event: ChangeEvent<HTMLInputElement>) => {
    onOptionsChange({
      ...options,
      jsonData: {
        ...jsonData,
        authToken: event.target.value,
      },
    });
  };

  return (
    <div className="gf-form-group">
      <InlineField label="Authorization Token" labelWidth={18}>
        <Input
          id="config-editor-auth-token"
          value={jsonData.authToken || ''}
          placeholder="Enter your Authorization token"
          width={40}
          onChange={onAuthTokenChange}
        />
      </InlineField>
    </div>
  );
}
