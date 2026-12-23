import type { PaymentInfo, ShippingInfo } from '../data/customer';
import type { ShippingMethod } from '../data/pricing';
import { Click } from '../interactions/Click';
import { Enter } from '../interactions/Enter';
import { Check, Select } from '../interactions/Form';
import { Task } from '../screenplay/Activity';
import type { Activity } from '../screenplay/Activity';
import { CheckoutUI } from '../ui/CheckoutUI';

export const ChooseShipping = {
  method: (method: ShippingMethod): Activity =>
    Task.where(`chooses ${method} shipping`, Check.the(CheckoutUI.shippingMethodOption(method))),
};

export const FillShippingAddress = {
  with: (info: ShippingInfo): Activity =>
    Task.where(
      'fills the shipping address',
      Enter.theValue(info.firstName).into(CheckoutUI.firstNameInput),
      Enter.theValue(info.lastName).into(CheckoutUI.lastNameInput),
      Enter.theValue(info.email).into(CheckoutUI.emailInput),
      Enter.theValue(info.address).into(CheckoutUI.addressInput),
      Enter.theValue(info.city).into(CheckoutUI.cityInput),
      Select.option(info.state).from(CheckoutUI.stateSelect),
      Enter.theValue(info.zip).into(CheckoutUI.zipInput),
      Enter.theValue(info.phone).into(CheckoutUI.phoneInput),
    ),
};

export const FillPaymentDetails = {
  /** Card data never reaches a step title (`masked`). */
  with: (info: PaymentInfo): Activity =>
    Task.where(
      'fills the card details',
      Enter.theValue(info.cardNumber, { masked: true }).into(CheckoutUI.cardNumberInput),
      Enter.theValue(info.cardholderName, { masked: true }).into(CheckoutUI.cardholderNameInput),
      Enter.theValue(info.expiry, { masked: true }).into(CheckoutUI.expiryInput),
      Enter.theValue(info.cvv, { masked: true }).into(CheckoutUI.cvvInput),
    ),
};

export const ContinueToPayment = (): Activity =>
  Task.where('continues to payment', Click.on(CheckoutUI.continueToPaymentButton));

export const ContinueToReview = (): Activity =>
  Task.where('continues to review', Click.on(CheckoutUI.continueToReviewButton));

export const PlaceOrder = (): Activity =>
  Task.where('places the order', Click.on(CheckoutUI.placeOrderButton));

export const Checkout = {
  /** Runs the three steps (Shipping -> Payment -> Review) with the given data and places the order. */
  completeWith: (
    shipping: ShippingInfo,
    payment: PaymentInfo,
    method: ShippingMethod = 'standard',
  ): Activity =>
    Task.where(
      `completes the checkout with ${method} shipping`,
      FillShippingAddress.with(shipping),
      ChooseShipping.method(method),
      ContinueToPayment(),
      FillPaymentDetails.with(payment),
      ContinueToReview(),
      PlaceOrder(),
    ),
};
