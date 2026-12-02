import { MedicalHistoryError, MedicalHistoryErrorCode } from './medical-history-error';
import { MEDICAL_HISTORY_FIELD_LIMITS } from './medical-history-field-limits';

/** Which record is voided: an allergy or a vaccination. */
export type VoidableRecord = 'allergy' | 'vaccination';

/**
 * Voids a record entered by mistake (API 2.2.0). It stays stored for audit and leaves the
 * history, the reminders and the AI context. The reason is required.
 */
export class VoidMedicalRecordCommand {
  readonly reason: string;

  constructor(
    readonly petId: number,
    readonly record: VoidableRecord,
    readonly recordId: number,
    reason: string | null | undefined,
  ) {
    if (![petId, recordId].every((id) => Number.isInteger(id) && id > 0)) {
      throw new MedicalHistoryError(MedicalHistoryErrorCode.RecordNotFound);
    }
    const text = (reason ?? '').trim();
    if (!text || text.length > MEDICAL_HISTORY_FIELD_LIMITS.voidReason) {
      throw new MedicalHistoryError(MedicalHistoryErrorCode.VoidReasonRequired);
    }
    this.reason = text;
  }
}
