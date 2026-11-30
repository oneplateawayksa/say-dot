export type SubscriptionService = {
  startTrialOrSubscribe: (plan: 'year' | 'month') => Promise<{ active: true }>;
  restore: () => Promise<{ active: boolean }>;
  isActive: () => boolean;
};

let mockActive = false;

/** Local mock — no RevenueCat / IAP until keys exist. */
export const localSubscription: SubscriptionService = {
  async startTrialOrSubscribe() {
    mockActive = true;
    return { active: true };
  },
  async restore() {
    return { active: mockActive };
  },
  isActive() {
    return mockActive;
  },
};

export const subscriptionService = localSubscription;
