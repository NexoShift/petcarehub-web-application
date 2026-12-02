import { AllergyReporter } from '../enums/allergy-reporter.enum';
import { AllergySeverity } from '../enums/allergy-severity.enum';

export class Allergy {
  constructor(
    readonly id: number,
    readonly allergen: string,
    readonly reaction: string | null,
    readonly severity: AllergySeverity,
    readonly notes: string | null,
    readonly reportedBy: AllergyReporter,
    readonly recordedAt: Date,
    /** API 2.2.0: set when the allergy was voided (only listed with ?includeVoided=true). */
    readonly voidedAt: Date | null = null,
    readonly voidReason: string | null = null,
  ) {}

  get isVoided(): boolean {
    return this.voidedAt !== null;
  }

  get isSevere(): boolean {
    return this.severity === AllergySeverity.Severe;
  }

  /** Reported by the owner and not yet recorded by a veterinarian. */
  get isOwnerReported(): boolean {
    return this.reportedBy === AllergyReporter.Owner;
  }
}
