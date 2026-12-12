import { DataSourcePlugin } from '@grafana/data';
import { ConfigEditor } from './components/ConfigEditor';
import { QueryEditor } from './components/QueryEditor';
import { TamagotchiDataSource } from './datasource';
import { TamagotchiDataSourceOptions, TamagotchiQuery } from './types';

export const plugin = new DataSourcePlugin<
  TamagotchiDataSource,
  TamagotchiQuery,
  TamagotchiDataSourceOptions
>(TamagotchiDataSource)
  .setConfigEditor(ConfigEditor)
  .setQueryEditor(QueryEditor);
