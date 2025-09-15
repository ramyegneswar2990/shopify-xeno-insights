import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { Customer } from '../types/customer';
import { customerService } from '../services/customerService';
import { DataTable } from '../components/common/DataTable';
import { Button } from '../components/common/Button';
import { Input } from '../components/common/Input';

export const CustomersPage = () => {
  const { currentUser } = useAuth();
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const itemsPerPage = 10;

  useEffect(() => {
    const fetchCustomers = async () => {
      if (!currentUser?.tenantId) return;
      
      try {
        setLoading(true);
        const data = await customerService.getCustomers({
          page: currentPage,
          limit: itemsPerPage,
          search: searchTerm,
        });
        setCustomers(data.items);
        setTotalPages(Math.ceil(data.total / itemsPerPage));
      } catch (error) {
        console.error('Failed to fetch customers:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchCustomers();
  }, [currentPage, searchTerm, currentUser?.tenantId]);

  const columns = [
    { header: 'Name', accessor: (customer: Customer) => `${customer.firstName} ${customer.lastName}` },
    { header: 'Email', accessor: 'email' },
    { header: 'Phone', accessor: 'phone' },
    { header: 'Orders', accessor: 'ordersCount' },
    { header: 'Total Spent', accessor: (customer: Customer) => `$${customer.totalSpent?.toFixed(2) || '0.00'}` },
    {
      header: 'Actions',
      accessor: (customer: Customer) => (
        <div className="flex space-x-2">
          <Button size="sm" variant="outline">View</Button>
          <Button size="sm" variant="outline">Edit</Button>
        </div>
      ),
    },
  ];

  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">Customers</h1>
        <div className="flex space-x-4">
          <Input
            type="text"
            placeholder="Search customers..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-64"
          />
          <Button>Add Customer</Button>
        </div>
      </div>

      <div className="bg-white rounded-lg shadow">
        <DataTable
          columns={columns}
          data={customers}
          loading={loading}
          currentPage={currentPage}
          totalPages={totalPages}
          onPageChange={setCurrentPage}
          emptyMessage="No customers found"
        />
      </div>
    </div>
  );
};

export default CustomersPage;
