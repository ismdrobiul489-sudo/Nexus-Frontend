import React, { useState, useEffect } from 'react';
import { Search, MoreVertical, Plus, SortAsc, Filter, Trash2, X, CheckCircle, Rss, Lightbulb, Image as ImageIcon, Video, ChevronRight, ChevronLeft, CloudSun, RefreshCw } from 'lucide-react';
import AssistantCard from '../components/AssistantCard';
import { FlowConfig, FlowType, VideoModuleType } from '../types';
import { storageService, STORAGE_EVENT } from '../services/storageService';

interface MyAssistantsScreenProps {
  onCreate: (type: FlowType, videoModule?: VideoModuleType) => void;
  onEdit: (id: string) => void;
}

const MyAssistantsScreen: React.FC<MyAssistantsScreenProps> = ({ onCreate, onEdit }) => {
  const [assistants, setAssistants] = useState<FlowConfig[]>([]);
  const [filteredAssistants, setFilteredAssistants] = useState<FlowConfig[]>([]);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [videoSelectionMode, setVideoSelectionMode] = useState(false); // New State
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  // UX State
  const [searchQuery, setSearchQuery] = useState('');
  const [filterMode, setFilterMode] = useState<'ALL' | 'ACTIVE' | 'PAUSED'>('ALL');

  // 1. Data Loading (Simulates useFocusEffect by listening to storage events + mount)
  const loadAssistants = () => {
    const data = storageService.getAssistants();
    setAssistants(data);
  };

  useEffect(() => {
    loadAssistants();
    // Listen for updates from other screens (like FlowBuilder)
    window.addEventListener(STORAGE_EVENT, loadAssistants);
    return () => window.removeEventListener(STORAGE_EVENT, loadAssistants);
  }, []);

  const showToast = (message: string, type: 'success' | 'error' = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  // 2. Filtering & Searching Logic
  useEffect(() => {
    let result = [...assistants];

    // Filter by Status
    if (filterMode === 'ACTIVE') {
      result = result.filter(a => a.isActive);
    } else if (filterMode === 'PAUSED') {
      result = result.filter(a => !a.isActive);
    }

    // Filter by Search
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      result = result.filter(a => a.name.toLowerCase().includes(q));
    }

    setFilteredAssistants(result);
  }, [assistants, filterMode, searchQuery]);

  // 3. Actions
  const handleToggle = async (id: string, newState: boolean) => {
    const assistant = assistants.find(a => a.id === id);
    if (assistant) {
      const updated = { ...assistant, isActive: newState };
      storageService.saveAssistant(updated); // This triggers storage event -> reloads list

      // Sync with Backend
      try {
        await import('../services/syncService').then(m => m.syncService.syncAll());
      } catch (e) {
        console.error("Sync failed after toggle", e);
      }
    }
  };

  const handleDelete = async (id: string) => {
    if (confirm('Are you sure you want to delete this assistant? This action cannot be undone.')) {
      storageService.deleteAssistant(id);
      showToast('Assistant deleted successfully');

      // Sync with Backend to remove from DB/Schedule
      try {
        await import('../services/syncService').then(m => m.syncService.syncAll());
      } catch (e) {
        console.error("Sync failed after delete", e);
      }
    }
  };

  const handleClearAll = () => {
    if (confirm('DANGER: This will delete ALL your assistants. Are you sure?')) {
      assistants.forEach(a => storageService.deleteAssistant(a.id));
      setIsMenuOpen(false);
      showToast('All assistants cleared');
    }
  };

  const handleSortByName = () => {
    const sorted = [...assistants].sort((a, b) => a.name.localeCompare(b.name));
    setAssistants(sorted); // Note: This local sort might be overwritten by next storage fetch if not persisted, but works for viewing
    setIsMenuOpen(false);
    showToast('Sorted by Name');
  };

  const handleCreateSelect = (type: FlowType, videoModule?: VideoModuleType) => {
    setIsCreateModalOpen(false);
    setVideoSelectionMode(false);
    onCreate(type, videoModule);
  };

  return (
    <div className="flex flex-col h-full bg-gray-50 dark:bg-[#101622] relative pt-safe pb-safe">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 bg-white dark:bg-[#1C1E21] sticky top-0 z-10 border-b border-gray-100 dark:border-[#3b4354]">
        <h1 className="text-xl font-bold text-gray-900 dark:text-white tracking-tight">My Assistants</h1>
        <div className="flex items-center gap-2 text-gray-700 dark:text-white relative">
          <button
            onClick={async () => {
              showToast('Syncing...', 'success');
              await storageService.initialize();
              showToast('Sync Complete', 'success');
            }}
            className="p-1.5 hover:bg-gray-100 dark:hover:bg-[#1F1F1F] rounded-full transition-colors relative mr-1"
            title="Sync with Backend"
          >
            <RefreshCw size={20} strokeWidth={2.5} />
          </button>

          <button
            onClick={() => setIsMenuOpen(!isMenuOpen)}
            className="p-1.5 hover:bg-gray-100 dark:hover:bg-[#1F1F1F] rounded-full transition-colors relative"
          >
            <MoreVertical size={20} strokeWidth={2.5} />
          </button>

          {/* Dropdown Menu */}
          {isMenuOpen && (
            <>
              <div className="fixed inset-0 z-40" onClick={() => setIsMenuOpen(false)} /> {/* Backdrop */}
              <div className="absolute top-full right-0 mt-2 w-56 bg-white dark:bg-[#1F1F1F] rounded-xl shadow-2xl border border-gray-100 dark:border-[#2A2A2A] z-50 animate-scale-in p-1.5 origin-top-right">
                <div className="space-y-1">
                  <button
                    onClick={handleSortByName}
                    className="w-full flex items-center gap-2 p-2 rounded-lg hover:bg-gray-50 dark:hover:bg-[#2A2A2A] text-gray-900 dark:text-white transition-colors"
                  >
                    <SortAsc size={16} className="text-blue-400" />
                    <span className="font-medium text-xs">Sort by Name</span>
                  </button>

                  <button
                    onClick={() => { setFilterMode('ALL'); setIsMenuOpen(false); }}
                    className={`w-full flex items-center gap-2 p-2 rounded-lg transition-colors ${filterMode === 'ALL' ? 'bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-200' : 'text-gray-900 dark:text-white hover:bg-gray-50 dark:hover:bg-[#2A2A2A]'}`}
                  >
                    <Filter size={16} className={filterMode === 'ALL' ? 'text-blue-400' : 'text-gray-400'} />
                    <span className="font-medium text-xs">Show All</span>
                  </button>

                  <button
                    onClick={() => { setFilterMode('ACTIVE'); setIsMenuOpen(false); }}
                    className={`w-full flex items-center gap-2 p-2 rounded-lg transition-colors ${filterMode === 'ACTIVE' ? 'bg-green-50 dark:bg-green-900/30 text-green-600 dark:text-green-200' : 'text-gray-900 dark:text-white hover:bg-gray-50 dark:hover:bg-[#2A2A2A]'}`}
                  >
                    <div className="w-3.5 h-3.5 rounded-full border-2 border-green-500 flex items-center justify-center">
                      <div className="w-1 h-1 bg-green-500 rounded-full" />
                    </div>
                    <span className="font-medium text-xs">Show Active Only</span>
                  </button>

                  <div className="h-px bg-gray-100 dark:bg-[#2A2A2A] my-1" />

                  <button
                    onClick={handleClearAll}
                    className="w-full flex items-center gap-2 p-2 rounded-lg text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
                  >
                    <Trash2 size={16} />
                    <span className="font-medium text-xs">Clear All</span>
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Search Bar */}
      <div className="px-4 py-2 bg-gray-50 dark:bg-[#101622]">
        <div className="relative">
          <input
            type="text"
            placeholder="Search assistants..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-white dark:bg-[#1F1F1F] text-gray-900 dark:text-white text-sm rounded-lg pl-9 pr-4 py-2 border border-gray-200 dark:border-[#2A2A2A] focus:border-blue-500 outline-none placeholder-gray-400 dark:placeholder-gray-500"
          />
          <Search size={14} className="absolute left-3 top-2.5 text-gray-500" />
        </div>
      </div>

      {/* List View */}
      <div className="flex-1 overflow-y-auto p-3 pb-32">
        {filteredAssistants.length === 0 ? (
          <div className="flex flex-col items-center justify-center pt-20 opacity-50">
            <div className="bg-gray-200 dark:bg-[#1F1F1F] p-4 rounded-full mb-4">
              <Search size={32} className="text-gray-500" />
            </div>
            <p className="text-gray-500 dark:text-gray-400 font-medium">No assistants found.</p>
            <p className="text-gray-600 text-xs mt-1">Create one using the + button.</p>
          </div>
        ) : (
          filteredAssistants.map(item => (
            <AssistantCard
              key={item.id}
              assistant={item}
              onToggle={handleToggle}
              onEdit={onEdit}
              onDelete={handleDelete}
            />
          ))
        )}
      </div>

      {/* FAB */}
      <button
        onClick={() => setIsCreateModalOpen(true)}
        className="fixed bottom-24 right-5 w-12 h-12 bg-blue-600 hover:bg-blue-500 rounded-full flex items-center justify-center shadow-lg shadow-blue-900/50 transition-transform active:scale-95 z-30 text-white"
        aria-label="Create new assistant"
      >
        <Plus size={24} strokeWidth={2.5} />
      </button>

      {/* Toast */}
      {toast && (
        <div className="fixed bottom-32 left-1/2 -translate-x-1/2 bg-gray-800 dark:bg-[#333] text-white px-4 py-2 rounded-full shadow-xl flex items-center gap-2 z-50 animate-fade-in">
          <CheckCircle size={16} className="text-green-500" />
          <span className="text-xs font-medium">{toast.message}</span>
        </div>
      )}

      {/* Create Selection Modal */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm animate-fade-in" onClick={() => { setIsCreateModalOpen(false); setVideoSelectionMode(false); }}>
          <div className="bg-white dark:bg-[#1F1F1F] w-full max-w-sm rounded-2xl shadow-2xl p-4 border border-gray-100 dark:border-[#2A2A2A] animate-scale-in m-4" onClick={e => e.stopPropagation()}>
            <div className="flex justify-between items-center mb-4">
              <div className="flex items-center gap-2">
                {videoSelectionMode && (
                  <button onClick={() => setVideoSelectionMode(false)} className="p-1 -ml-2 rounded-full hover:bg-gray-100 dark:hover:bg-[#333] text-gray-500">
                    <ChevronLeft size={18} />
                  </button>
                )}
                <h3 className="text-base font-bold text-gray-900 dark:text-white">
                  {videoSelectionMode ? 'Select Video Module' : 'Create Assistant'}
                </h3>
              </div>
              <button onClick={() => { setIsCreateModalOpen(false); setVideoSelectionMode(false); }} className="text-gray-400 hover:text-gray-600 dark:hover:text-white">
                <X size={18} />
              </button>
            </div>

            {!videoSelectionMode ? (
              /* Main Flow Type Selection */
              <div className="space-y-2 max-h-[60vh] overflow-y-auto pr-1 custom-scrollbar">
                <button
                  onClick={() => handleCreateSelect(FlowType.RSS_POST)}
                  className="w-full flex items-center gap-3 p-3 rounded-xl bg-gray-50 dark:bg-[#2A2A2A] hover:bg-gray-100 dark:hover:bg-[#333] border border-gray-200 dark:border-[#3b4354] hover:border-orange-500/50 transition-all group"
                >
                  <div className="bg-orange-100 dark:bg-orange-900/20 p-2.5 rounded-full group-hover:bg-orange-200 dark:group-hover:bg-orange-900/30 transition-colors">
                    <Rss size={20} className="text-orange-500 dark:text-orange-400" />
                  </div>
                  <div className="text-left">
                    <span className="block font-bold text-gray-900 dark:text-white text-sm">RSS Post</span>
                    <span className="text-[10px] text-gray-500 dark:text-gray-400">Auto-post from news feeds (Event-Driven)</span>
                  </div>
                </button>

                <button
                  onClick={() => handleCreateSelect(FlowType.AI_TOPIC)}
                  className="w-full flex items-center gap-3 p-3 rounded-xl bg-gray-50 dark:bg-[#2A2A2A] hover:bg-gray-100 dark:hover:bg-[#333] border border-gray-200 dark:border-[#3b4354] hover:border-blue-500/50 transition-all group"
                >
                  <div className="bg-blue-100 dark:bg-blue-900/20 p-2.5 rounded-full group-hover:bg-blue-200 dark:group-hover:bg-blue-900/30 transition-colors">
                    <Lightbulb size={20} className="text-blue-500 dark:text-blue-400" />
                  </div>
                  <div className="text-left">
                    <span className="block font-bold text-gray-900 dark:text-white text-sm">AI Topic</span>
                    <span className="text-[10px] text-gray-500 dark:text-gray-400">Generate content on schedule (Daily)</span>
                  </div>
                </button>

                <button
                  onClick={() => handleCreateSelect(FlowType.IMAGE_CAPTION)}
                  className="w-full flex items-center gap-3 p-3 rounded-xl bg-gray-50 dark:bg-[#2A2A2A] hover:bg-gray-100 dark:hover:bg-[#333] border border-gray-200 dark:border-[#3b4354] hover:border-purple-500/50 transition-all group"
                >
                  <div className="bg-purple-100 dark:bg-purple-900/20 p-2.5 rounded-full group-hover:bg-purple-200 dark:group-hover:bg-purple-900/30 transition-colors">
                    <ImageIcon size={20} className="text-purple-500 dark:text-purple-400" />
                  </div>
                  <div className="text-left">
                    <span className="block font-bold text-gray-900 dark:text-white text-sm">Image with Caption</span>
                    <span className="text-[10px] text-gray-500 dark:text-gray-400">Generate AI images + optional captions</span>
                  </div>
                </button>

                <button
                  onClick={() => setVideoSelectionMode(true)}
                  className="w-full flex items-center gap-3 p-3 rounded-xl bg-gray-50 dark:bg-[#2A2A2A] hover:bg-gray-100 dark:hover:bg-[#333] border border-gray-200 dark:border-[#3b4354] hover:border-red-500/50 transition-all group"
                >
                  <div className="bg-red-100 dark:bg-red-900/20 p-2.5 rounded-full group-hover:bg-red-200 dark:group-hover:bg-red-900/30 transition-colors">
                    <Video size={20} className="text-red-500 dark:text-red-400" />
                  </div>
                  <div className="text-left">
                    <span className="block font-bold text-gray-900 dark:text-white text-sm">Video Automation</span>
                    <span className="text-[10px] text-gray-500 dark:text-gray-400">Auto-generate videos from niche/topic</span>
                  </div>
                  <ChevronRight size={16} className="ml-auto text-gray-500" />
                </button>
              </div>
            ) : (
              /* Video Module Selection */
              <div className="grid grid-cols-1 gap-2 max-h-[60vh] overflow-y-auto">
                {[
                  { id: 'story-reel', label: 'Story Reel' },
                  { id: 'short-video', label: 'Short Video' },
                  { id: 'fact-image', label: 'Fact Image' },
                  { id: 'quiz', label: 'Quiz Reel' },
                  { id: 'text-story', label: 'Text Story' },
                ].map((mod) => (
                  <button
                    key={mod.id}
                    onClick={() => handleCreateSelect(FlowType.VIDEO_AUTOMATION, mod.id as VideoModuleType)} // Pass Module!
                    className="w-full p-3 rounded-xl bg-gray-50 dark:bg-[#2A2A2A] hover:bg-gray-100 dark:hover:bg-[#333] border border-gray-200 dark:border-[#3b4354] hover:border-red-500/50 transition-all text-left group"
                  >
                    <div className="flex items-center justify-between pointer-events-none">
                      <span className="block font-bold text-gray-900 dark:text-white text-sm">{mod.label}</span>
                      <ChevronRight size={14} className="text-gray-400 group-hover:text-red-400 pointer-events-none" />
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

    </div>
  );
};

export default MyAssistantsScreen;