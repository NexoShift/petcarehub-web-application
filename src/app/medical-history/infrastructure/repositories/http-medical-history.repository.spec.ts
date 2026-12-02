import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../../../environments/environment';
import { errorInterceptor } from '../../../shared/infrastructure/error.interceptor';
import { MedicalHistoryError, MedicalHistoryErrorCode } from '../../domain/model/medical-history-error';
import { VoidMedicalRecordCommand } from '../../domain/model/void-medical-record.command';
import { HttpMedicalHistoryRepository } from './http-medical-history.repository';

describe('HttpMedicalHistoryRepository', () => {
  let http: HttpTestingController;
  let repository: HttpMedicalHistoryRepository;
  const api = environment.apiBaseUrl;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(withInterceptors([errorInterceptor])), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
    repository = TestBed.runInInjectionContext(() => new HttpMedicalHistoryRepository());
  });

  afterEach(() => http.verify());

  const booster = {
    petId: 20, vaccinationId: 4, vaccineName: 'Rabia', doseNumber: 2, appliedOn: '2025-11-01',
    nextDoseOn: '2026-11-28', clinicId: 3, overdue: true, daysUntilDue: -4,
  };

  it('reads the upcoming boosters of a pet with the window in days', async () => {
    const result = repository.findUpcomingByPetId(20, 30);
    const request = http.expectOne((r) => r.url === `${api}/pets/20/medical-history/upcoming-vaccinations`);
    expect(request.request.method).toBe('GET');
    expect(request.request.params.get('days')).toBe('30');
    request.flush([booster]);

    const [upcoming] = await result;
    expect(upcoming.overdue).toBe(true);
    expect(upcoming.daysOverdue).toBe(4);
  });

  it('reads the boosters of a clinic and keeps the window between 1 and 365 days', async () => {
    const result = repository.findUpcomingByClinicId(3, 900);
    const request = http.expectOne((r) => r.url === `${api}/clinics/3/upcoming-vaccinations`);
    expect(request.request.params.get('days')).toBe('365');
    request.flush([]);
    expect(await result).toEqual([]);
  });

  it('explains a 403 for a clinic the vet does not belong to', async () => {
    const result = repository.findUpcomingByClinicId(9, 30).catch((error: unknown) => error);
    http.expectOne((r) => r.url === `${api}/clinics/9/upcoming-vaccinations`).flush(
      { status: 403, error: 'Forbidden', message: 'Not a member', path: '', timestamp: '', details: [] },
      { status: 403, statusText: 'Forbidden' },
    );
    const error = (await result) as MedicalHistoryError;
    expect(error.code).toBe(MedicalHistoryErrorCode.NotAllowed);
  });

  const empty = { petId: 20, allergies: [], vaccinations: [], entries: [] };

  it('asks for the voided records only when told to', async () => {
    const plain = repository.findByPetId(20);
    const first = http.expectOne((r) => r.url === `${api}/pets/20/medical-history`);
    expect(first.request.params.has('includeVoided')).toBe(false);
    first.flush(empty);
    await plain;

    const audit = repository.findByPetId(20, true);
    const second = http.expectOne((r) => r.url === `${api}/pets/20/medical-history`);
    expect(second.request.params.get('includeVoided')).toBe('true');
    second.flush({
      ...empty,
      allergies: [{ id: 7, allergen: 'Pollo', reaction: null, severity: 'MILD', notes: null, reportedBy: 'OWNER',
        recordedAt: '2026-11-20T10:00:00Z', voidedAt: '2026-12-01T15:00:00Z', voidReason: 'Era otra mascota' }],
    });
    const history = await audit;
    expect(history.allergies[0].isVoided).toBe(true);
    expect(history.allergies[0].voidReason).toBe('Era otra mascota');
    expect(history.activeAllergies).toEqual([]);
  });

  it('voids an allergy or a vaccination with PUT and the reason', async () => {
    const allergy = repository.voidRecord(new VoidMedicalRecordCommand(20, 'allergy', 7, '  Duplicada '));
    const request = http.expectOne(`${api}/pets/20/medical-history/allergies/7/void`);
    expect(request.request.method).toBe('PUT');
    expect(request.request.body).toEqual({ reason: 'Duplicada' });
    request.flush(empty);
    expect((await allergy).petId).toBe(20);

    const vaccination = repository.voidRecord(new VoidMedicalRecordCommand(20, 'vaccination', 3, 'Lote equivocado'));
    http.expectOne(`${api}/pets/20/medical-history/vaccinations/3/void`).flush(empty);
    await vaccination;
  });

  it('explains a 409, a 403 and a 404 when voiding', async () => {
    const command = new VoidMedicalRecordCommand(20, 'vaccination', 3, 'Error');
    const url = `${api}/pets/20/medical-history/vaccinations/3/void`;
    const cases: [number, MedicalHistoryErrorCode][] = [
      [409, MedicalHistoryErrorCode.RecordAlreadyVoided],
      [403, MedicalHistoryErrorCode.VoidNotAllowed],
      [404, MedicalHistoryErrorCode.RecordNotFound],
    ];
    for (const [status, code] of cases) {
      const result = repository.voidRecord(command).catch((error: unknown) => error);
      http.expectOne(url).flush(
        { status, error: 'Error', message: 'x', path: '', timestamp: '', details: [] },
        { status, statusText: 'Error' },
      );
      expect(((await result) as MedicalHistoryError).code).toBe(code);
    }
  });

  it('does not build a void without a reason', () => {
    expect(() => new VoidMedicalRecordCommand(20, 'allergy', 7, '   ')).toThrowError(
      MedicalHistoryErrorCode.VoidReasonRequired,
    );
    expect(() => new VoidMedicalRecordCommand(20, 'allergy', 7, 'x'.repeat(501))).toThrowError(
      MedicalHistoryErrorCode.VoidReasonRequired,
    );
  });
});
