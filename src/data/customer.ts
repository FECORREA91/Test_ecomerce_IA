/** Registration form data. */
export interface NewUser {
  readonly firstName: string;
  readonly lastName: string;
  readonly email: string;
  readonly password: string;
}

export interface ShippingInfo {
  readonly firstName: string;
  readonly lastName: string;
  readonly email: string;
  readonly address: string;
  readonly city: string;
  /** Option label of the state select: California, New York, Texas, Florida or Illinois. */
  readonly state: string;
  readonly zip: string;
  readonly phone: string;
}

export interface PaymentInfo {
  readonly cardNumber: string;
  readonly cardholderName: string;
  /** MM/YY */
  readonly expiry: string;
  readonly cvv: string;
}
