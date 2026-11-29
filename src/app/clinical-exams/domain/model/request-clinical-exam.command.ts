import { ExamType } from '../enums/exam-type.enum';
import { ClinicalExamsError, ClinicalExamsErrorCode } from './clinical-exams-error';

export const INDICATION_MAX_LENGTH = 500;

/** The veterinarian must write why the exam is requested (1 to 500 characters, API 2.1.0). */
export class RequestClinicalExamCommand {
  readonly indication: string;

  constructor(
    readonly consultationId: number,
    readonly type: ExamType,
    indication: string,
  ) {
    const trimmed = indication?.trim() ?? '';
    if (
      !Number.isInteger(consultationId) ||
      consultationId <= 0 ||
      !Object.values(ExamType).includes(type) ||
      trimmed === '' ||
      trimmed.length > INDICATION_MAX_LENGTH
    ) {
      throw new ClinicalExamsError(ClinicalExamsErrorCode.InvalidRequest);
    }
    this.indication = trimmed;
  }
}
