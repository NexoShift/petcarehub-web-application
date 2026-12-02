import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../../../environments/environment';
import { errorInterceptor } from '../../../shared/infrastructure/error.interceptor';
import { MedicalHistoryError, MedicalHistoryErrorCode } from '../../domain/model/medical-history-error';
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
});
