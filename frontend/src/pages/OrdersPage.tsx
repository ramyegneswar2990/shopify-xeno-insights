import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { OrderStatus } from '../types/order';
import { Order, OrdersResponse } from '../types';
import { Column } from '../components/common/DataTable';
import { apiService } from '../services/api';
import { DataTable } from '../components/common/DataTable';
import { Button } from '../components/common/Button';
import { Select } from '../components/common/Select';
import { format } from 'date-fns';

export const OrdersPage = () => {
  const { currentUser } = useAuth();
  const [orders, setOrders] = useState<Array<Order & { customer?: { firstName?: string; lastName?: string } }>>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<OrderStatus | 'all'>('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const itemsPerPage = 10;

  useEffect(() => {
    const fetchOrders = async () => {
      if (!currentUser?.tenantId) return;
      
      try {
        setLoading(true);
        const response = await apiService.getOrders({
          page: currentPage,
          limit: itemsPerPage,
          status: statusFilter === 'all' ? undefined : statusFilter,
        });
        setOrders(response.orders || []);
        setTotalPages(response.pagination?.totalPages || 1);
      } catch (error) {
        console.error('Failed to fetch orders:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchOrders();
  }, [currentPage, statusFilter, currentUser?.tenantId]);

  const statusBadge = (status: string) => {
    const statusClasses: Record<string, string> = {
      'PENDING': 'bg-yellow-100 text-yellow-800',
      'PAID': 'bg-blue-100 text-blue-800',
      'FULFILLED': 'bg-green-100 text-green-800',
      'CANCELLED': 'bg-red-100 text-red-800',
      'REFUNDED': 'bg-purple-100 text-purple-800',
    };

    return (
      <span className={`px-2 py-1 text-xs font-medium rounded-full ${statusClasses[status]}`}>
        {status}
      </span>
    );
  };

  const columns: Column<Order>[] = [
    {
      header: 'Order',
      accessor: (order) => `#${order.orderNumber || order.id.slice(-6)}`,
    },
    {
      header: 'Customer',
      accessor: (order) => {
        if (order.customer) {
          return `${order.customer.firstName || ''} ${order.customer.lastName || ''}`.trim() || 'Guest';
        }
        return order.email || 'Guest';
      },
    },
    {
      header: 'Date',
      accessor: (order) => format(new Date(order.createdAt), 'MMM d, yyyy'),
    },
    {
      header: 'Status',
      accessor: (order) => statusBadge(order.financialStatus || 'PENDING'),
    },
    {
      header: 'Total',
      accessor: (order) => `$${order.totalPrice?.toFixed(2) || '0.00'}`,
    },
    {
      header: 'Actions',
      accessor: (order) => (
        <div className="flex space-x-2">
          <Button 
            size="sm" 
            variant="outline" 
            onClick={() => handleViewOrder(order.id)}
          >
            View
          </Button>
        </div>
      ),
    },
  ];

  const handleViewOrder = (orderId: string) => {
    // Navigate to order detail page
    console.log('View order:', orderId);
    // You can implement navigation here, for example:
    // navigate(`/orders/${orderId}`);
  };

  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">Orders</h1>
        <div className="flex items-center space-x-4">
          <Select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as OrderStatus | 'all')}
            className="w-48"
            options={[
              { value: 'all', label: 'All Statuses' },
              ...Object.values(OrderStatus).map(status => ({
                value: status,
                label: status
              }))
            ]}
          />
          <Button>Create Order</Button>
        </div>
      </div>

      <div className="bg-white rounded-lg shadow">
        <DataTable
          columns={columns}
          data={orders}
          loading={loading}
          currentPage={currentPage}
          totalPages={totalPages}
          onPageChange={setCurrentPage}
          emptyMessage="No orders found"
        />
      </div>
    </div>
  );
};

export default OrdersPage;
