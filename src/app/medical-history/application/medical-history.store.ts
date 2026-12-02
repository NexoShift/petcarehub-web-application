import { computed, inject, Injectable, signal } from '@angular/core';
import { MedicalHistory } from '../domain/model/medical-history.entity';
import { MedicalHistoryError, MedicalHistoryErrorCode } from '../domain/model/medical-history-error';
import { RecordAllergyCommand } from '../domain/model/record-allergy.command';
import { RecordVaccinationCommand } from '../domain/model/record-vaccination.command';
import { VoidMedicalRecordCommand } from '../domain/model/void-medical-record.command';
import { UPCOMING_VACCINATION_DAYS, UpcomingVaccination } from '../domain/model/upcoming-vaccination';
import { MEDICAL_HISTORY_REPOSITORY } from '../infrastructure/repositories/medical-history.token';

type Status = 'idle' | 'loading' | 'saving' | 'loaded' | 'error';

/** Medical history of the selected pet (allergies, vaccinations and timeline). */
@Injectable({ providedIn: 'root' })
export class MedicalHistoryStore {
  private readonly repository = inject(MEDICAL_HISTORY_REPOSITORY);
  private readonly historyState = signal<MedicalHistory | null>(null);
  private readonly status = signal<Status>('idle');
  private readonly errorState = signal<MedicalHistoryErrorCode | null>(null);
  private readonly upcomingState = signal<UpcomingVaccination[]>([]);
  private readonly includeVoidedState = signal(false);
  /** Last pet requested: a slow answer for another pet must not replace it. */
  private requestedPetId: number | null = null;

  readonly history = this.historyState.asReadonly();
  readonly error = this.errorState.asReadonly();
  /** Boosters of the selected pet due soon or overdue, as the API computes them. */
  readonly upcoming = this.upcomingState.asReadonly();
  /** Whether the voided records are listed too (for audit). */
  readonly includeVoided = this.includeVoidedState.asReadonly();
  readonly isLoading = computed(() => this.status() === 'loading');
  readonly isSaving = computed(() => this.status() === 'saving');

  async load(petId: number): Promise<boolean> {
    this.requestedPetId = petId;
    this.historyState.set(null);
    this.upcomingState.set([]);
    return this.run('loading', async () => {
      const [history, upcoming] = await Promise.all([
        this.repository.findByPetId(petId, this.includeVoidedState()),
        this.upcomingOf(petId),
      ]);
      if (this.requestedPetId !== petId) return;
      this.historyState.set(history);
      this.upcomingState.set(upcoming);
    });
  }

  /** The reminders are extra: if they fail, the history still opens. */
  private async upcomingOf(petId: number): Promise<UpcomingVaccination[]> {
    try {
      return await this.repository.findUpcomingByPetId(petId, UPCOMING_VACCINATION_DAYS);
    } catch {
      return [];
    }
  }

  private async refreshUpcoming(petId: number): Promise<void> {
    const upcoming = await this.upcomingOf(petId);
    if (this.requestedPetId === petId) this.upcomingState.set(upcoming);
  }

  recordAllergy(command: RecordAllergyCommand): Promise<boolean> {
    return this.run('saving', async () => {
      await this.keep(command.petId, await this.repository.recordAllergy(command));
    });
  }

  recordVaccination(command: RecordVaccinationCommand): Promise<boolean> {
    return this.run('saving', async () => {
      await this.keep(command.petId, await this.repository.recordVaccination(command));
      await this.refreshUpcoming(command.petId);
    });
  }

  /** Shows or hides the voided records and reloads the pet. */
  setIncludeVoided(includeVoided: boolean, petId: number): Promise<boolean> {
    this.includeVoidedState.set(includeVoided);
    return this.load(petId);
  }

  /** Voids an allergy or a vaccination; with the voided ones shown, reloads to keep them listed. */
  voidRecord(command: VoidMedicalRecordCommand): Promise<boolean> {
    return this.run('saving', async () => {
      const history = await this.repository.voidRecord(command);
      await this.keep(command.petId, history);
      await this.refreshUpcoming(command.petId);
    });
  }

  /**
   * Keeps the history the API answered after a change. Those answers leave out the voided
   * records, so when they are shown the history is read again with them.
   */
  private async keep(petId: number, history: MedicalHistory): Promise<void> {
    const current = this.includeVoidedState()
      ? await this.repository.findByPetId(petId, true)
      : history;
    if (this.requestedPetId === null || this.requestedPetId === petId) this.historyState.set(current);
  }

  /** For validation errors raised by a command before calling the API. */
  fail(error: unknown): void {
    this.errorState.set(this.codeOf(error));
  }

  clearError(): void {
    this.errorState.set(null);
  }

  private async run(status: Status, action: () => Promise<void>): Promise<boolean> {
    this.status.set(status);
    this.errorState.set(null);
    try {
      await action();
      this.status.set('loaded');
      return true;
    } catch (error) {
      this.errorState.set(this.codeOf(error));
      this.status.set('error');
      return false;
    }
  }

  private codeOf(error: unknown): MedicalHistoryErrorCode {
    return error instanceof MedicalHistoryError ? error.code : MedicalHistoryErrorCode.Unexpected;
  }
}
