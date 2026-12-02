/**
 * Resource representation of a pet registered as a clinic patient.
 */
export interface ClinicPatientResource {
  id: number;
  clinicId: number;
  petId: number;
  registeredAt: string;
  /** API 2.2.0: set when the clinic discharged the patient. */
  dischargedAt?: string | null;
  dischargeReason?: string | null;
}
