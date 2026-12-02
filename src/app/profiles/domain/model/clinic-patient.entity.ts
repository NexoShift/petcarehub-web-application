/**
 * Represents a pet registered as a patient of a veterinary clinic.
 *
 * @remarks
 * Associates an existing pet with a clinic and records
 * when the registration took place.
 */
export class ClinicPatient {
  constructor(
    public readonly id: number,
    public readonly clinicId: number,
    public readonly petId: number,
    public readonly registeredAt: string,
    public readonly dischargedAt: string | null = null,
    public readonly dischargeReason: string | null = null,
  ) {}

  /** A discharged patient keeps the link, but the clinic no longer sees the pet. */
  get isDischarged(): boolean {
    return this.dischargedAt !== null;
  }
}
