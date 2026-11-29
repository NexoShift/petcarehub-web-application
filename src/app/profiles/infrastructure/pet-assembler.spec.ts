import { PetAssembler } from './pet-assembler';
import type { PetResource } from './pet.resource';

const resource: PetResource = {
  id: 7,
  ownerId: 1,
  petCode: 'PET-ABCD1234',
  name: 'Rocky',
  species: 'DOG',
  breed: null,
  birthDate: null,
  sex: null,
  profileImageUrl: null,
};

describe('PetAssembler', () => {
  it('toma como activa una mascota sin estado', () => {
    const pet = PetAssembler.toEntityFromResource(resource);
    expect(pet.status).toBe('ACTIVE');
    expect(pet.isArchived).toBe(false);
    expect(pet.archivedAt).toBeNull();
  });

  it('lee el estado archivado y su fecha', () => {
    const pet = PetAssembler.toEntityFromResource({
      ...resource,
      status: 'ARCHIVED',
      archivedAt: '2026-11-28T15:00:00Z',
    });
    expect(pet.isArchived).toBe(true);
    expect(pet.archivedAt).toBe('2026-11-28T15:00:00Z');
  });
});
