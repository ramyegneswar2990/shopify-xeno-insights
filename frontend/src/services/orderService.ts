import axios from 'axios';
import { Order, OrderFilterParams, OrderListResponse } from '../types/order';
import { API_BASE_URL } from '../config';

const ORDER_API = `${API_BASE_URL}/orders`;

export const orderService = {
  getOrders: async (params: OrderFilterParams = {}): Promise<OrderListResponse> => {
    try {
      const response = await axios.get(ORDER_API, { params });
      return response.data;
    } catch (error) {
      console.error('Error fetching orders:', error);
      throw error;
    }
  },

  getOrder: async (id: string): Promise<Order> => {
    try {
      const response = await axios.get(`${ORDER_API}/${id}`);
      return response.data;
    } catch (error) {
      console.error(`Error fetching order ${id}:`, error);
      throw error;
    }
  },

  createOrder: async (orderData: Partial<Order>): Promise<Order> => {
    try {
      const response = await axios.post(ORDER_API, orderData);
      return response.data;
    } catch (error) {
      console.error('Error creating order:', error);
      throw error;
    }
  },

  updateOrder: async (id: string, orderData: Partial<Order>): Promise<Order> => {
    try {
      const response = await axios.put(`${ORDER_API}/${id}`, orderData);
      return response.data;
    } catch (error) {
      console.error(`Error updating order ${id}:`, error);
      throw error;
    }
  },

  cancelOrder: async (id: string): Promise<Order> => {
    try {
      const response = await axios.post(`${ORDER_API}/${id}/cancel`);
      return response.data;
    } catch (error) {
      console.error(`Error cancelling order ${id}:`, error);
      throw error;
    }
  },

  // Add more methods as needed
};
