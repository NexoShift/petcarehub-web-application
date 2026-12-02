import { ChangeDetectionStrategy, Component, computed, input, output, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { TranslatePipe } from '@ngx-translate/core';
import { MEDICAL_HISTORY_FIELD_LIMITS } from '../../../domain/model/medical-history-field-limits';
import { Icon } from '../../../../shared/presentation/components/icon/icon';

/**
 * Asks why a record entered by mistake is voided (API 2.2.0). The reason is required;
 * the record stays stored for audit and leaves the history.
 */
@Component({
  selector: 'app-void-record-form',
  imports: [MatButtonModule, TranslatePipe, Icon],
  template: `
    <form class="void-form" [id]="formId()" (submit)="$event.preventDefault(); confirm()">
      <p class="void-hint"><app-icon name="alert" [size]="15" /> {{ 'medicalHistory.void.hint' | translate }}</p>
      <label class="void-label" [for]="formId() + '-reason'">{{ 'medicalHistory.void.reason' | translate }}</label>
      <textarea
        [id]="formId() + '-reason'"
        rows="2"
        [maxLength]="max"
        [value]="reason()"
        [disabled]="saving()"
        [class.invalid]="showError()"
        (input)="onInput($event)"
      ></textarea>
      @if (showError()) {
        <small class="void-error" role="alert">{{ 'medicalHistory.void.reasonRequired' | translate }}</small>
      }
      <div class="void-actions">
        <button mat-stroked-button type="button" [disabled]="saving()" (click)="cancelled.emit()">
          {{ 'medicalHistory.void.cancel' | translate }}
        </button>
        <button mat-flat-button type="submit" class="void-confirm" [id]="formId() + '-confirm'" [disabled]="saving()">
          {{ (saving() ? 'medicalHistory.void.saving' : 'medicalHistory.void.confirm') | translate }}
        </button>
      </div>
    </form>
  `,
  styles: `
    :host { display: block; }
    .void-form { display: flex; flex-direction: column; gap: 6px; margin-top: 8px; padding: 12px; border: 1px dashed #f7c8c4; border-radius: 12px; background: #fffbfa; }
    .void-hint { display: flex; gap: 6px; align-items: flex-start; margin: 0; color: #7a2e0e; font-size: 13px; }
    .void-label { color: #475467; font-size: 13px; font-weight: 600; }
    textarea { width: 100%; box-sizing: border-box; padding: 8px 10px; border: 1px solid #d0d5dd; border-radius: 8px; font: inherit; font-size: 14px; resize: vertical; }
    textarea.invalid { border-color: #f04438; }
    .void-error { color: #b42318; font-size: 12px; }
    .void-actions { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 8px; }
    .void-confirm { border-radius: 999px; background: #c0392b; color: #fff; }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class VoidRecordForm {
  /** Unique id prefix, such as "void-allergy-7". */
  readonly formId = input.required<string>();
  readonly saving = input(false);
  readonly confirmed = output<string>();
  readonly cancelled = output<void>();

  protected readonly max = MEDICAL_HISTORY_FIELD_LIMITS.voidReason;
  protected readonly reason = signal('');
  private readonly touched = signal(false);
  protected readonly showError = computed(() => this.touched() && !this.reason().trim());

  protected onInput(event: Event): void {
    this.reason.set((event.target as HTMLTextAreaElement).value);
  }

  protected confirm(): void {
    this.touched.set(true);
    const text = this.reason().trim();
    if (!text) return;
    this.confirmed.emit(text);
  }
}
