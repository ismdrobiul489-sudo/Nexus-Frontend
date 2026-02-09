import React, { useState, useEffect } from 'react';
import { Wifi, WifiOff, Server, CheckCircle, AlertCircle, Loader2, Save } from 'lucide-react';
import { ncakitService } from '../services/ncakitService';
import { storageService } from '../services/storageService';

interface BackendConnectModalProps {
    isOpen: boolean;
    onConnected: () => void;
    isDismissible?: boolean; // For when called from Settings, not startup
    onDismiss?: () => void;
}

const BackendConnectModal: React.FC<BackendConnectModalProps> = ({
    isOpen,
    onConnected,
    isDismissible = false,
    onDismiss
}) => {
    const [url, setUrl] = useState('');
    const [status, setStatus] = useState<'idle' | 'checking' | 'success' | 'error'>('idle');
    const [errorMsg, setErrorMsg] = useState('');

    useEffect(() => {
        if (isOpen) {
            // Load current setting or default
            const current = storageService.getSettings().backendUrl;
            setUrl(current || 'http://localhost:8000');
            setStatus('idle');
            setErrorMsg('');
        }
    }, [isOpen]);

    const handleTestAndSave = async () => {
        if (!url) {
            setErrorMsg('Please enter a URL');
            return;
        }

        setStatus('checking');
        setErrorMsg('');

        try {
            // Trim and clean URL
            const cleanUrl = storageService._sanitizeUrl(url);

            const isHealthy = await ncakitService.verifyHealthWithUrl(cleanUrl);

            if (isHealthy) {
                setStatus('success');
                // Save to Storage
                const settings = storageService.getSettings();
                storageService.saveSettings({
                    ...settings,
                    backendUrl: cleanUrl
                });

                // Wait a moment for visual success feedback
                setTimeout(() => {
                    onConnected();
                }, 800);
            } else {
                setStatus('error');
                setErrorMsg('Could not connect. Check IP/Port and ensure server is running.');
            }
        } catch (e: any) {
            setStatus('error');
            setErrorMsg('Connection failed: ' + (e.message || 'Unknown error'));
        }
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
            <div className="bg-white dark:bg-[#1C1E21] w-full max-w-md rounded-2xl shadow-2xl border border-gray-200 dark:border-gray-700 overflow-hidden animate-in fade-in zoom-in duration-200">

                {/* Header */}
                <div className="bg-gradient-to-r from-blue-600 to-purple-600 p-6 text-center">
                    <div className="mx-auto w-16 h-16 bg-white/20 backdrop-blur-md rounded-full flex items-center justify-center mb-3">
                        {status === 'success' ? (
                            <CheckCircle size={32} className="text-white" />
                        ) : status === 'error' ? (
                            <WifiOff size={32} className="text-white" />
                        ) : (
                            <Server size={32} className="text-white" />
                        )}
                    </div>
                    <h2 className="text-xl font-bold text-white">
                        {status === 'success' ? 'Connected!' : 'Connect to Backend'}
                    </h2>
                    <p className="text-blue-100 text-sm mt-1">
                        {status === 'success'
                            ? 'Redirecting to app...'
                            : 'This app requires a connection to the Nexus ASM Server.'}
                    </p>
                </div>

                {/* Body */}
                <div className="p-6">
                    <div className="mb-4">
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                            Server URL
                        </label>
                        <div className="relative">
                            <input
                                type="text"
                                value={url}
                                onChange={(e) => {
                                    setUrl(e.target.value);
                                    setStatus('idle');
                                }}
                                placeholder="http://192.168.1.100:8000"
                                className={`w-full p-3 pl-10 border rounded-xl bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-white focus:outline-none focus:ring-2 transition-all ${status === 'error'
                                    ? 'border-red-300 focus:ring-red-500'
                                    : 'border-gray-200 dark:border-gray-700 focus:ring-blue-500'
                                    }`}
                            />
                            <div className="absolute left-3 top-3.5 text-gray-400">
                                <Wifi size={18} />
                            </div>
                        </div>
                        {status === 'error' && (
                            <div className="flex items-center gap-2 mt-2 text-red-600 text-sm animate-in slide-in-from-top-1">
                                <AlertCircle size={14} />
                                <span>{errorMsg}</span>
                            </div>
                        )}
                        <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">
                            <strong>Tip:</strong> If running on PC use <code>ipconfig</code> to find your LAN IP (e.g., <code>192.168.x.x</code>). Default: <code>http://localhost:8000</code>
                        </p>
                    </div>

                    <button
                        onClick={handleTestAndSave}
                        disabled={status === 'checking' || status === 'success'}
                        className={`w-full py-3.5 rounded-xl font-bold text-white shadow-lg transition-all active:scale-[0.98] flex items-center justify-center gap-2 ${status === 'success'
                            ? 'bg-green-500 shadow-green-500/30'
                            : status === 'checking'
                                ? 'bg-gray-400 cursor-not-allowed'
                                : 'bg-blue-600 hover:bg-blue-700 shadow-blue-500/30'
                            }`}
                    >
                        {status === 'checking' ? (
                            <>
                                <Loader2 size={20} className="animate-spin" />
                                Connecting...
                            </>
                        ) : status === 'success' ? (
                            <>
                                <CheckCircle size={20} />
                                Saved & Connected
                            </>
                        ) : (
                            <>
                                <Save size={20} />
                                Connect & Save
                            </>
                        )}
                    </button>

                    {isDismissible && onDismiss && (
                        <button
                            onClick={onDismiss}
                            className="w-full mt-3 py-2 text-sm text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200"
                        >
                            Cancel
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
};

export default BackendConnectModal;
