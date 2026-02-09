import React from 'react';
import { BarChart2 } from 'lucide-react';

const AnalyticsScreenPlaceholder: React.FC = () => {
    return (
        <div className="flex flex-col items-center justify-center h-full bg-gray-50 dark:bg-background-dark p-6 text-center animate-fade-in">
            <div className="w-20 h-20 bg-blue-100 dark:bg-blue-900/20 rounded-full flex items-center justify-center mb-6">
                <BarChart2 size={40} className="text-blue-600 dark:text-blue-400" />
            </div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">Analytics Dashboard</h1>
            <p className="text-gray-500 dark:text-gray-400 max-w-xs">
                Detailed insights and performance metrics for your posts are coming soon.
            </p>
            <div className="mt-8 px-4 py-2 bg-blue-50 dark:bg-blue-900/10 text-blue-600 dark:text-blue-400 text-xs font-mono rounded-lg border border-blue-100 dark:border-blue-900/30">
                Status: In Development
            </div>
        </div>
    );
};

export default AnalyticsScreenPlaceholder;
