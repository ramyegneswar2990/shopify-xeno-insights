import axios from 'axios';
import { Customer, CustomerFilterParams, CustomerListResponse } from '../types/customer';
import { API_BASE_URL } from '../config';

const CUSTOMER_API = `${API_BASE_URL}/customers`;

export const customerService = {
  getCustomers: async (params: CustomerFilterParams = {}): Promise<CustomerListResponse> => {
    try {
      const response = await axios.get(CUSTOMER_API, { params });
      return response.data;
    } catch (error) {
      console.error('Error fetching customers:', error);
      throw error;
    }
  },

  getCustomer: async (id: string): Promise<Customer> => {
    try {
      const response = await axios.get(`${CUSTOMER_API}/${id}`);
      return response.data;
    } catch (error) {
      console.error(`Error fetching customer ${id}:`, error);
      throw error;
    }
  },

  createCustomer: async (customerData: Partial<Customer>): Promise<Customer> => {
    try {
      const response = await axios.post(CUSTOMER_API, customerData);
      return response.data;
    } catch (error) {
      console.error('Error creating customer:', error);
      throw error;
    }
  },

  updateCustomer: async (id: string, customerData: Partial<Customer>): Promise<Customer> => {
    try {
      const response = await axios.put(`${CUSTOMER_API}/${id}`, customerData);
      return response.data;
    } catch (error) {
      console.error(`Error updating customer ${id}:`, error);
      throw error;
    }
  },

  deleteCustomer: async (id: string): Promise<void> => {
    try {
      await axios.delete(`${CUSTOMER_API}/${id}`);
    } catch (error) {
      console.error(`Error deleting customer ${id}:`, error);
      throw error;
    }
  },

  // Add more methods as needed
};
