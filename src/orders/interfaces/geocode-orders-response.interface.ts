export interface GeocodeOrdersResponse {
  /** Orders processed in this call (the call has a maximum batch size). */
  processed: number;
  ok: number;
  failed: number;
  /** Orders still PENDING for the same filter. */
  remaining: number;
  /** true when Google had a temporary/config problem and the run stopped. */
  stoppedByProviderError: boolean;
}
