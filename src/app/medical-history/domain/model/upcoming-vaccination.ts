/** Default window of the upcoming boosters, in days (the API accepts 1 to 365). */
export const UPCOMING_VACCINATION_DAYS = 30;

/**
 * A booster due soon or already overdue (API 2.2.0). Only the latest dose of each vaccine counts,
 * and "today" is the clinic's day in Lima, so the API decides what is overdue.
 */
export class UpcomingVaccination {
  constructor(
    readonly petId: number,
    readonly vaccinationId: number,
    readonly vaccineName: string,
    readonly doseNumber: number | null,
    readonly appliedOn: string,
    readonly nextDoseOn: string,
    readonly clinicId: number | null,
    readonly overdue: boolean,
    /** Negative when overdue. */
    readonly daysUntilDue: number,
  ) {}

  get isDueToday(): boolean {
    return this.daysUntilDue === 0;
  }

  /** Days late, as a positive number (0 when it is not overdue). */
  get daysOverdue(): number {
    return this.overdue ? Math.abs(this.daysUntilDue) : 0;
  }
}
