import { HttpClient, HttpParams } from '@angular/common/http';
import { inject } from '@angular/core';
import { firstValueFrom, Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { ApiError } from '../../../shared/domain/api-error';
import { MedicalHistory } from '../../domain/model/medical-history.entity';
import { MedicalHistoryErrorCode } from '../../domain/model/medical-history-error';
import { RecordAllergyCommand } from '../../domain/model/record-allergy.command';
import { RecordVaccinationCommand } from '../../domain/model/record-vaccination.command';
import { UpcomingVaccination } from '../../domain/model/upcoming-vaccination';
import { VoidMedicalRecordCommand } from '../../domain/model/void-medical-record.command';
import { MedicalHistoryRepository } from '../../domain/repositories/medical-history.repository';
import {
  toMedicalHistory,
  MedicalHistoryErrorContext,
  toMedicalHistoryError,
  toUpcomingVaccination,
} from '../acl/medical-history-assemblers';
import { MedicalHistoryResponse, UpcomingVaccinationResponse } from '../acl/medical-history-responses';

export class HttpMedicalHistoryRepository implements MedicalHistoryRepository {
  private readonly http = inject(HttpClient);

  private url(petId: number): string {
    return `${environment.apiBaseUrl}/pets/${petId}/medical-history`;
  }

  async findByPetId(petId: number, includeVoided = false): Promise<MedicalHistory> {
    const params = includeVoided ? new HttpParams().set('includeVoided', true) : undefined;
    return toMedicalHistory(
      await this.send(this.http.get<MedicalHistoryResponse>(this.url(petId), { params })),
    );
  }

  async voidRecord(command: VoidMedicalRecordCommand): Promise<MedicalHistory> {
    const path = command.record === 'allergy' ? 'allergies' : 'vaccinations';
    const response = await this.send(
      this.http.put<MedicalHistoryResponse>(
        `${this.url(command.petId)}/${path}/${command.recordId}/void`,
        { reason: command.reason },
      ),
      MedicalHistoryErrorCode.VoidReasonRequired,
      {
        forbidden: MedicalHistoryErrorCode.VoidNotAllowed,
        notFound: MedicalHistoryErrorCode.RecordNotFound,
        conflict: MedicalHistoryErrorCode.RecordAlreadyVoided,
      },
    );
    return toMedicalHistory(response);
  }

  async recordAllergy(command: RecordAllergyCommand): Promise<MedicalHistory> {
    const body = {
      allergen: command.allergen,
      reaction: command.reaction,
      severity: command.severity,
      notes: command.notes,
    };
    const response = await this.send(
      this.http.post<MedicalHistoryResponse>(`${this.url(command.petId)}/allergies`, body),
      MedicalHistoryErrorCode.InvalidAllergy,
    );
    return toMedicalHistory(response);
  }

  async recordVaccination(command: RecordVaccinationCommand): Promise<MedicalHistory> {
    const body = {
      vaccineName: command.vaccineName,
      appliedOn: command.appliedOn,
      doseNumber: command.doseNumber,
      nextDoseOn: command.nextDoseOn,
      batchNumber: command.batchNumber,
      notes: command.notes,
    };
    const response = await this.send(
      this.http.post<MedicalHistoryResponse>(`${this.url(command.petId)}/vaccinations`, body),
      MedicalHistoryErrorCode.InvalidVaccination,
    );
    return toMedicalHistory(response);
  }

  async findUpcomingByPetId(petId: number, days: number): Promise<UpcomingVaccination[]> {
    return this.upcoming(`${this.url(petId)}/upcoming-vaccinations`, days);
  }

  async findUpcomingByClinicId(clinicId: number, days: number): Promise<UpcomingVaccination[]> {
    return this.upcoming(`${environment.apiBaseUrl}/clinics/${clinicId}/upcoming-vaccinations`, days);
  }

  private async upcoming(url: string, days: number): Promise<UpcomingVaccination[]> {
    const params = new HttpParams().set('days', clampDays(days));
    const response = await this.send(this.http.get<UpcomingVaccinationResponse[]>(url, { params }));
    return response.map(toUpcomingVaccination);
  }

  private async send<T>(
    request: Observable<T>,
    badRequestCode?: MedicalHistoryErrorCode,
    context?: MedicalHistoryErrorContext,
  ): Promise<T> {
    try {
      return await firstValueFrom(request);
    } catch (error) {
      throw toMedicalHistoryError((error as ApiError).status ?? 0, badRequestCode, context);
    }
  }
}

/** The API accepts 1 to 365 days. */
function clampDays(days: number): number {
  return Math.min(365, Math.max(1, Math.round(days)));
}
