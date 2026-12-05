export interface CustomerAccountAddress {
  id: string;
  firstName: string | null;
  lastName: string | null;
  company: string | null;
  address1: string | null;
  address2: string | null;
  city: string | null;
  province: string | null;
  zoneCode: string | null;
  zip: string | null;
  country: string | null;
  countryCode: string | null;
  phoneNumber: string | null;
  formatted: string[];
  isDefault: boolean;
}

export interface CustomerAccountOrder {
  id: string;
  name: string;
  confirmationNumber: string | null;
  createdAt: string;
  processedAt: string | null;
  financialStatus: string | null;
  fulfillmentStatus: string;
  totalPrice: { amount: string; currencyCode: string };
  statusPageUrl: string | null;
}

export interface CustomerAccountProfile {
  id: string;
  displayName: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  addresses: CustomerAccountAddress[];
  orders: CustomerAccountOrder[];
}

export interface CustomerAccountContext {
  enabled: boolean;
  authenticated: boolean;
  customer: CustomerAccountProfile | null;
  error?: string;
}

export const EMPTY_CUSTOMER_ACCOUNT: CustomerAccountContext = {
  enabled: false,
  authenticated: false,
  customer: null,
};
