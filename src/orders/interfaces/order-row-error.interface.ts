export interface OrderRowError {
  /** Row number as the user sees it in Excel (the header is row 1). */
  row: number;
  field: string;
  message: string;
}
