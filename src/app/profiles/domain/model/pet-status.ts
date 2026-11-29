/**
 * Status of a pet profile. An archived pet keeps its history but no longer counts for the plan,
 * cannot be edited and cannot start new consultations.
 */
export type PetStatus = 'ACTIVE' | 'ARCHIVED';
