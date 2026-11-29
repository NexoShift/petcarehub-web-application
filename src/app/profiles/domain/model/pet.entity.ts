import { PetSex } from './pet-sex';
import { PetStatus } from './pet-status';
import { Species } from './species';

/**
 * Represents a pet profile.
 */
export class Pet {
  constructor(
    readonly id: number,
    readonly ownerId: number,
    readonly petCode: string,
    readonly name: string,
    readonly species: Species,
    readonly breed: string | null,
    readonly birthDate: string | null,
    readonly sex: PetSex | null,
    readonly profileImageUrl: string | null,
    readonly status: PetStatus = 'ACTIVE',
    readonly archivedAt: string | null = null,
  ) {}

  /** The owner archived it: only its history can be read. */
  get isArchived(): boolean {
    return this.status === 'ARCHIVED';
  }
}
