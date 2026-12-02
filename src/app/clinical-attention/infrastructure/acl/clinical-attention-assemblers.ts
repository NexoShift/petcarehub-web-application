import { BodySystem } from '../../domain/enums/body-system.enum';
import { ConsultationStatus } from '../../domain/enums/consultation-status.enum';
import { DiagnosisStatus } from '../../domain/enums/diagnosis-status.enum';
import { DiagnosisType } from '../../domain/enums/diagnosis-type.enum';
import { FindingSeverity } from '../../domain/enums/finding-severity.enum';
import { HydrationStatus } from '../../domain/enums/hydration-status.enum';
import { Anamnesis } from '../../domain/model/anamnesis.entity';
import {
  ClinicalAttentionError,
  ClinicalAttentionErrorCode,
} from '../../domain/model/clinical-attention-error';
import { ClinicalConsultation } from '../../domain/model/clinical-consultation.entity';
import { ClinicalFinding } from '../../domain/model/clinical-finding.entity';
import { Diagnosis } from '../../domain/model/diagnosis.entity';
import { PhysiologicalAssessment } from '../../domain/model/physiological-assessment.entity';
import { Prescription } from '../../domain/model/prescription.entity';
import { Treatment } from '../../domain/model/treatment.entity';
import { TreatmentStatus } from '../../domain/enums/treatment-status.enum';
import {
  AnamnesisResponse,
  ClinicalConsultationResponse,
  ClinicalFindingResponse,
  DiagnosisResponse,
  PhysiologicalAssessmentResponse,
  PrescriptionResponse,
  TreatmentResponse,
} from './clinical-attention-responses';

const toDate = (value: string | null): Date | null => (value ? new Date(value) : null);

export function toAnamnesis(response: AnamnesisResponse): Anamnesis {
  return new Anamnesis(
    response.id,
    response.chiefComplaint,
    response.evolutionTime,
    response.symptoms ?? [],
    response.diet,
    response.behavior,
    response.previousTreatments,
    response.ownerObservations,
  );
}

export function toPhysiologicalAssessment(
  response: PhysiologicalAssessmentResponse,
): PhysiologicalAssessment {
  return new PhysiologicalAssessment({
    id: response.id,
    weightKg: response.weightKg,
    temperatureCelsius: response.temperatureCelsius,
    heartRateBpm: response.heartRateBpm,
    respiratoryRateBpm: response.respiratoryRateBpm,
    bodyConditionScore: response.bodyConditionScore,
    hydrationStatus: response.hydrationStatus as HydrationStatus | null,
    mucousMembranes: response.mucousMembranes,
    capillaryRefillTimeSeconds: response.capillaryRefillTimeSeconds,
    observations: response.observations,
    recordedAt: new Date(response.recordedAt),
  });
}

export function toClinicalFinding(response: ClinicalFindingResponse): ClinicalFinding {
  return new ClinicalFinding(
    response.id,
    response.bodySystem as BodySystem,
    response.description,
    response.severity as FindingSeverity | null,
    new Date(response.recordedAt),
  );
}

export function toDiagnosis(response: DiagnosisResponse): Diagnosis {
  return new Diagnosis({
    id: response.id,
    description: response.description,
    type: response.type as DiagnosisType,
    primary: response.primary,
    differentialDiagnoses: response.differentialDiagnoses ?? [],
    rationale: response.rationale,
    status: response.status as DiagnosisStatus,
    previousDiagnosisId: response.previousDiagnosisId,
    diagnosedByVeterinarianId: response.diagnosedByVeterinarianId,
    diagnosedAt: new Date(response.diagnosedAt),
  });
}

export function toTreatment(response: TreatmentResponse): Treatment {
  return new Treatment(
    response.id,
    response.description,
    response.instruction,
    response.startDate,
    response.endDate ?? null,
    response.status as TreatmentStatus,
    response.prescribedByVeterinarianId,
    new Date(response.createdAt),
    response.statusReason ?? null,
    response.statusChangedAt ? new Date(response.statusChangedAt) : null,
  );
}

export function toPrescription(response: PrescriptionResponse): Prescription {
  return new Prescription(
    response.id,
    new Date(response.issuedAt),
    response.generalInstruction ?? null,
    (response.medications ?? []).map((m) => ({ ...m, indication: m.indication ?? null })),
    response.prescribedByVeterinarianId,
  );
}

export function toClinicalConsultation(
  response: ClinicalConsultationResponse,
): ClinicalConsultation {
  return new ClinicalConsultation({
    id: response.id,
    petId: response.petId,
    veterinarianId: response.veterinarianId,
    clinicId: response.clinicId,
    consultingRoomId: response.consultingRoomId,
    reason: response.reason,
    status: response.status as ConsultationStatus,
    startedAt: toDate(response.startedAt),
    completedAt: toDate(response.completedAt),
    cancellationReason: response.cancellationReason,
    cancelledAt: toDate(response.cancelledAt),
    anamnesis: response.anamnesis ? toAnamnesis(response.anamnesis) : null,
    physiologicalAssessments: (response.physiologicalAssessments ?? []).map(
      toPhysiologicalAssessment,
    ),
    findings: (response.findings ?? []).map(toClinicalFinding),
    diagnoses: (response.diagnoses ?? []).map(toDiagnosis),
    treatments: (response.treatments ?? []).map(toTreatment),
    prescriptions: (response.prescriptions ?? []).map(toPrescription),
    createdAt: new Date(response.createdAt),
    updatedAt: new Date(response.updatedAt),
  });
}

/** What a 404 or a 409 means depends on the operation that failed. */
export interface ErrorContext {
  notFound?: ClinicalAttentionErrorCode;
  conflict?: ClinicalAttentionErrorCode;
  forbidden?: ClinicalAttentionErrorCode;
}

/** The API answers 409 when a consultation is opened for an archived pet (API 2.1.0). */
const ARCHIVED_PET = /is archived/i;

/**
 * Translates an HTTP status into a domain error. `details` are the pending items of a 409 and
 * `message` is the API message, used to tell an archived pet apart from other conflicts.
 */
export function toClinicalAttentionError(
  status: number,
  details: readonly string[] = [],
  context: ErrorContext = {},
  message = '',
): ClinicalAttentionError {
  switch (status) {
    case 400:
      return new ClinicalAttentionError(ClinicalAttentionErrorCode.InvalidRequest);
    case 401:
      return new ClinicalAttentionError(ClinicalAttentionErrorCode.SessionExpired);
    case 403:
      return new ClinicalAttentionError(context.forbidden ?? ClinicalAttentionErrorCode.NotAllowed);
    case 404:
      return new ClinicalAttentionError(
        context.notFound ?? ClinicalAttentionErrorCode.ConsultationNotFound,
      );
    case 409: {
      if (ARCHIVED_PET.test(message)) {
        return new ClinicalAttentionError(ClinicalAttentionErrorCode.PetArchived);
      }
      // Completing answers 409 with the pending items; without them the state simply changed
      const incomplete =
        context.conflict === ClinicalAttentionErrorCode.IncompleteConsultation &&
        details.length === 0;
      const code = incomplete
        ? ClinicalAttentionErrorCode.InvalidConsultationState
        : (context.conflict ?? ClinicalAttentionErrorCode.InvalidConsultationState);
      return new ClinicalAttentionError(code, details);
    }
    case 422:
      // API 2.2.0: the pet is not (or no longer) an active patient of the clinic.
      return new ClinicalAttentionError(ClinicalAttentionErrorCode.PetNotPatient);
    default:
      return new ClinicalAttentionError(ClinicalAttentionErrorCode.Unexpected);
  }
}
