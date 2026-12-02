import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { HttpErrorResponse } from '@angular/common/http';
import { Pet } from '../domain/model/pet.entity';
import { ClinicPatient } from '../domain/model/clinic-patient.entity';
import { ProfileApi } from '../infrastructure/profile-api';
import { ClinicPatientStore } from './clinic-patient.store';

describe('ClinicPatientStore', () => {
  it('al registrar un paciente envía el id y el código de la mascota', () => {
    const registerClinicPatient = vi.fn().mockReturnValue(of(new ClinicPatient(1, 2, 7, new Date().toISOString())));
    TestBed.configureTestingModule({ providers: [{ provide: ProfileApi, useValue: { registerClinicPatient } }] });
    const store = TestBed.inject(ClinicPatientStore);

    store.register({ clinicId: 2, petId: 7, petCode: 'PET-ABCD1234' }).subscribe();

    expect(registerClinicPatient).toHaveBeenCalledWith(2, { petId: 7, petCode: 'PET-ABCD1234' });
  });

  it('al dar de alta envía el motivo recortado y saca a la mascota de la lista', () => {
    const dischargeClinicPatient = vi
      .fn()
      .mockReturnValue(of(new ClinicPatient(1, 2, 7, '2026-11-01T10:00:00Z', '2026-12-02T10:00:00Z', 'Se mudó')));
    const getPatientsByClinicId = vi.fn().mockReturnValue(of([{ id: 7 } as Pet, { id: 8 } as Pet]));
    TestBed.configureTestingModule({
      providers: [{ provide: ProfileApi, useValue: { dischargeClinicPatient, getPatientsByClinicId } }],
    });
    const store = TestBed.inject(ClinicPatientStore);
    store.loadByClinicId(2);

    let discharged: ClinicPatient | undefined;
    store.discharge(2, 7, '  Se mudó  ').subscribe((patient) => (discharged = patient));

    expect(dischargeClinicPatient).toHaveBeenCalledWith(2, 7, 'Se mudó');
    expect(discharged?.isDischarged).toBe(true);
    expect(store.patients().map((pet) => pet.id)).toEqual([8]);
    expect(store.discharging()).toBeNull();
  });

  it('sin motivo envía null y si la API responde 409 deja la lista como estaba', () => {
    const dischargeClinicPatient = vi
      .fn()
      .mockReturnValue(throwError(() => new HttpErrorResponse({ status: 409 })));
    const getPatientsByClinicId = vi.fn().mockReturnValue(of([{ id: 7 } as Pet]));
    TestBed.configureTestingModule({
      providers: [{ provide: ProfileApi, useValue: { dischargeClinicPatient, getPatientsByClinicId } }],
    });
    const store = TestBed.inject(ClinicPatientStore);
    store.loadByClinicId(2);

    let status = 0;
    store.discharge(2, 7, '   ').subscribe({ error: (error: HttpErrorResponse) => (status = error.status) });

    expect(dischargeClinicPatient).toHaveBeenCalledWith(2, 7, null);
    expect(status).toBe(409);
    expect(store.patients()).toHaveLength(1);
    expect(store.discharging()).toBeNull();
  });
});
