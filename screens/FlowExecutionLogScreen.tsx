import React, { useState, useEffect, useCallback } from 'react';
import { ArrowLeft, CheckCircle, XCircle, Clock, AlertTriangle, FileText, Server, Brain, RefreshCw, Loader2 } from 'lucide-react';
import { storageService, STORAGE_EVENT } from '../services/storageService';
import { Job, FlowConfig } from '../types';

// Re-using the LogEntry interface for display mapping
export interface LogEntry {
    id: string;
    timestamp: string;
    flowName: string;
    modelUsed: string;
    status: 'SUCCESS' | 'SKIPPED' | 'FAILED' | 'DELAYED' | 'PENDING';
    reason: string;
    details?: string[]; // Detailed logs
    platform: 'Facebook' | 'Gemini' | 'Scheduler';
}

interface FlowExecutionLogScreenProps {
    onBack: () => void;
}

const FlowExecutionLogScreen: React.FC<FlowExecutionLogScreenProps> = ({ onBack }) => {
    const [logs, setLogs] = useState<LogEntry[]>([]);
    const [refreshing, setRefreshing] = useState(false);

    // --- 1. Core Data Fetching Logic (Silent) ---
    // This function updates the data without triggering the loading spinner,
    // making it suitable for auto-refreshing in the background.
    const fetchLogs = useCallback(() => {
        const jobs: Job[] = storageService.getJobs();
        const assistants: FlowConfig[] = storageService.getAssistants();

        const mappedLogs: LogEntry[] = jobs.map(job => {
            // 1. Resolve Flow Name
            let flowName = 'System Task';
            if (job.payload?.flowId) {
                const assistant = assistants.find(a => a.id === job.payload.flowId);
                flowName = assistant ? assistant.name : 'Deleted Flow';
            } else if (job.type === 'RSS_FETCH') {
                flowName = 'RSS Fetcher';
            } else if (job.type === 'FB_PUBLISH') {
                flowName = 'Facebook Publisher';
            } else if (job.type === 'AI_GENERATE') {
                const mode = job.payload?.mode;
                const topic = job.payload?.topic;
                flowName = mode === 'topic' ? `Topic: ${topic || 'Unknown'}` : 'AI Generator';
            }

            // 2. Map Status
            let status: LogEntry['status'] = 'SUCCESS';
            switch (job.status) {
                case 'failed': status = 'FAILED'; break;
                case 'delayed': status = 'DELAYED'; break;
                case 'skipped': status = 'SKIPPED'; break;
                case 'pending': status = 'PENDING'; break;
                default: status = 'SUCCESS';
            }

            // 3. Determine Platform
            let platform: LogEntry['platform'] = 'Scheduler';
            if (job.type === 'AI_GENERATE') platform = 'Gemini';
            if (job.type === 'FB_PUBLISH') platform = 'Facebook';

            const settings = storageService.getSettings();

            // 4. Reason / Details
            let reason = job.error || 'Executed successfully.';
            if (job.status === 'pending') {
                const timeZone = settings.timeZone || 'Asia/Dhaka';
                const scheduledTime = job.scheduledAt ? new Date(job.scheduledAt).toLocaleTimeString('en-US', { timeZone, hour: '2-digit', minute: '2-digit', hour12: true }) : 'Future';
                reason = `Scheduled for ${scheduledTime}`;
            }

            // Use last log as reason if available and no error
            if (job.executionLogs && job.executionLogs.length > 0 && !job.error) {
                reason = job.executionLogs[job.executionLogs.length - 1];
            }

            return {
                id: job.id,
                timestamp: job.createdAt || new Date().toISOString(),
                flowName,
                modelUsed: '-',
                status,
                reason,
                details: job.executionLogs, // Pass logs
                platform
            };
        });

        // Sort by Timestamp (Newest First)
        mappedLogs.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

        setLogs(mappedLogs);
    }, []);

    // --- 2. Manual Refresh Handler (Visual) ---
    // Triggers the fetch and manages the spinner state for user feedback.
    const handleManualRefresh = () => {
        setRefreshing(true);
        fetchLogs();
        // Simulate a small network delay for better UX
        setTimeout(() => {
            setRefreshing(false);
        }, 800);
    };

    // --- 3. Auto-Refresh Lifecycle ---
    useEffect(() => {
        // Initial Fetch on Mount (simulating useFocusEffect)
        fetchLogs();

        // Listen for background updates from storageService
        window.addEventListener(STORAGE_EVENT, fetchLogs);

        // Polling Interval: Refresh every 5 seconds to ensure "Live" status updates
        // This makes the screen feel dynamic as jobs move from Pending -> Success
        const intervalId = setInterval(fetchLogs, 5000);

        return () => {
            window.removeEventListener(STORAGE_EVENT, fetchLogs);
            clearInterval(intervalId);
        };
    }, [fetchLogs]);

    // --- Helpers ---
    const getStatusColor = (status: string) => {
        switch (status) {
            case 'SUCCESS': return 'text-green-500 bg-green-500/10 border-green-500/20';
            case 'FAILED': return 'text-red-500 bg-red-500/10 border-red-500/20';
            case 'DELAYED': return 'text-orange-500 bg-orange-500/10 border-orange-500/20';
            case 'PENDING': return 'text-blue-500 bg-blue-500/10 border-blue-500/20';
            case 'SKIPPED': return 'text-gray-500 bg-gray-500/10 border-gray-500/20';
            default: return 'text-gray-500 bg-gray-500/10';
        }
    };

    const getStatusIcon = (status: string) => {
        switch (status) {
            case 'SUCCESS': return <CheckCircle size={14} />;
            case 'FAILED': return <XCircle size={14} />;
            case 'DELAYED': return <Clock size={14} />;
            case 'PENDING': return <Clock size={14} />;
            case 'SKIPPED': return <AlertTriangle size={14} />;
            default: return <Clock size={14} />;
        }
    };

    const getPlatformIcon = (platform: string) => {
        switch (platform) {
            case 'Facebook': return <FileText size={12} />;
            case 'Gemini': return <Brain size={12} />;
            case 'Scheduler': return <Server size={12} />;
            default: return <Server size={12} />;
        }
    };

    return (
        <div className="flex flex-col h-full bg-gray-50 dark:bg-background-dark text-gray-900 dark:text-white">
            {/* Header */}
            <div className="flex items-center justify-between px-4 py-4 border-b border-gray-100 dark:border-border-dark sticky top-0 bg-white dark:bg-surface-dark z-10 shadow-md">
                <div className="flex items-center gap-3">
                    <button onClick={onBack} className="p-2 -ml-2 hover:bg-gray-100 dark:hover:bg-[#1F1F1F] rounded-full transition-colors text-gray-500 dark:text-gray-300">
                        <ArrowLeft size={24} />
                    </button>
                    <div>
                        <h1 className="text-lg font-bold leading-none text-gray-900 dark:text-white">Execution Logs</h1>
                        <p className="text-[10px] text-gray-500 dark:text-gray-400 mt-1 flex items-center gap-1">
                            <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />
                            Live Updates
                        </p>
                    </div>
                </div>

                {/* Manual Refresh Button */}
                <button
                    onClick={handleManualRefresh}
                    disabled={refreshing}
                    className="p-2 bg-gray-100 dark:bg-[#1F1F1F] rounded-full border border-gray-200 dark:border-[#333] hover:bg-gray-200 dark:hover:bg-[#333] transition-colors text-blue-600 dark:text-blue-400 disabled:opacity-50 active:scale-95"
                >
                    {refreshing ? <Loader2 size={18} className="animate-spin" /> : <RefreshCw size={18} />}
                </button>
            </div>

            {/* List */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3 pb-24">
                <div className="bg-blue-50 dark:bg-blue-900/10 border border-blue-200 dark:border-blue-500/20 rounded-lg p-3 mb-4 flex gap-3 items-start">
                    <Clock className="text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" size={18} />
                    <p className="text-xs text-blue-800 dark:text-blue-200 leading-relaxed">
                        This screen updates automatically. Jobs scheduled during Quiet Hours will appear as <span className="font-bold text-orange-500 dark:text-orange-400">DELAYED</span>.
                    </p>
                </div>

                {logs.length === 0 ? (
                    <div className="text-center py-12 text-gray-500 dark:text-gray-500">
                        <Server size={32} className="mx-auto mb-2 opacity-30" />
                        <p className="text-sm">No execution logs found yet.</p>
                        <button onClick={handleManualRefresh} className="text-blue-600 dark:text-blue-500 text-xs mt-2 underline">Check Again</button>
                    </div>
                ) : (
                    logs.map(log => (
                        <div key={log.id} className="bg-white dark:bg-surface-dark border border-gray-200 dark:border-border-dark rounded-xl p-4 animate-fade-in shadow-sm hover:border-blue-300 dark:hover:border-[#3A3A3A] transition-colors">

                            {/* Top Row: Title, Time, Status */}
                            <div className="flex justify-between items-start mb-2">
                                <div>
                                    <h3 className="font-semibold text-sm text-gray-900 dark:text-white">{log.flowName}</h3>
                                    <span className="text-[10px] text-gray-500 dark:text-gray-500 font-mono block mt-0.5">
                                        {new Date(log.timestamp).toLocaleString()}
                                    </span>
                                </div>
                                <div className={`flex items-center gap-1.5 px-2 py-1 rounded-md border text-[10px] font-bold tracking-wider ${getStatusColor(log.status)}`}>
                                    {getStatusIcon(log.status)}
                                    {log.status}
                                </div>
                            </div>

                            {/* Middle Row: Logs/Reason */}
                            <div className="bg-gray-50 dark:bg-[#111] rounded p-2 mb-3 border border-gray-100 dark:border-[#333]">
                                {log.details && log.details.length > 0 ? (
                                    <div className="space-y-1">
                                        {log.details.map((line, idx) => (
                                            <p key={idx} className="text-[10px] font-mono text-gray-600 dark:text-gray-400 border-l-2 border-green-500/30 pl-2">
                                                {line}
                                            </p>
                                        ))}
                                    </div>
                                ) : (
                                    <p className="text-xs text-gray-600 dark:text-gray-300 leading-relaxed pl-1">
                                        {log.reason}
                                    </p>
                                )}
                            </div>

                            {/* Bottom Row: Metadata Chips */}
                            <div className="flex items-center justify-between pt-3 border-t border-gray-100 dark:border-[#2A2A2A] mt-2">
                                <div className="flex items-center gap-2">
                                    <div className="flex items-center gap-1 text-[10px] text-gray-500 dark:text-gray-500 uppercase font-bold bg-gray-100 dark:bg-[#2A2A2A] px-1.5 py-0.5 rounded">
                                        <Brain size={10} />
                                        {log.modelUsed}
                                    </div>
                                </div>
                                <div className="flex items-center gap-1.5 text-gray-500 dark:text-gray-500">
                                    {getPlatformIcon(log.platform)}
                                    <span className="text-[10px] font-medium">{log.platform}</span>
                                </div>
                            </div>
                        </div>
                    ))
                )}

                {logs.length > 0 && (
                    <div className="text-center py-6">
                        <p className="text-[10px] text-gray-400 dark:text-gray-600 uppercase tracking-widest">End of History</p>
                    </div>
                )}
            </div>
        </div>
    );
};

export default FlowExecutionLogScreen;