/** The plan cannot be calculated because of the data (not a system failure). */
export class PlanningError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'PlanningError';
  }
}
