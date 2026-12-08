export enum GeocodingStatus {
  /** Coordinates not looked up yet. */
  PENDING = 'PENDING',
  /** Coordinates found. */
  OK = 'OK',
  /** The address could not be located: it needs to be fixed. */
  FAILED = 'FAILED',
}
