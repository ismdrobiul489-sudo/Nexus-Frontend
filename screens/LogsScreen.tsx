
import React, { useState, useEffect, useRef } from 'react';
import { ArrowLeft, Trash2, RefreshCw, Copy, Share2 } from 'lucide-react';
import { logger, LogEntry } from '../services/logger';
import { Filesystem, Directory, Encoding } from '@capacitor/filesystem';

interface LogsScreenProps {
    onBack: () => void;
}

const LogsScreen: React.FC<LogsScreenProps> = ({ onBack }) => {
    const [logs, setLogs] = useState<LogEntry[]>([]);
    const [filter, setFilter] = useState<'all' | 'error'>('all');

    const loadLogs = () => {
        setLogs([...logger.getLogs()]);
    };

    useEffect(() => {
        loadLogs();
        const interval = setInterval(loadLogs, 2000); // Auto-refresh every 2s
        return () => clearInterval(interval);
    }, []);

    const handleClear = () => {
        if (confirm('Clear all logs?')) {
            logger.clearLogs();
            loadLogs();
        }
    };

    const handleExport = async () => {
        try {
            const logText = logs.map(l => `[${l.timestamp}] [${l.level.toUpperCase()}]: ${l.message}`).join('\n');

            const fileName = `nexus_logs_${Date.now()}.txt`;

            await Filesystem.writeFile({
                path: fileName,
                data: logText,
                directory: Directory.Documents,
                encoding: Encoding.UTF8,
            });

            alert(`Logs saved to Documents/${fileName}`);
        } catch (e) {
            console.error("Export failed", e);
            // Fallback: Clipboard
            const logText = logs.map(l => `[${l.timestamp}] [${l.level.toUpperCase()}]: ${l.message}`).join('\n');
            navigator.clipboard.writeText(logText);
            alert("Export failed (Permission issue?). Logs copied to Clipboard instead!");
        }
    };

    const filteredLogs = filter === 'all' ? logs : logs.filter(l => l.level === 'error');

    return (
        <div className="flex flex-col h-full bg-black text-green-400 font-mono text-xs md:text-sm">
            {/* Header */}
            <div className="bg-gray-900 border-b border-gray-800 p-4 flex items-center justify-between sticky top-0 z-10">
                <div className="flex items-center gap-3">
                    <button onClick={onBack} className="p-2 hover:bg-gray-800 rounded-full text-gray-400">
                        <ArrowLeft size={20} />
                    </button>
                    <h1 className="font-bold text-gray-200">System Console</h1>
                </div>
                <div className="flex items-center gap-2">
                    <button
                        onClick={() => setFilter(filter === 'all' ? 'error' : 'all')}
                        className={`px-3 py-1 rounded border ${filter === 'error' ? 'bg-red-900/50 border-red-500 text-red-400' : 'border-gray-700 text-gray-400'}`}
                    >
                        {filter === 'all' ? 'All' : 'Errors Only'}
                    </button>
                    <button onClick={loadLogs} className="p-2 hover:bg-gray-800 rounded-full text-gray-400">
                        <RefreshCw size={18} />
                    </button>
                    <button onClick={handleExport} className="p-2 hover:bg-gray-800 rounded-full text-gray-400">
                        <Share2 size={18} />
                    </button>
                    <button onClick={handleClear} className="p-2 hover:bg-red-900/30 rounded-full text-red-500">
                        <Trash2 size={18} />
                    </button>
                </div>
            </div>

            {/* Logs Area */}
            <div className="flex-1 overflow-y-auto p-4 space-y-1">
                {filteredLogs.length === 0 ? (
                    <div className="text-gray-600 text-center mt-20">-- No logs captured --</div>
                ) : (
                    <>
                        <div className="text-xs text-gray-600 mb-2 pb-2 border-b border-gray-900">
                            Showing last {Math.min(filteredLogs.length, 100)} of {filteredLogs.length} events
                        </div>
                        {filteredLogs.slice(0, 100).map((log, index) => (
                            <div key={index} className="break-words border-b border-gray-900 pb-1 mb-1">
                                <span className="text-gray-500">[{log.timestamp ? log.timestamp.split('T')[1].split('.')[0] : 'TIME_ERR'}]</span>{' '}
                                <span className={`font-bold ${log.level === 'error' ? 'text-red-500' :
                                    log.level === 'warn' ? 'text-yellow-500' :
                                        log.level === 'debug' ? 'text-blue-500' : 'text-green-500'
                                    }`}>
                                    {log.level.toUpperCase()}
                                </span>
                                <span className="text-gray-300 ml-2">
                                    {log.message && log.message.length > 500
                                        ? log.message.substring(0, 500) + '... [TRUNCATED]'
                                        : log.message}
                                </span>
                            </div>
                        ))}
                    </>
                )}
            </div>
        </div>
    );
};

export default LogsScreen;
