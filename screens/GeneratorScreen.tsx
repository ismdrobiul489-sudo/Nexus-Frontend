import React, { useState, useEffect } from 'react';
import { Sparkles, Send, Edit3, ListPlus, Lightbulb, Quote, ChevronDown, Bot, Image as ImageIcon, Clapperboard, CheckCircle } from 'lucide-react';
import ManualPostScreen from './ManualPostScreen';
import VideoCreatorScreen from './VideoCreatorScreen';
import { storageService } from '../services/storageService';
import { SocialPlatform, GeneratedPost, SocialMediaAccount } from '../types';
import { generatePostWithGemini, generatePostFromTopic as generateGeminiTopic } from '../services/geminiService';
import { generatePostWithGroq, generatePostFromTopic as generateGroqTopic } from '../services/groqService';
// import { publishToFacebook, uploadPhoto } from '../services/facebookService';
import { manualService } from '../services/manualService';
import { generatePostWithOpenRouter } from '../services/openRouterService';

interface GeneratorScreenProps {
  initialText?: string;
  sourceUrl?: string;
  onSuccess: () => void;
}

// Mock Service Hook for Data Retrieval (fetching from real storage)
const useAllSavedModels = () => {
  const [models, setModels] = useState<{ id: string, name: string, model: string, provider: string, apiKey: string }[]>([]);

  useEffect(() => {
    const settings = storageService.getSettings();
    if (settings.aiConfigs && settings.aiConfigs.length > 0) {
      setModels(settings.aiConfigs.map(c => ({
        id: c.id,
        name: `${c.configName} (${c.provider})`,
        model: c.model,
        provider: c.provider,
        apiKey: c.apiKey
      })));
    } else if (settings.geminiApiKey) {
      // Fallback if only legacy key exists
      setModels([{
        id: 'legacy-default',
        name: 'Default Assistant (Gemini)',
        model: 'gemini-1.5-flash',
        provider: 'Gemini',
        apiKey: settings.geminiApiKey
      }]);
    }
  }, []);

  return models;
};

