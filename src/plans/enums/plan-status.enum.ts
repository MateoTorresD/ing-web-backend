export enum PlanStatus {
  /** Created, waiting to be calculated. */
  PENDING = 'PENDING',
  /** Distances and routes are being calculated. */
  RUNNING = 'RUNNING',
  /** Routes are ready. */
  DONE = 'DONE',
  /** The calculation failed (see errorMessage). */
  FAILED = 'FAILED',
}
