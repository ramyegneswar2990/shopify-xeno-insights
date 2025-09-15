import React from 'react';
import { ChartCardProps } from '../../types';

const ChartCard: React.FC<ChartCardProps> = ({ title, children, className = '' }) => {
  return (
    <div className={`card ${className} animate-slide-up`}>
      <div className="mb-6">
        <h3 className="text-lg font-semibold text-gray-900">{title}</h3>
      </div>
      <div className="w-full h-full">
        {children}
      </div>
    </div>
  );
};

export default ChartCard;
