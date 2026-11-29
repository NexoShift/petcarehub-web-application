import { PlanCode } from './plan-code';
import { SubscriptionStatus } from './subscription-status';

/**
 * Represents the subscription associated with an IAM account.
 */
export class Subscription {
  constructor(
    public readonly id: number,
    public readonly accountId: number,
    public readonly planId: number,
    public readonly planCode: PlanCode,
    public readonly status: SubscriptionStatus,
    public readonly currentPeriodStart: string | null,
    public readonly currentPeriodEnd: string | null,
    public readonly cancelAtPeriodEnd: boolean,
  ) {}

  get isPending(): boolean {
    return this.status === 'PENDING';
  }

  get isActive(): boolean {
    return this.status === 'ACTIVE';
  }

  get isCanceled(): boolean {
    return this.status === 'CANCELED';
  }

  get isExpired(): boolean {
    return this.status === 'EXPIRED';
  }

  /** The paid subscription ended: the account can subscribe again (API 2.1.0). */
  get hasEnded(): boolean {
    return this.isCanceled || this.isExpired;
  }

  /**
   * The account can still choose a plan: before paying it may change the plan, and after the
   * subscription ended it may start again. ACTIVE and PAST_DUE keep their plan.
   */
  get allowsChoosingPlan(): boolean {
    return this.isPending || this.hasEnded;
  }
}
