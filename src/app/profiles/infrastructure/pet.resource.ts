import type { Species } from '../domain/model/species';
import type { PetSex } from '../domain/model/pet-sex';
import type { PetStatus } from '../domain/model/pet-status';

/**
 * Resource representation of a pet profile.
 */
export interface PetResource {
  id: number;
  ownerId: number;
  petCode: string;
  name: string;
  species: Species;
  breed: string | null;
  birthDate: string | null;
  sex: PetSex | null;
  profileImageUrl: string | null;
  /** API 2.1.0. Older pets may come without it: they are active. */
  status?: PetStatus | null;
  archivedAt?: string | null;
}
