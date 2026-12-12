const FieldType = {
  time: 'time',
  number: 'number',
  string: 'string',
  boolean: 'boolean',
  other: 'other',
};

const LoadingState = {
  NotStarted: 'NotStarted',
  Loading: 'Loading',
  Streaming: 'Streaming',
  Done: 'Done',
  Error: 'Error',
};

class MutableDataFrame {
  constructor(data = {}) {
    this.refId = data.refId;
    this.name = data.name;
    this.fields = (data.fields || []).map((f) => ({
      name: f.name,
      type: f.type,
      config: f.config || {},
      values: Array.isArray(f.values) ? f.values : [],
    }));
    this.length = this.fields[0]?.values?.length || 0;
  }
}

class DataSourceApi {
  constructor(instanceSettings) {
    this.instanceSettings = instanceSettings;
  }
}

module.exports = {
  FieldType,
  LoadingState,
  MutableDataFrame,
  DataSourceApi,
};
