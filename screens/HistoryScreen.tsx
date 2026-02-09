import React, { useState, useEffect } from 'react';
import { CheckCircle, Clock, AlertTriangle, RefreshCcw, Hourglass } from 'lucide-react';
import { storageService, STORAGE_EVENT } from '../services/storageService';
// import { queueService } from '../services/queueService';
import { GeneratedPost } from '../types';

const HistoryScreen: React.FC = () => {
  const [posts, setPosts] = useState<GeneratedPost[]>([]);
  const [activeTab, setActiveTab] = useState<'queue' | 'history'>('queue');

  const loadPosts = () => {
    setPosts(storageService.getHistory());
  };

  useEffect(() => {
    loadPosts();
    window.addEventListener(STORAGE_EVENT, loadPosts);
    return () => window.removeEventListener(STORAGE_EVENT, loadPosts);
  }, []);

  const handleRetry = (id: string) => {
    if (confirm('Retry this post?')) {
      // queueService.retryPost(id);
      console.log('Retry not supported in Thin Client (Backend handles retries)');
    }
  };

  const queuePosts = posts.filter(p => ['queued', 'processing', 'failed'].includes(p.status));
  const historyPosts = posts.filter(p => ['published'].includes(p.status));

  const displayedPosts = activeTab === 'queue' ? queuePosts : historyPosts;

  return (
    <div className="p-4 pb-24 max-w-md mx-auto bg-gray-50 dark:bg-[#101622] min-h-full">
      <h2 className="text-2xl font-bold text-gray-800 dark:text-white mb-6">Dashboard</h2>

      <div className="flex p-1 bg-gray-200 dark:bg-gray-700 rounded-lg mb-6">
        <button
          onClick={() => setActiveTab('queue')}
          className={`flex-1 py-2 text-sm font-medium rounded-md transition-all ${activeTab === 'queue' ? 'bg-white dark:bg-gray-600 shadow text-blue-600 dark:text-blue-300' : 'text-gray-600 dark:text-gray-300'
            }`}
        >
          Queue ({queuePosts.length})
        </button>
        <button
          onClick={() => setActiveTab('history')}
          className={`flex-1 py-2 text-sm font-medium rounded-md transition-all ${activeTab === 'history' ? 'bg-white dark:bg-gray-600 shadow text-blue-600 dark:text-blue-300' : 'text-gray-600 dark:text-gray-300'
            }`}
        >
          Posted ({historyPosts.length})
        </button>
      </div>

      {displayedPosts.length === 0 ? (
        <div className="text-center text-gray-400 dark:text-gray-500 py-12">
          <Clock size={48} className="mx-auto mb-2 opacity-50" />
          <p>No items in {activeTab}.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {displayedPosts.map((post) => (
            <div key={post.id} className={`bg-white dark:bg-[#1C1E21] p-4 rounded-lg shadow-sm border-l-4 ${post.status === 'published' ? 'border-green-500' :
              post.status === 'failed' ? 'border-red-500' : 'border-yellow-500'
              }`}>
              <div className="flex justify-between items-start mb-2">
                <span className="text-xs font-mono bg-gray-100 dark:bg-gray-700 px-2 py-1 rounded text-gray-600 dark:text-gray-300">
                  {new Date(post.generatedAt).toLocaleDateString()}
                </span>

                {post.status === 'published' && (
                  <span className="flex items-center gap-1 text-xs font-bold text-green-600 dark:text-green-400 bg-green-50 dark:bg-green-900/20 px-2 py-1 rounded-full">
                    <CheckCircle size={12} /> PUBLISHED
                  </span>
                )}
                {post.status === 'queued' && (
                  <span className="flex items-center gap-1 text-xs font-bold text-yellow-600 dark:text-yellow-400 bg-yellow-50 dark:bg-yellow-900/20 px-2 py-1 rounded-full">
                    <Hourglass size={12} /> QUEUED
                  </span>
                )}
                {post.status === 'processing' && (
                  <span className="flex items-center gap-1 text-xs font-bold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/20 px-2 py-1 rounded-full animate-pulse">
                    <RefreshCcw size={12} /> PROCESSING
                  </span>
                )}
                {post.status === 'failed' && (
                  <span className="flex items-center gap-1 text-xs font-bold text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-900/20 px-2 py-1 rounded-full">
                    <AlertTriangle size={12} /> FAILED
                  </span>
                )}
              </div>

              <p className="text-gray-800 dark:text-gray-200 text-sm whitespace-pre-wrap mb-3">{post.content}</p>

              <div className="flex justify-between items-center mt-2 pt-2 border-t border-gray-100 dark:border-[#3b4354]">
                <div className="text-xs text-gray-400 dark:text-gray-500 truncate w-2/3">
                  Src: {post.originalSource}
                </div>

                {post.status === 'failed' && (
                  <button
                    onClick={() => handleRetry(post.id)}
                    className="text-xs bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300 px-2 py-1 rounded hover:bg-red-200 dark:hover:bg-red-900/50 flex items-center gap-1"
                  >
                    <RefreshCcw size={12} /> Retry
                  </button>
                )}
              </div>
              {post.error && (
                <div className="text-xs text-red-500 dark:text-red-400 mt-1 bg-red-50 dark:bg-red-900/20 p-1 rounded">
                  Error: {post.error}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default HistoryScreen;
