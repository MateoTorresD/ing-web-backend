export interface ExcelPreviewResponse {
  sheetName: string;
  /** `index` is the column position: the import uses it to map the columns. */
  headers: { index: number; name: string }[];
  /** First rows of the file, to help the user recognize each column. */
  rows: string[][];
  totalRows: number;
}
