import { faker } from '@faker-js/faker';
import { env } from '@config/env';
import type { NewUser, PaymentInfo, ShippingInfo } from '../customer';

/** Option labels of the checkout state select. */
const STATES = ['California', 'New York', 'Texas', 'Florida', 'Illinois'] as const;

/** Visa test number: never a real card. */
export const TEST_CARD_NUMBER = '4111 1111 1111 1111';

/** Unique per call and per worker (`workerIndex` comes from the `user` fixture); `example.test` is a reserved domain, so no real mail is ever sent. */
function uniqueEmail(workerIndex = 0): string {
  return `qa+w${workerIndex}-${Date.now()}-${faker.string.alphanumeric({ length: 6, casing: 'lower' })}@example.test`;
}

/** @param workerIndex `testInfo.parallelIndex`; goes into the email so parallel workers never collide. */
export function buildUser(overrides: Partial<NewUser> = {}, workerIndex = 0): NewUser {
  return {
    firstName: faker.person.firstName(),
    lastName: faker.person.lastName(),
    email: uniqueEmail(workerIndex),
    password: env.testPassword,
    ...overrides,
  };
}

export function buildShippingInfo(overrides: Partial<ShippingInfo> = {}): ShippingInfo {
  return {
    firstName: faker.person.firstName(),
    lastName: faker.person.lastName(),
    email: uniqueEmail(),
    address: faker.location.streetAddress(),
    city: faker.location.city(),
    state: faker.helpers.arrayElement(STATES),
    zip: faker.location.zipCode('#####'),
    phone: faker.string.numeric(10),
    ...overrides,
  };
}

export function buildPaymentInfo(overrides: Partial<PaymentInfo> = {}): PaymentInfo {
  return {
    cardNumber: TEST_CARD_NUMBER,
    cardholderName: faker.person.fullName(),
    expiry: '12/30',
    cvv: '123',
    ...overrides,
  };
}
