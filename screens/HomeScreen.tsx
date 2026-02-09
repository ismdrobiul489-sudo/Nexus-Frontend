import React, { useState, useEffect, useCallback } from 'react';
import { Plus, Activity, CheckCircle, AlertCircle, Clock, FileText, ChevronRight, HardDrive } from 'lucide-react';
import { storageService, STORAGE_EVENT } from '../services/storageService';
import { monitoringService } from '../services/monitoringService';

// Interfaces
interface LogItem {
    id: string;
    status: 'SUCCESS' | 'FAILED' | 'QUEUED';
    title: string;
    details: string;
    time: string;
    destination: string;
}

interface HomeScreenProps {
    onNavigate?: (screen: string) => void;
}

// Helper for relative future time
const getTimeUntil = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = date.getTime() - now.getTime();

    if (diffMs < 0) return 'Overdue';

    const minutes = Math.floor(diffMs / 60000);
    if (minutes < 60) return `in ${minutes}m`;

    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `in ${hours}h ${minutes % 60}m`;

    return date.toLocaleDateString();
};

// Helper for relative time
const getTimeAgo = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const seconds = Math.floor((now.getTime() - date.getTime()) / 1000);

    if (seconds < 60) return 'Just now';

    const minutes = Math.floor(seconds / 60);
    if (minutes < 60) return `${minutes}m ago`;

    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours}h ago`;

    const days = Math.floor(hours / 24);
    return `${days}d ago`;
};



const HomeScreen: React.FC<HomeScreenProps> = ({ onNavigate }) => {
    // 2. State Management
    const [postedCount, setPostedCount] = useState(0);
    const [pendingCount, setPendingCount] = useState(0);
    const [successRate, setSuccessRate] = useState(0);
    const [nextPostTime, setNextPostTime] = useState('--:--');

    // UI States
    const [logs, setLogs] = useState<LogItem[]>([]);

    // 3. Essential Function A: fetchDashboardData
    const fetchDashboardData = useCallback(async () => {
        try {
            // Fetch Real-Time Stats from Backend
            const stats = await monitoringService.getSystemStats();

            if (stats && stats.jobs) {
                setPostedCount(stats.jobs.total_success);
                setPendingCount(stats.jobs.pending + stats.jobs.currently_processing);

                const totalFinished = stats.jobs.total_success + stats.jobs.total_failed;
                const rate = totalFinished > 0 ? Math.round((stats.jobs.total_success / totalFinished) * 100) : 100;
                setSuccessRate(rate);

                if (stats.next_scheduled_job) {
                    setNextPostTime(getTimeUntil(stats.next_scheduled_job));
                } else if (stats.jobs.currently_processing > 0) {
                    setNextPostTime("Processing...");
                } else {
                    setNextPostTime("Idle");
                }
            }

            // Fetch Recent Logs (Still local history until full migration)
            const history = storageService.getHistory();
            const recentLogs: LogItem[] = history.slice(0, 5).map(post => ({
                id: post.id,
                status: post.status === 'published' ? 'SUCCESS' :
                    post.status === 'failed' ? 'FAILED' : 'QUEUED',
                title: post.status === 'published' ? 'Posted successfully' :
                    post.status === 'failed' ? 'Publish failed' : 'Post queued',
                details: post.content.length > 40 ? post.content.substring(0, 40) + '...' : post.content,
                time: getTimeAgo(post.generatedAt),
                destination: 'Facebook'
            }));
            setLogs(recentLogs);

        } catch (error) {
            console.error("Failed to fetch dashboard data", error);
        }
    }, []);

    // 3. Essential Function B & C: Initial Load + Polling
    useEffect(() => {
        // Initial Fetch
        fetchDashboardData();

        // Polling Mechanism (60 Seconds)
        const intervalId = setInterval(() => {
            fetchDashboardData();
        }, 60000);

        // Listen for internal storage events
        window.addEventListener(STORAGE_EVENT, fetchDashboardData);

        // Cleanup
        return () => {
            clearInterval(intervalId);
            window.removeEventListener(STORAGE_EVENT, fetchDashboardData);
        };
    }, [fetchDashboardData]);

    // 4. Handle Manual Refresh
    const handleRefresh = async () => {
        // await backgroundService.triggerImmediateCheck();
        await fetchDashboardData();
    };

    return (
        <div className="flex flex-col h-full bg-gray-50 dark:bg-[#101622] text-gray-900 dark:text-white">
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-5 border-b border-gray-100 dark:border-[#3b4354] bg-white dark:bg-[#1C1E21]">
                <div className="flex items-center gap-3">
                    <h1 className="text-xl font-bold">Nexus ASM</h1>
                    <div className="flex items-center gap-1.5 bg-gray-100 dark:bg-[#1F1F1F] px-2 py-1 rounded-full border border-gray-200 dark:border-[#333]">
                        <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
                        <span className="text-[10px] font-medium text-green-400">Online</span>
                    </div>
                </div>
                <button
                    onClick={handleRefresh}
                    className="p-2 hover:bg-gray-100 dark:hover:bg-[#1F1F1F] rounded-full transition-colors text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white"
                    title="Refresh Dashboard"
                >
                    <Activity size={20} />
                </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 pb-24">

                {/* Live Countdown Timer */}


                {/* Execution Logs Navigation Card */}
                <button
                    onClick={() => onNavigate && onNavigate('execution_logs')}
                    className="w-full bg-white dark:bg-[#1F1F1F] border border-gray-200 dark:border-[#2A2A2A] rounded-xl p-3 mb-4 flex items-center justify-between group hover:border-blue-300 dark:hover:border-[#3A3A3A] transition-colors shadow-sm"
                >
                    <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-full bg-blue-900/20 text-blue-400 flex items-center justify-center border border-blue-500/20">
                            <FileText size={18} />
                        </div>
                        <div className="text-left">
                            <h3 className="text-gray-900 dark:text-white font-bold text-sm">Execution Logs & History</h3>
                            <p className="text-[11px] text-gray-500 dark:text-gray-400">View job success, failures & delays</p>
                        </div>
                    </div>
                    <ChevronRight size={18} className="text-gray-400 dark:text-gray-500 group-hover:text-blue-500 dark:group-hover:text-white transition-colors" />
                </button>

                {/* File Manager Navigation Card */}
                <button
                    onClick={() => onNavigate && onNavigate('files')}
                    className="w-full bg-white dark:bg-[#1F1F1F] border border-gray-200 dark:border-[#2A2A2A] rounded-xl p-3 mb-4 flex items-center justify-between group hover:border-purple-300 dark:hover:border-purple-500/30 transition-colors shadow-sm"
                >
                    <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-full bg-purple-900/20 text-purple-400 flex items-center justify-center border border-purple-500/20">
                            <HardDrive size={18} />
                        </div>
                        <div className="text-left">
                            <h3 className="text-gray-900 dark:text-white font-bold text-sm">File Manager</h3>
                            <p className="text-[11px] text-gray-500 dark:text-gray-400">Manage HuggingFace storage files</p>
                        </div>
                    </div>
                    <ChevronRight size={18} className="text-gray-400 dark:text-gray-500 group-hover:text-purple-500 dark:group-hover:text-white transition-colors" />
                </button>

                {/* 4. UI Update: Metrics Grid using State Variables */}
                <div className="grid grid-cols-2 gap-3 mb-6">
                    <MetricCard label="Total Posted Today" value={postedCount} />
                    <MetricCard label="Pending in Queue" value={pendingCount} />
                    <MetricCard label="Success Rate" value={`${successRate}%`} />
                    <MetricCard label="Next Post Time" value={nextPostTime} />
                </div>

                {/* Recent Activity */}
                <div>
                    <h2 className="text-lg font-bold mb-3 flex items-center gap-2 text-gray-800 dark:text-white">
                        <Activity size={18} className="text-gray-500 dark:text-gray-400" />
                        Recent Activity
                    </h2>
                    <div className="space-y-3">
                        {logs.length === 0 ? (
                            <div className="text-center py-6 text-gray-500 bg-white dark:bg-[#1F1F1F] rounded-xl border border-gray-200 dark:border-[#2A2A2A]">
                                <Clock size={20} className="mx-auto mb-2 opacity-50" />
                                <p className="text-xs">No recent activity</p>
                            </div>
                        ) : (
                            logs.map(log => (
                                <LogItemRow key={log.id} item={log} />
                            ))
                        )}
                    </div>
                </div>
            </div>

            {/* FAB */}
            <button
                onClick={() => onNavigate && onNavigate('generator')}
                className="fixed bottom-24 right-5 w-12 h-12 bg-blue-600 rounded-full flex items-center justify-center shadow-lg shadow-blue-900/40 hover:scale-105 transition-transform z-50"
            >
                <Plus size={24} color="white" />
            </button>
        </div>
    );
};

const MetricCard = ({ label, value }: { label: string, value: string | number }) => (
    <div className="bg-white dark:bg-[#1F1F1F] p-3 rounded-xl border border-gray-200 dark:border-[#2A2A2A] flex flex-col justify-center min-h-[80px] shadow-sm">
        <p className="text-2xl font-bold text-gray-900 dark:text-white mb-0.5">{value}</p>
        <p className="text-[10px] text-gray-500 dark:text-gray-400 font-medium">{label}</p>
    </div>
);

const LogItemRow: React.FC<{ item: LogItem }> = ({ item }) => {
    const getIcon = () => {
        switch (item.status) {
            case 'SUCCESS': return <CheckCircle size={20} className="text-green-500" />;
            case 'FAILED': return <AlertCircle size={20} className="text-red-500" />;
            case 'QUEUED': return <Clock size={20} className="text-orange-400" />;
        }
    };

    const getStatusColor = () => {
        switch (item.status) {
            case 'SUCCESS': return 'bg-green-500/10 text-green-500 border-green-500/20';
            case 'FAILED': return 'bg-red-500/10 text-red-500 border-red-500/20';
            case 'QUEUED': return 'bg-orange-500/10 text-orange-500 border-orange-500/20';
        }
    };

    return (
        <div className="flex items-center gap-3 bg-white dark:bg-[#1F1F1F] p-3 rounded-xl border border-gray-200 dark:border-[#2A2A2A] shadow-sm">
            <div className={`w-9 h-9 rounded-full flex items-center justify-center bg-gray-50 dark:bg-[#2A2A2A]`}>
                {getIcon()}
            </div>
            <div className="flex-1 min-w-0">
                <div className="flex justify-between items-center mb-0.5">
                    <h4 className="font-semibold text-sm text-gray-900 dark:text-white truncate mr-2">{item.title}</h4>
                    <span className={`text-[10px] px-1.5 py-0.5 rounded border ${getStatusColor()}`}>
                        {item.status}
                    </span>
                </div>
                <p className="text-[11px] text-gray-500 dark:text-gray-400 truncate">{item.details}</p>
            </div>
            <div className="text-right shrink-0">
                <p className="text-[10px] font-medium text-gray-500 dark:text-gray-500">{item.time}</p>
                <div className="mt-1 inline-block px-1.5 py-0.5 rounded text-[9px] bg-gray-100 dark:bg-[#2A2A2A] text-gray-500 dark:text-gray-400">
                    {item.destination}
                </div>
            </div>
        </div>
    );
};

export default HomeScreen;
