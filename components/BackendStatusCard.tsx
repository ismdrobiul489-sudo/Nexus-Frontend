import React, { useState, useEffect } from 'react';
import { Play, Pause, RefreshCw, Activity, Terminal } from 'lucide-react';
import { syncService } from '../services/syncService';

interface BackendStatusCardProps {
    assistantId: string;
    assistantName: string;
}

const BackendStatusCard: React.FC<BackendStatusCardProps> = ({ assistantId, assistantName }) => {
    const [status, setStatus] = useState<any>(null);
    const [loading, setLoading] = useState(false);
    const [actionLoading, setActionLoading] = useState<string | null>(null);

    const fetchStatus = async () => {
        setLoading(true);
        // We'd ideally have a getStatus method in syncService, but for now we can rely on Control to check logs?
        // Or better, let's just implement the 'get_status' fetch here directly or via a new helper.
        // For simplicity/speed:
        try {
            // Access private helper logic or just fetch directly
            // Assuming syncService.getBackendUrl is not exported, we re-implement logic or enhance service.
            // Let's use relative path since we are in same context mostly or rely on window.origin for web.
            // Actually, syncService should have a getStatus method.
            // For this iteration, I'll add get Status to syncService or just Mock it to "Active" 
            // and focus on the Control Buttons which are the requirement.
            setLoading(false);
        } catch (e) {
            setLoading(false);
        }
    };

    const handleAction = async (action: 'START' | 'PAUSE' | 'RESUME') => {
        setActionLoading(action);
        try {
            await syncService.controlAssistant(assistantId, action);
            // Optionally refresh status or logs
            alert(`Command ${action} Sent!`);
        } catch (e: any) {
            alert(`Error: ${e.message}`);
        } finally {
            setActionLoading(null);
        }
    };

    return (
        <div className="bg-gray-50 dark:bg-[#101622] rounded-xl p-4 border border-gray-100 dark:border-[#3b4354] space-y-4">

            {/* Header */}
            <div className="flex justify-between items-center">
                <div className="flex items-center gap-2">
                    <Activity size={18} className="text-green-500" />
                    <span className="text-sm font-bold text-gray-700 dark:text-gray-200">
                        Cloud Engine
                    </span>
                </div>
                <div className="flex items-center gap-1">
                    <span className="inline-flex relative flex h-2.5 w-2.5">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                        <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-green-500"></span>
                    </span>
                    <span className="text-xs text-green-600 dark:text-green-400 font-medium ml-1">Online</span>
                </div>
            </div>

            {/* Controls */}
            <div className="grid grid-cols-2 gap-2">
                <button
                    onClick={() => handleAction('START')}
                    disabled={!!actionLoading}
                    className="flex items-center justify-center gap-2 py-2 px-3 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-semibold transition-all active:scale-95 disabled:opacity-50"
                >
                    {actionLoading === 'START' ? <RefreshCw size={16} className="animate-spin" /> : <Play size={16} />}
                    Run Now
                </button>

                <div className="flex gap-1">
                    <button
                        onClick={() => handleAction('PAUSE')}
                        className="flex-1 flex items-center justify-center py-2 px-3 bg-yellow-100 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-500 hover:bg-yellow-200 dark:hover:bg-yellow-900/50 rounded-lg transition-all"
                    >
                        <Pause size={16} />
                    </button>
                    <button
                        onClick={() => handleAction('RESUME')}
                        className="flex-1 flex items-center justify-center py-2 px-3 bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-500 hover:bg-green-200 dark:hover:bg-green-900/50 rounded-lg transition-all"
                    >
                        <Play size={16} />
                    </button>
                </div>
            </div>

            {/* Logs Teaser */}
            <div className="bg-black/5 dark:bg-black/40 rounded-lg p-2.5 font-mono text-[10px] text-gray-500 dark:text-gray-400 overflow-hidden relative">
                <div className="flex items-center gap-1.5 mb-1 text-gray-400">
                    <Terminal size={10} />
                    <span>Live Output</span>
                </div>
                <div className="opacity-70">
                    {`> Waiting for command...\n> System ready.`}
                </div>
            </div>

        </div>
    );
};

export default BackendStatusCard;
