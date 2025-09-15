import React from 'react';
import { Customer } from '../../types';
import { User, Mail, DollarSign, ShoppingBag } from 'lucide-react';
import { format } from 'date-fns';

interface TopCustomersTableProps {
  customers: Customer[];
}

const TopCustomersTable: React.FC<TopCustomersTableProps> = ({ customers }) => {
  const formatCustomerName = (customer: Customer): string => {
    if (customer.firstName && customer.lastName) {
      return `${customer.firstName} ${customer.lastName}`;
    } else if (customer.firstName) {
      return customer.firstName;
    } else if (customer.email) {
      return customer.email.split('@')[0];
    }
    return 'Anonymous Customer';
  };

  const getRankColor = (index: number): string => {
    const colors = [
      'bg-yellow-100 text-yellow-800 border-yellow-300', // 1st place - gold
      'bg-gray-100 text-gray-800 border-gray-300',       // 2nd place - silver
      'bg-orange-100 text-orange-800 border-orange-300', // 3rd place - bronze
      'bg-blue-100 text-blue-800 border-blue-300',       // 4th place
      'bg-purple-100 text-purple-800 border-purple-300', // 5th place
    ];
    return colors[index] || 'bg-gray-100 text-gray-800 border-gray-300';
  };

  const getRankIcon = (index: number): string => {
    const icons = ['🥇', '🥈', '🥉', '4️⃣', '5️⃣'];
    return icons[index] || '🏆';
  };

  if (!customers || customers.length === 0) {
    return (
      <div className="flex items-center justify-center h-48 text-gray-500">
        <div className="text-center">
          <User className="h-12 w-12 mx-auto mb-2 text-gray-300" />
          <p className="text-lg font-medium">No customer data</p>
          <p className="text-sm">Sync your Shopify store to see top customers</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {customers.map((customer, index) => (
        <div
          key={customer.id}
          className="flex items-center justify-between p-4 bg-gradient-to-r from-white to-gray-50 rounded-lg border border-gray-200 hover:shadow-md transition-shadow duration-200"
        >
          {/* Rank and Customer Info */}
          <div className="flex items-center space-x-4 flex-1">
            {/* Rank Badge */}
            <div className={`flex items-center justify-center w-10 h-10 rounded-full border-2 ${getRankColor(index)}`}>
              <span className="text-lg font-bold">{getRankIcon(index)}</span>
            </div>

            {/* Customer Details */}
            <div className="flex-1 min-w-0">
              <div className="flex items-center space-x-2">
                <h4 className="text-sm font-semibold text-gray-900 truncate">
                  {formatCustomerName(customer)}
                </h4>
                <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${getRankColor(index)}`}>
                  #{index + 1}
                </span>
              </div>
              
              {customer.email && (
                <div className="flex items-center text-xs text-gray-500 mt-1">
                  <Mail className="h-3 w-3 mr-1" />
                  <span className="truncate">{customer.email}</span>
                </div>
              )}
              
              <div className="flex items-center text-xs text-gray-500 mt-1">
                <span>Customer since {format(new Date(customer.createdAt), 'MMM yyyy')}</span>
              </div>
            </div>
          </div>

          {/* Stats */}
          <div className="flex items-center space-x-6 text-right">
            {/* Total Spent */}
            <div className="flex flex-col items-end">
              <div className="flex items-center text-lg font-bold text-gray-900">
                <DollarSign className="h-4 w-4 text-green-600 mr-1" />
                ${customer.totalSpent.toLocaleString()}
              </div>
              <span className="text-xs text-gray-500">Total Spent</span>
            </div>

            {/* Order Count */}
            <div className="flex flex-col items-end">
              <div className="flex items-center text-lg font-bold text-gray-900">
                <ShoppingBag className="h-4 w-4 text-blue-600 mr-1" />
                {customer.ordersCount}
              </div>
              <span className="text-xs text-gray-500">Orders</span>
            </div>

            {/* Average Order Value */}
            <div className="flex flex-col items-end">
              <div className="text-lg font-bold text-gray-900">
                ${customer.ordersCount > 0 
                  ? (customer.totalSpent / customer.ordersCount).toFixed(0)
                  : '0'
                }
              </div>
              <span className="text-xs text-gray-500">Avg Order</span>
            </div>
          </div>
        </div>
      ))}

      {/* Summary Stats */}
      <div className="mt-6 p-4 bg-gradient-to-r from-primary-50 to-blue-50 rounded-lg border border-primary-200">
        <div className="grid grid-cols-3 gap-4 text-center">
          <div>
            <div className="text-2xl font-bold text-primary-700">
              ${customers.reduce((sum, customer) => sum + customer.totalSpent, 0).toLocaleString()}
            </div>
            <div className="text-sm text-primary-600">Total Revenue from Top 5</div>
          </div>
          <div>
            <div className="text-2xl font-bold text-primary-700">
              {customers.reduce((sum, customer) => sum + customer.ordersCount, 0)}
            </div>
            <div className="text-sm text-primary-600">Total Orders</div>
          </div>
          <div>
            <div className="text-2xl font-bold text-primary-700">
              ${customers.length > 0 
                ? (customers.reduce((sum, customer) => sum + customer.totalSpent, 0) / customers.length).toFixed(0)
                : '0'
              }
            </div>
            <div className="text-sm text-primary-600">Avg Customer Value</div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TopCustomersTable;
