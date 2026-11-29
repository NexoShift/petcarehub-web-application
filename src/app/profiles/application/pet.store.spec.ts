import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { Pet } from '../domain/model/pet.entity';
import { ProfileApi } from '../infrastructure/profile-api';
import { PetStore } from './pet.store';

const pet = (id: number, status: 'ACTIVE' | 'ARCHIVED' = 'ACTIVE') =>
  new Pet(id, 1, `PET-${id}`, `Mascota ${id}`, 'DOG', null, null, null, null, status,
    status === 'ARCHIVED' ? '2026-11-28T15:00:00Z' : null);

function setUp(api: Partial<Record<keyof ProfileApi, unknown>>): PetStore {
  TestBed.configureTestingModule({ providers: [{ provide: ProfileApi, useValue: api }] });
  return TestBed.inject(PetStore);
}

describe('PetStore', () => {
  it('separa las mascotas activas de las archivadas y solo cuenta las activas', () => {
    const store = setUp({ getPetsByOwnerId: () => of([pet(1), pet(2, 'ARCHIVED'), pet(3)]) });

    store.loadByOwnerId(1);

    expect(store.activePets().map((p) => p.id)).toEqual([1, 3]);
    expect(store.archivedPets().map((p) => p.id)).toEqual([2]);
    expect(store.petCount()).toBe(2);
  });

  it('al archivar reemplaza la mascota en la lista y en la seleccionada', () => {
    const archivePet = vi.fn().mockReturnValue(of(pet(1, 'ARCHIVED')));
    const store = setUp({
      getPetsByOwnerId: () => of([pet(1)]),
      getPetById: () => of(pet(1)),
      archivePet,
    });
    store.loadByOwnerId(1);
    store.loadById(1);

    store.archive(1).subscribe();

    expect(archivePet).toHaveBeenCalledWith(1);
    expect(store.selectedPet()?.isArchived).toBe(true);
    expect(store.archivedPets().length).toBe(1);
    expect(store.loading()).toBe(false);
  });

  it('si restaurar falla (plan lleno) deja la mascota archivada', () => {
    const store = setUp({
      getPetById: () => of(pet(1, 'ARCHIVED')),
      restorePet: () => throwError(() => ({ status: 409 })),
    });
    store.loadById(1);

    let failed = false;
    store.restore(1).subscribe({ error: () => (failed = true) });

    expect(failed).toBe(true);
    expect(store.selectedPet()?.isArchived).toBe(true);
    expect(store.loading()).toBe(false);
  });
});
