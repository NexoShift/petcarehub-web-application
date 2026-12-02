import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideTranslateService } from '@ngx-translate/core';
import { of } from 'rxjs';
import { ClinicalExamsStore } from '../../../../clinical-exams/application/clinical-exams.store';
import { ProfileApi } from '../../../../profiles/infrastructure/profile-api';
import { ConsultationStatus } from '../../../domain/enums/consultation-status.enum';
import { CLINICAL_ATTENTION_REPOSITORY } from '../../../infrastructure/repositories/clinical-attention.token';
import { consultation } from '../../../testing/clinical-attention.fixtures';
import { OwnerConsultationDetail } from './owner-consultation-detail';

describe('OwnerConsultationDetail', () => {
  let fixture: ComponentFixture<OwnerConsultationDetail>;
  const html = (): HTMLElement => fixture.nativeElement as HTMLElement;

  async function render(vetView: boolean): Promise<void> {
    TestBed.configureTestingModule({
      imports: [OwnerConsultationDetail],
      providers: [
        provideRouter([]),
        provideTranslateService(),
        {
          provide: CLINICAL_ATTENTION_REPOSITORY,
          useValue: { findById: vi.fn().mockResolvedValue(consultation({ id: 46, petId: 20, status: ConsultationStatus.Completed })) },
        },
        {
          provide: ClinicalExamsStore,
          useValue: { consultationExams: signal([]), loadByConsultation: vi.fn().mockResolvedValue(true) },
        },
        {
          provide: ProfileApi,
          useValue: {
            getPetById: () => of({ name: 'Rocky' }),
            getVeterinarianById: () => of({ firstName: 'Lucía', lastName: 'Rojas' }),
            getClinicById: () => of({ name: 'Clínica Veterinaria Patitas' }),
          },
        },
      ],
    });
    fixture = TestBed.createComponent(OwnerConsultationDetail);
    fixture.componentRef.setInput('consultationId', '46');
    fixture.componentRef.setInput('vetView', vetView);
    for (let round = 0; round < 4; round++) {
      await Promise.resolve();
      fixture.detectChanges();
      await fixture.whenStable();
    }
  }

  it('lets the owner go back to their consultations and ask the AI', async () => {
    await render(false);
    expect(html().querySelector('#back-to-list')!.getAttribute('href')).toBe('/my-consultations?petId=20');
    expect(html().querySelector('#explain-with-ai')).not.toBeNull();
  });

  it('shows a vet the consultation of another clinic read-only, back to the history', async () => {
    await render(true);
    expect(html().querySelector('#back-to-list')!.getAttribute('href')).toBe('/medical-history?petId=20');
    expect(html().querySelector('#explain-with-ai')).toBeNull();
  });
});
