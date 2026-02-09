import React, { useState } from 'react';
import { X, RefreshCw, Users, CheckCircle, AlertTriangle, ExternalLink, Activity, Loader2 } from 'lucide-react';
import { FBPageConfig } from '../types';

interface PageDetailModalProps {
  visible: boolean;
  page: FBPageConfig | null;
  onClose: () => void;
  onReconnect: () => void;
}

const PageDetailModal: React.FC<PageDetailModalProps> = ({ visible, page, onClose, onReconnect }) => {
  const [isReconnecting, setIsReconnecting] = useState(false);

  if (!visible || !page) return null;

  // Mock Data generation based on page ID to be consistent during session
  // In a real app, this would come from an API call
  const fanCount = parseInt(page.pageId.substring(0, 4) || "1000") * 12 + 500;
  const isTokenHealthy = true; // Mock status
  const profilePic = `https://graph.facebook.com/${page.pageId}/picture?type=large`;

  const handleReconnect = () => {
    setIsReconnecting(true);
    setTimeout(() => {
        setIsReconnecting(false);
        onReconnect();
    }, 1500);
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-fade-in" onClick={onClose}>
      <div 
        className="bg-white w-full max-w-sm rounded-2xl shadow-2xl overflow-hidden animate-slide-up"
        onClick={e => e.stopPropagation()}
      >
        {/* Header Image Background */}
        <div className="h-24 bg-gradient-to-r from-blue-600 to-blue-400 relative">
            <button 
                onClick={onClose}
                className="absolute top-4 right-4 bg-black/20 hover:bg-black/40 text-white p-1 rounded-full backdrop-blur-md transition-colors"
            >
                <X size={20} />
            </button>
        </div>

        {/* Profile Content */}
        <div className="px-6 pb-6 -mt-12 flex flex-col items-center">
            {/* Avatar */}
            <div className="w-24 h-24 rounded-full border-4 border-white shadow-lg bg-gray-200 overflow-hidden mb-3">
                <img 
                    src={profilePic} 
                    alt={page.label}
                    className="w-full h-full object-cover"
                    onError={(e) => {
                        (e.target as HTMLImageElement).src = `https://ui-avatars.com/api/?name=${page.label}&background=1877F2&color=fff`;
                    }}
                />
            </div>

            {/* Title */}
            <h2 className="text-xl font-bold text-gray-900 text-center leading-tight mb-1">{page.label}</h2>
            
            {/* ID Badge */}
            <div className="flex items-center gap-1.5 text-gray-500 font-mono text-xs bg-gray-100 px-2 py-1 rounded-full border border-gray-200">
                <span>ID: {page.pageId}</span>
                <a 
                    href={`https://facebook.com/${page.pageId}`} 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="hover:text-blue-600 border-l border-gray-300 pl-1.5 ml-0.5"
                >
                    <ExternalLink size={10} />
                </a>
            </div>

            {/* Stats Grid */}
            <div className="grid grid-cols-2 gap-3 w-full mt-6">
                <div className="bg-blue-50 border border-blue-100 p-3 rounded-xl flex flex-col items-center">
                    <span className="text-[10px] font-bold text-blue-400 uppercase tracking-wider mb-1 flex items-center gap-1">
                        <Users size={10} /> Fan Count
                    </span>
                    <div className="text-blue-900 font-bold text-lg">
                        {fanCount.toLocaleString()}
                    </div>
                </div>
                <div className={`border p-3 rounded-xl flex flex-col items-center ${isTokenHealthy ? 'bg-green-50 border-green-100' : 'bg-red-50 border-red-100'}`}>
                    <span className={`text-[10px] font-bold uppercase tracking-wider mb-1 flex items-center gap-1 ${isTokenHealthy ? 'text-green-500' : 'text-red-500'}`}>
                        <Activity size={10} /> Token Status
                    </span>
                    <div className={`flex items-center gap-1.5 font-bold text-lg ${isTokenHealthy ? 'text-green-700' : 'text-red-700'}`}>
                        {isTokenHealthy ? <CheckCircle size={16} /> : <AlertTriangle size={16} />}
                        {isTokenHealthy ? 'Active' : 'Expired'}
                    </div>
                </div>
            </div>

            {/* Action Buttons */}
            <div className="w-full mt-6 space-y-3">
                <button 
                    onClick={handleReconnect}
                    disabled={isReconnecting}
                    className="w-full py-3.5 bg-gray-900 text-white font-bold rounded-xl shadow-lg hover:bg-black transition-all active:scale-[0.98] flex items-center justify-center gap-2 disabled:opacity-70"
                >
                    {isReconnecting ? (
                        <>
                            <Loader2 size={18} className="animate-spin" /> Refreshing...
                        </>
                    ) : (
                        <>
                            <RefreshCw size={18} /> Reconnect Page
                        </>
                    )}
                </button>
                <div className="text-center">
                    <span className="text-[10px] text-gray-400">Connection Verified • Secure Access</span>
                </div>
            </div>
        </div>
      </div>
    </div>
  );
};

export default PageDetailModal;