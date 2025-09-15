import React, { useState, useEffect } from 'react';
import { 
  Users, 
  ShoppingCart, 
  DollarSign, 
  Package,
  TrendingUp,
  Calendar,
  Clock,
  RefreshCw
} from 'lucide-react';
import { apiService } from '../../services/api';
import { DashboardOverview, Customer, ChartDataPoint } from '../../types';
import MetricCard from '../common/MetricCard';
import ChartCard from '../common/ChartCard';
import LoadingSpinner from '../common/LoadingSpinner';
import OrdersChart from './OrdersChart';
import TopCustomersTable from './TopCustomersTable';
import RevenueChart from './RevenueChart';
import toast from 'react-hot-toast';

const Dashboard: React.FC = () => {
  const [overview, setOverview] = useState<DashboardOverview | null>(null);
  const [topCustomers, setTopCustomers] = useState<Customer[]>([]);
  const [chartData, setChartData] = useState<ChartDataPoint[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchDashboardData = async () => {
    try {
      const [overviewRes, customersRes, chartRes] = await Promise.all([
        apiService.getDashboardOverview(),
        apiService.getTopCustomers(5),
        apiService.getOrdersChart({ period: '30d', groupBy: 'day' })
      ]);

      setOverview(overviewRes.overview);
      setTopCustomers(customersRes.topCustomers);
      setChartData(chartRes.chartData);
    } catch (error) {
      console.error('Failed to fetch dashboard data:', error);
      toast.error('Failed to load dashboard data');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await fetchDashboardData();
    toast.success('Dashboard refreshed');
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  if (loading && !overview) {
    return (
      <div className="flex items-center justify-center h-64">
        <LoadingSpinner size="lg" text="Loading dashboard..." />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Dashboard Overview</h1>
          <p className="mt-1 text-sm text-gray-500">
            Welcome back! Here's what's happening with your store.
          </p>
        </div>
        <div className="mt-4 sm:mt-0 flex items-center space-x-3">
          <div className="flex items-center text-sm text-gray-500">
            <Clock className="h-4 w-4 mr-1" />
            Last updated: {new Date().toLocaleString()}
          </div>
          <button
            onClick={handleRefresh}
            disabled={refreshing}
            className="btn-secondary flex items-center space-x-2"
          >
            <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Metrics Grid */}
      {overview && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <MetricCard
            title="Total Customers"
            value={overview.totalCustomers}
            icon={<Users className="h-6 w-6" />}
            color="blue"
          />
          <MetricCard
            title="Total Orders"
            value={overview.totalOrders}
            icon={<ShoppingCart className="h-6 w-6" />}
            color="green"
            change={overview.monthlyOrders > 0 ? 12.5 : 0}
          />
          <MetricCard
            title="Total Revenue"
            value={overview.totalRevenue}
            icon={<DollarSign className="h-6 w-6" />}
            color="purple"
            change={8.3}
          />
          <MetricCard
            title="Products"
            value={overview.totalProducts}
            icon={<Package className="h-6 w-6" />}
            color="yellow"
          />
        </div>
      )}

      {/* Additional Metrics Row */}
      {overview && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <MetricCard
            title="Monthly Orders"
            value={overview.monthlyOrders}
            icon={<Calendar className="h-6 w-6" />}
            color="green"
            change={overview.weeklyOrders > 0 ? 15.2 : 0}
          />
          <MetricCard
            title="Weekly Orders"
            value={overview.weeklyOrders}
            icon={<TrendingUp className="h-6 w-6" />}
            color="blue"
          />
          <MetricCard
            title="Avg Order Value"
            value={overview.totalOrders > 0 ? overview.totalRevenue / overview.totalOrders : 0}
            icon={<DollarSign className="h-6 w-6" />}
            color="purple"
            change={5.7}
          />
        </div>
      )}

      {/* Charts and Tables */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Orders Chart */}
        <ChartCard title="Orders & Revenue (Last 30 Days)">
          <OrdersChart data={chartData} />
        </ChartCard>

        {/* Revenue Analytics */}
        <ChartCard title="Revenue Analytics">
          <RevenueChart />
        </ChartCard>
      </div>

      {/* Bottom Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Top Customers */}
        <div className="lg:col-span-2">
          <ChartCard title="Top 5 Customers by Spend">
            <TopCustomersTable customers={topCustomers} />
          </ChartCard>
        </div>

        {/* Quick Stats */}
        <div className="space-y-6">
          <ChartCard title="Quick Stats">
            <div className="space-y-4">
              <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                <span className="text-sm font-medium text-gray-700">Customer Retention</span>
                <span className="text-sm font-bold text-green-600">78%</span>
              </div>
              <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                <span className="text-sm font-medium text-gray-700">Cart Abandonment</span>
                <span className="text-sm font-bold text-red-600">32%</span>
              </div>
              <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                <span className="text-sm font-medium text-gray-700">Return Customers</span>
                <span className="text-sm font-bold text-blue-600">45%</span>
              </div>
              <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                <span className="text-sm font-medium text-gray-700">Mobile Orders</span>
                <span className="text-sm font-bold text-purple-600">67%</span>
              </div>
            </div>
          </ChartCard>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