const GeneratorScreen: React.FC<GeneratorScreenProps> = ({ initialText = '', sourceUrl = '', onSuccess }) => {
  const [mode, setMode] = useState<'text' | 'photo' | 'video-maker'>('text');
  const [inputText, setInputText] = useState(initialText);
  const [generatedContent, setGeneratedContent] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [isPublishing, setIsPublishing] = useState(false);
  const [error, setError] = useState('');

  // Model Selection State
  const savedModels = useAllSavedModels();
  const [selectedConfigId, setSelectedConfigId] = useState('');
  const [selectedModel, setSelectedModel] = useState('');
  const [apiKey, setApiKey] = useState('');

  // Account Selection State
  const [targetPageIds, setTargetPageIds] = useState<string[]>([]);
  const [pages, setPages] = useState<SocialMediaAccount[]>([]);



  // Initialize Selection
  useEffect(() => {
    if (savedModels.length > 0 && !selectedConfigId) {
      setSelectedConfigId(savedModels[0].id);
    }
  }, [savedModels]);

  // Sync API Key and Model when selection changes
  useEffect(() => {
    const config = savedModels.find(m => m.id === selectedConfigId);
    if (config) {
      setApiKey(config.apiKey);
      setSelectedModel(config.model);
    }
  }, [selectedConfigId, savedModels]);

  // Load Accounts
  useEffect(() => {
    const settings = storageService.getSettings();
    const allPages = settings.socialMediaAccounts || [];
    setPages(allPages);
    if (allPages.length > 0 && targetPageIds.length === 0) {
      setTargetPageIds([allPages[0].pageId || allPages[0].id]);
    }
  }, []);

  // Handle initial text from navigation
  useEffect(() => {
    if (initialText) {
      setInputText(initialText);
      setMode('text');
    }
  }, [initialText]);

  const handleGenerate = async () => {
    setError('');

    if (!apiKey) {
      setError("Please select a valid AI configuration or set your API Key in Settings.");
      return;
    }

    if (mode === 'text' && !inputText) {
      setError("Please enter text.");
      return;
    }

    setIsGenerating(true);
    try {
      let result = '';
      const config = savedModels.find(m => m.id === selectedConfigId);
      const provider = config?.provider || 'Gemini';

      if (provider === 'Groq') {
        result = await generatePostWithGroq(apiKey, inputText, selectedModel);
      } else if (provider === 'OpenRouter') {
        result = await generatePostWithOpenRouter(apiKey, inputText, selectedModel);
      } else {
        // Default to Gemini
        result = await generatePostWithGemini(apiKey, inputText, selectedModel);
      }
      setGeneratedContent(result);
    } catch (err: any) {
      setError(err.message || "Generation failed");
    } finally {
      setIsGenerating(false);
    }
  };

  const handleAddToQueue = async () => {
    if (!generatedContent || targetPageIds.length === 0) {
      alert("Please select at least one account.");
      return;
    }

    setIsPublishing(true);
    try {
      const result = await manualService.publish({
        caption: generatedContent,
        accounts: targetPageIds,
        queue_only: true
      });
      alert(`Queued! ${result.message}`);
      onSuccess();
    } catch (e: any) {
      setError("Failed to queue: " + e.message);
    } finally {
      setIsPublishing(false);
    }
  };

  const handlePublishNow = async () => {
    if (!generatedContent || targetPageIds.length === 0) {
      alert("Please select at least one account.");
      return;
    }

    setIsPublishing(true);
    try {
      const result = await manualService.publish({
        caption: generatedContent,
        accounts: targetPageIds,
        queue_only: false // Backend will still handle it as a Job
      });
      alert(`Sent to Backend! ${result.message}`);
      onSuccess();
    } catch (e: any) {
      setError("Failed to publish: " + e.message);
    } finally {
      setIsPublishing(false);
    }
  };

  return (
    <div className="p-4 md:p-6 pb-24 w-full max-w-5xl mx-auto bg-gray-50 dark:bg-[#101622]">
      <h2 className="text-2xl font-bold text-gray-800 dark:text-white mb-4">Create Content</h2>

      {/* Tabs */}
      <div className="flex p-1 bg-gray-200 dark:bg-gray-700 rounded-lg mb-4">
        <button
          onClick={() => setMode('text')}
          className={`flex-1 py-2 text-sm font-medium rounded-md transition-all flex items-center justify-center gap-2 ${mode === 'text' ? 'bg-white dark:bg-gray-600 shadow text-blue-600 dark:text-blue-300' : 'text-gray-600 dark:text-gray-300'
            }`}
        >
          <Quote size={16} /> Text / RSS
        </button>
        <button
          onClick={() => setMode('photo')}
          className={`flex-1 py-2 text-sm font-medium rounded-md transition-all flex items-center justify-center gap-2 ${mode === 'photo' ? 'bg-white dark:bg-gray-600 shadow text-purple-600 dark:text-purple-300' : 'text-gray-600 dark:text-gray-300'
            }`}
        >
          <ImageIcon size={16} /> Photo
        </button>

        <button
          onClick={() => setMode('video-maker')}
          className={`flex-1 py-2 text-sm font-medium rounded-md transition-all flex items-center justify-center gap-2 ${mode === 'video-maker' ? 'bg-white dark:bg-gray-600 shadow text-red-600 dark:text-red-300' : 'text-gray-600 dark:text-gray-300'
            }`}
        >
          <Clapperboard size={16} /> Video
        </button>
      </div>

      {mode === 'text' ? (
        <>
          <div className="mb-4">
            <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-2">Select AI Assistant/Model</label>
            <div className="relative">
              <div className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 dark:text-gray-400">
                <Bot size={18} />
              </div>
              <select
                value={selectedConfigId}
                onChange={(e) => setSelectedConfigId(e.target.value)}
                className="w-full pl-10 pr-10 py-3 bg-white dark:bg-[#1C1E21] border border-gray-300 dark:border-[#3b4354] rounded-xl text-gray-700 dark:text-white text-sm appearance-none focus:ring-2 focus:ring-blue-500 outline-none shadow-sm"
              >
                <option value="" disabled>Choose a saved configuration...</option>
                {savedModels.map(m => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                  </option>
                ))}
              </select>
              <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-gray-400">
                <ChevronDown size={18} />
              </div>
            </div>
          </div>
          <div className="mb-4">
            <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-2">Post To Accounts</label>
            <div className="flex flex-wrap gap-2">
              {pages.map(page => {
                const isSelected = targetPageIds.includes(page.pageId || page.id);
                return (
                  <button
                    key={page.id}
                    onClick={() => {
                      const pid = page.pageId || page.id;
                      if (isSelected) {
                        setTargetPageIds(targetPageIds.filter(id => id !== pid));
                      } else {
                        setTargetPageIds([...targetPageIds, pid]);
                      }
                    }}
                    className={`px-3 py-2 rounded-lg text-xs font-medium flex items-center gap-2 transition-all border ${isSelected
                      ? 'bg-blue-50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-800 text-blue-700 dark:text-blue-300 shadow-sm'
                      : 'bg-white dark:bg-[#1C1E21] border-gray-200 dark:border-[#3b4354] text-gray-600 dark:text-gray-400 hover:border-blue-300'
                      }`}
                  >
                    <div className={`w-2 h-2 rounded-full ${isSelected ? 'bg-blue-500' : 'bg-gray-300 dark:bg-gray-600'}`} />
                    {page.accountName}
                    {isSelected && <CheckCircle size={12} className="text-blue-500" />}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mb-6">
            <>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Source Content</label>
              <textarea
                className="w-full h-32 p-3 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none resize-none text-sm bg-gray-50 dark:bg-gray-800 dark:border-gray-700 dark:text-white"
                placeholder="Paste text here or select from RSS..."
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
              />
            </>
          </div>

          <button
            onClick={handleGenerate}
            disabled={isGenerating}
            className={`w-full py-3 rounded-lg font-medium flex items-center justify-center gap-2 mb-6 transition-all ${isGenerating ? 'bg-gray-300 dark:bg-gray-700 text-gray-500 dark:text-gray-400' : 'bg-blue-600 hover:bg-blue-700'
              } text-white shadow-lg shadow-blue-200 dark:shadow-none`}
          >
            <Sparkles size={20} className={isGenerating ? "animate-spin" : ""} />
            {isGenerating ? 'Generating...' : 'Generate Post'}
          </button>

          {error && (
            <div className="bg-red-100 dark:bg-red-900/20 border border-red-400 dark:border-red-800 text-red-700 dark:text-red-300 px-4 py-3 rounded mb-4 text-sm animate-fade-in">
              {error}
            </div>
          )}

          {generatedContent && (
            <div className="bg-white dark:bg-[#1C1E21] p-4 rounded-lg shadow-md border border-gray-200 dark:border-[#3b4354] animate-fade-in">
              <div className="flex justify-between items-center mb-2">
                <h3 className="font-semibold text-gray-800 dark:text-white flex items-center gap-2">
                  <Edit3 size={16} /> Generated Post
                </h3>
                <span className="text-[10px] text-gray-400 dark:text-gray-500 bg-gray-100 dark:bg-gray-800 px-2 py-1 rounded-full">
                  {selectedModel}
                </span>
              </div>
              <textarea
                className="w-full h-32 p-3 border border-gray-100 dark:border-gray-700 rounded-md mb-4 outline-none focus:border-blue-500 text-gray-800 dark:text-white text-sm bg-white dark:bg-gray-800"
                value={generatedContent}
                onChange={(e) => setGeneratedContent(e.target.value)}
              />

              <div className="grid grid-cols-2 gap-3">
                <button
                  onClick={handleAddToQueue}
                  disabled={isPublishing}
                  className="py-3 bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-white rounded-lg font-medium flex items-center justify-center gap-2 hover:bg-gray-200 dark:hover:bg-gray-600"
                >
                  <ListPlus size={18} />
                  Queue
                </button>
                <button
                  onClick={handlePublishNow}
                  disabled={isPublishing}
                  className={`py-3 rounded-lg font-medium flex items-center justify-center gap-2 ${isPublishing ? 'bg-blue-400' : 'bg-blue-600 hover:bg-blue-700'
                    } text-white shadow-lg`}
                >
                  <Send size={18} />
                  {isPublishing ? '...' : 'Publish Now'}
                </button>
              </div>
            </div>
          )}
        </>
      ) : mode === 'photo' ? (
        <ManualPostScreen showHeader={false} />
      ) : mode === 'video-maker' ? (
        <VideoCreatorScreen />
      ) : (
        <p className="text-gray-500 text-center p-8">Select a mode above.</p>
      )}
    </div>
  );
};

export default GeneratorScreen;