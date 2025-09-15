export interface Customer {
  id: string;
  shopifyCustomerId: string;
  email: string;
  firstName: string;
  lastName: string;
  phone?: string;
  acceptsMarketing: boolean;
  totalSpent: number;
  ordersCount: number;
  state?: string;
  note?: string;
  tags?: string[];
  addresses?: Address[];
  createdAt: string;
  updatedAt: string;
  shopifyCreatedAt?: string;
  shopifyUpdatedAt?: string;
  tenantId: string;
}

export interface Address {
  id?: string;
  firstName?: string;
  lastName?: string;
  company?: string;
  address1?: string;
  address2?: string;
  city?: string;
  province?: string;
  country?: string;
  zip?: string;
  phone?: string;
  name?: string;
  provinceCode?: string;
  countryCode?: string;
  countryName?: string;
  default?: boolean;
}

export interface CustomerListResponse {
  items: Customer[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface CustomerFilterParams {
  page?: number;
  limit?: number;
  search?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}
