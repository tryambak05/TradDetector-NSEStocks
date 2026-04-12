export interface IndexMappingResponse {
  data: {
    [indexName: string]: IndexDetails;
  };
}

export interface IndexDetails {
  indicesLongName: string;
  indicesShortName: string;
  fnoIndexName: string;
}
