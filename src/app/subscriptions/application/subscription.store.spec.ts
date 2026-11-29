import { TestBed } from '@angular/core/testing';
import { Subscription } from '../domain/model/subscription.entity';
import type { PlanCode } from '../domain/model/plan-code';
import { of, throwError } from 'rxjs';
import { SubscriptionApi } from '../infrastructure/subscription-api';
import { SubscriptionStore } from './subscription.store';

describe('SubscriptionStore: regreso de Stripe Checkout', () => {
  const pending = { id: 5, accountId: 3, planId: 2, isPending: true, isActive: false };
  const active = { ...pending, isPending: false, isActive: true };

  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  function setup(getSubscriptionByAccountId: ReturnType<typeof vi.fn>) {
    TestBed.configureTestingModule({
      providers: [{ provide: SubscriptionApi, useValue: { getSubscriptionByAccountId } }],
    });
    return TestBed.inject(SubscriptionStore);
  }

  it('consulta la suscripción hasta que el webhook la deja ACTIVE', () => {
    const get = vi.fn()
      .mockReturnValueOnce(of(pending))
      .mockReturnValueOnce(of(pending))
      .mockReturnValue(of(active));
    const store = setup(get);

    store.waitForActivation(3);
    expect(store.activationPending()).toBe(true);

    vi.advanceTimersByTime(1000);
    expect(store.hasActiveSubscription()).toBe(false);
    vi.advanceTimersByTime(4000);

    expect(get).toHaveBeenCalledTimes(3);
    expect(store.hasActiveSubscription()).toBe(true);
    expect(store.activationPending()).toBe(false);
    expect(store.activationTimedOut()).toBe(false);
  });

  it('sigue intentando si una consulta falla', () => {
    const get = vi.fn()
      .mockReturnValueOnce(throwError(() => ({ status: 500 })))
      .mockReturnValue(of(active));
    const store = setup(get);

    store.waitForActivation(3);
    vi.advanceTimersByTime(3000);

    expect(store.hasActiveSubscription()).toBe(true);
  });

  it('avisa si Stripe no confirma el pago en 60 segundos', () => {
    const store = setup(vi.fn().mockReturnValue(of(pending)));

    store.waitForActivation(3);
    vi.advanceTimersByTime(61000);

    expect(store.activationTimedOut()).toBe(true);
    expect(store.activationPending()).toBe(false);
  });
});

describe('SubscriptionStore: elegir o cambiar de plan (API 2.1.0)', () => {
  const session = { checkoutUrl: 'https://checkout.stripe.com/c/pay/cs_test' };
  const plans = [{ id: 1, monthlyPrice: 0 }, { id: 2, monthlyPrice: 29 }];

  function subscriptionWith(status: Subscription['status'], planId = 1) {
    return new Subscription(5, 3, planId, 'PET_OWNER_BASIC' satisfies PlanCode, status, null, null, false);
  }

  function setup(current: Subscription | null) {
    const api = {
      getPlans: vi.fn().mockReturnValue(of(plans)),
      getSubscriptionByAccountId: vi
        .fn()
        .mockReturnValue(current ? of(current) : throwError(() => ({ status: 404 }))),
      createSubscription: vi.fn((_: number, body: { planId: number }) =>
        of(subscriptionWith('PENDING', body.planId)),
      ),
      createCheckoutSession: vi.fn().mockReturnValue(of(session)),
    };
    TestBed.configureTestingModule({ providers: [{ provide: SubscriptionApi, useValue: api }] });
    const store = TestBed.inject(SubscriptionStore);
    store.load(3, 'PET_OWNER');
    return { store, api };
  }

  it('sin suscripción la crea y abre el pago', () => {
    const { store, api } = setup(null);
    expect(store.catalogMode()).toBe('subscribe');

    store.startCheckout({ accountId: 3, planId: 2 }).subscribe();

    expect(api.createSubscription).toHaveBeenCalledWith(3, { planId: 2 });
    expect(api.createCheckoutSession).toHaveBeenCalledWith(3);
  });

  it('pendiente con el mismo plan reutiliza la suscripción', () => {
    const { store, api } = setup(subscriptionWith('PENDING', 1));

    store.startCheckout({ accountId: 3, planId: 1 }).subscribe();

    expect(api.createSubscription).not.toHaveBeenCalled();
    expect(api.createCheckoutSession).toHaveBeenCalledWith(3);
  });

  it('pendiente con otro plan pide el cambio de plan antes de pagar', () => {
    const { store, api } = setup(subscriptionWith('PENDING', 1));

    expect(store.canChoosePlan()).toBe(true);
    expect(store.catalogMode()).toBe('change');

    store.startCheckout({ accountId: 3, planId: 2 }).subscribe();

    expect(api.createSubscription).toHaveBeenCalledWith(3, { planId: 2 });
    expect(store.subscription()?.planId).toBe(2);
  });

  it.each(['CANCELED', 'EXPIRED'] as const)('%s deja suscribirse otra vez', (status) => {
    const { store, api } = setup(subscriptionWith(status, 1));

    expect(store.catalogMode()).toBe('resubscribe');

    store.startCheckout({ accountId: 3, planId: 1 }).subscribe();

    expect(api.createSubscription).toHaveBeenCalledWith(3, { planId: 1 });
  });

  it.each(['ACTIVE', 'PAST_DUE'] as const)('%s no muestra el catálogo ni cambia de plan', (status) => {
    const { store, api } = setup(subscriptionWith(status, 1));

    expect(store.canChoosePlan()).toBe(false);

    store.startCheckout({ accountId: 3, planId: 2 }).subscribe();

    expect(api.createSubscription).not.toHaveBeenCalled();
    expect(store.checkoutError()).toBe('subscriptions.errors.checkout');
  });
});
