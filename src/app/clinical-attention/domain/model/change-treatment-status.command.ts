import { CLINICAL_FIELD_LIMITS } from './clinical-field-limits';
import { optionalText, requireId, requireText } from './command-validation';

/** "complete" ends the treatment as planned; "suspend" stops it early. */
export type TreatmentStatusAction = 'complete' | 'suspend';

export interface TreatmentStatusInput {
  treatmentId: number;
  action: TreatmentStatusAction;
  reason?: string | null;
}

/**
 * Completes or suspends an active treatment (API 2.2.0). Suspending needs the reason, so the next
 * veterinarian knows why it was stopped; completing may carry one.
 */
export class ChangeTreatmentStatusCommand {
  readonly treatmentId: number;
  readonly action: TreatmentStatusAction;
  readonly reason: string | null;

  constructor(
    readonly consultationId: number,
    input: TreatmentStatusInput,
  ) {
    requireId(consultationId);
    this.treatmentId = requireId(input.treatmentId);
    this.action = input.action === 'suspend' ? 'suspend' : 'complete';
    const max = CLINICAL_FIELD_LIMITS.treatmentStatusReason;
    this.reason =
      this.action === 'suspend' ? requireText(input.reason, max) : optionalText(input.reason, max);
  }
}
