import { MedicalHistory } from '../model/medical-history.entity';
import { RecordAllergyCommand } from '../model/record-allergy.command';
import { RecordVaccinationCommand } from '../model/record-vaccination.command';
import { UpcomingVaccination } from '../model/upcoming-vaccination';
import { VoidMedicalRecordCommand } from '../model/void-medical-record.command';

export interface MedicalHistoryRepository {
  /** `includeVoided` also lists the voided records (API 2.2.0), for audit. */
  findByPetId(petId: number, includeVoided?: boolean): Promise<MedicalHistory>;
  /** Both return the whole updated history. */
  recordAllergy(command: RecordAllergyCommand): Promise<MedicalHistory>;
  recordVaccination(command: RecordVaccinationCommand): Promise<MedicalHistory>;
  /** Voids an allergy or a vaccination; answers the history without the voided records. */
  voidRecord(command: VoidMedicalRecordCommand): Promise<MedicalHistory>;
  /** Boosters of one pet due within `days`, overdue ones included, most urgent first. */
  findUpcomingByPetId(petId: number, days: number): Promise<UpcomingVaccination[]>;
  /** Boosters of the vaccines applied in a clinic, for its current patients (its vets only). */
  findUpcomingByClinicId(clinicId: number, days: number): Promise<UpcomingVaccination[]>;
}
