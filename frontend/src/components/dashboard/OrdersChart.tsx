import React from 'react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  BarChart,
  Bar,
  ComposedChart
} from 'recharts';
import { ChartDataPoint } from '../../types';
import { format, parseISO } from 'date-fns';

interface OrdersChartProps {
  data: ChartDataPoint[];
}

const OrdersChart: React.FC<OrdersChartProps> = ({ data }) => {
  // Transform data for better display
  const transformedData = data.map(item => ({
    ...item,
    date: format(parseISO(item.date), 'MMM dd'),
    revenue: Number(item.revenue.toFixed(2)),
  }));

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-white p-4 border border-gray-200 rounded-lg shadow-lg">
          <p className="font-medium text-gray-900 mb-2">{label}</p>
          <div className="space-y-1">
            <p className="flex items-center text-sm">
              <span className="w-3 h-3 bg-blue-500 rounded-full mr-2"></span>
              Orders: <span className="font-medium ml-1">{payload[0]?.value}</span>
            </p>
            <p className="flex items-center text-sm">
              <span className="w-3 h-3 bg-green-500 rounded-full mr-2"></span>
              Revenue: <span className="font-medium ml-1">${payload[1]?.value}</span>
            </p>
          </div>
        </div>
      );
    }
    return null;
  };

  if (!data || data.length === 0) {
    return (
      <div className="flex items-center justify-center h-64 text-gray-500">
        <div className="text-center">
          <div className="text-4xl mb-2">📊</div>
          <p>No order data available</p>
          <p className="text-sm mt-1">Connect your Shopify store to see analytics</p>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full h-80">
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart
          data={transformedData}
          margin={{
            top: 20,
            right: 30,
            left: 20,
            bottom: 5,
          }}
        >
          <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
          <XAxis 
            dataKey="date" 
            tick={{ fontSize: 12, fill: '#6b7280' }}
            axisLine={{ stroke: '#e5e7eb' }}
          />
          <YAxis 
            yAxisId="orders"
            orientation="left"
            tick={{ fontSize: 12, fill: '#6b7280' }}
            axisLine={{ stroke: '#e5e7eb' }}
          />
          <YAxis 
            yAxisId="revenue"
            orientation="right"
            tick={{ fontSize: 12, fill: '#6b7280' }}
            axisLine={{ stroke: '#e5e7eb' }}
            tickFormatter={(value) => `$${value}`}
          />
          <Tooltip content={<CustomTooltip />} />
          <Legend 
            wrapperStyle={{ fontSize: '14px', color: '#6b7280' }}
          />
          
          {/* Revenue bars */}
          <Bar
            yAxisId="revenue"
            dataKey="revenue"
            fill="#22c55e"
            fillOpacity={0.6}
            name="Revenue ($)"
            radius={[2, 2, 0, 0]}
          />
          
          {/* Orders line */}
          <Line
            yAxisId="orders"
            type="monotone"
            dataKey="orders"
            stroke="#3b82f6"
            strokeWidth={3}
            dot={{ fill: '#3b82f6', strokeWidth: 2, r: 4 }}
            activeDot={{ r: 6, stroke: '#3b82f6', strokeWidth: 2 }}
            name="Orders"
          />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
};

export default OrdersChart;
