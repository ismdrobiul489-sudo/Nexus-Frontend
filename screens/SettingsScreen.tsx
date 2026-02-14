
import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  ChevronRight,
  Facebook,
  Trash2,
  ArrowLeft,
  Bot,
  Moon,
  Sun,
  Monitor,
  Database,
  Plus,
  Edit2,
  Clock,
  Globe,
  Video,
  CheckCircle,
  XCircle,
  Loader2
} from 'lucide-react';
import { storageService } from '../services/storageService';
import { syncService } from '../services/syncService';
import { AppSettings, AiConfig, AiProvider, ImageGenConfig } from '../types';
import AIConfigModal from '../components/AIConfigModal';
import ImageConfigModal from '../components/ImageConfigModal';
import SocialMediaConfigScreen from './SocialMediaConfigScreen';
import TimeSettingScreen from './TimeSettingScreen';
import { ncakitService } from '../services/ncakitService';
import { notificationService } from '../services/notificationService';
import { httpClient } from '../utils/httpClient';

import { Preferences } from '@capacitor/preferences';
import LogsScreen from './LogsScreen';

interface SettingsScreenProps {
  setActiveTab: (tab: string) => void;
}

const SettingsScreen: React.FC<SettingsScreenProps> = ({ setActiveTab }) => {
  const [settings, setSettings] = useState<AppSettings>(storageService.getSettings());
  const [view, setView] = useState<'main' | 'ai_config' | 'img_config' | 'social_config' | 'time_config' | 'nca_config' | 'backend_config' | 'logs_view'>('main');

  // --- NCA API State ---
  const [ncaUrl, setNcaUrl] = useState(settings.ncaApiUrl || '');
  const [ncaStatus, setNcaStatus] = useState<'idle' | 'checking' | 'verified' | 'failed'>('idle');

  // --- Backend URL State ---
  const [backendUrlInput, setBackendUrlInput] = useState(settings.backendUrl || 'http://localhost:8000');
  const [backendStatus, setBackendStatus] = useState<'idle' | 'checking' | 'verified' | 'failed'>('idle');

  // Listen for Storage Updates (Background Sync)
  useEffect(() => {
    const handleStorageUpdate = () => {
      console.log('[Settings] Storage update detected, refreshing state...');
      const updatedSettings = storageService.getSettings();
      setSettings(updatedSettings);

      // Also update input states if they are currently idle (not being edited)
      setNcaUrl(updatedSettings.ncaApiUrl || '');
      setBackendUrlInput(updatedSettings.backendUrl || 'http://localhost:8000');
    };

    window.addEventListener('fba_storage_update', handleStorageUpdate);
    return () => window.removeEventListener('fba_storage_update', handleStorageUpdate);
  }, []);

  // Sync Input States with Settings when they change (e.g. from Storage Event)
  useEffect(() => {
    if (settings.ncaApiUrl !== undefined) {
      setNcaUrl(settings.ncaApiUrl || '');
    }
    if (settings.backendUrl !== undefined) {
      setBackendUrlInput(settings.backendUrl || 'http://localhost:8000');
    }
  }, [settings.ncaApiUrl, settings.backendUrl]);

  // Verify Backend URL by checking /health endpoint
  const handleVerifyBackend = async () => {
    if (!backendUrlInput) return;
    setBackendStatus('checking');
    try {
      const trimmedUrl = backendUrlInput.trim().replace(/\/$/, ''); // Remove trailing slash
      const response = await httpClient.get('/health', {
        useBaseUrl: false,
        headers: { 'Accept': 'application/json' }
      });

      if (response.ok) {
        const data = await response.json();
        // Check if it's our FastAPI server by looking for expected response
        if (data.status === 'healthy' || data.status === 'ok' || response.status === 200) {
          setBackendStatus('verified');
          updateSetting('backendUrl', trimmedUrl);
          console.log('[Settings] Backend URL verified and saved:', trimmedUrl);
        } else {
          setBackendStatus('failed');
        }
      } else {
        setBackendStatus('failed');
      }
    } catch (error) {
      console.error('[Settings] Backend verification failed:', error);
      setBackendStatus('failed');
    }
  };

  // --- AI Config State ---
  const [showAiForm, setShowAiForm] = useState(false);
  const [editingConfig, setEditingConfig] = useState<AiConfig | null>(null);

  // --- Image Config State ---
  const [showImageForm, setShowImageForm] = useState(false);
  const [editingImageConfig, setEditingImageConfig] = useState<ImageGenConfig | null>(null);

  const updateSetting = (key: keyof AppSettings, value: any) => {
    const newSettings = { ...settings, [key]: value };
    setSettings(newSettings);
    storageService.saveSettings(newSettings);
  };

  // --- Handlers: AI Configuration ---

  const handleEditAiConfig = (config: AiConfig) => {
    setEditingConfig(config);
    setShowAiForm(true);
  };

  const handleCloseAiModal = () => {
    setShowAiForm(false);
    setEditingConfig(null);
  };

  const handleSaveAiConfig = async (configData: Partial<AiConfig>) => { // Make async
    if (!configData.configName || !configData.apiKey) return;

    let updatedConfigs: AiConfig[];

    if (editingConfig) {
      // Update existing
      updatedConfigs = settings.aiConfigs.map(c =>
        c.id === editingConfig.id
          ? { ...c, ...configData } as AiConfig
          : c
      );
    } else {
      // Create new
      const config: AiConfig = {
        id: Date.now().toString(),
        configName: configData.configName,
        provider: (configData.provider as AiProvider) || 'Gemini',
        model: configData.model || 'gemini-1.5-pro',
        apiKey: configData.apiKey
      };
      updatedConfigs = [...settings.aiConfigs, config];

      // Legacy Sync: If it's a Gemini key, also set the legacy geminiApiKey so existing services work
      if (config.provider === 'Gemini' && !settings.geminiApiKey) {
        updateSetting('geminiApiKey', config.apiKey);
      }
    }

    // 2. Save to local storage synchronously (returns value)
    const newSettings = { ...settings, aiConfigs: updatedConfigs };
    setSettings(newSettings);

    // 3. Persist and wait for sync
    try {
      await storageService.saveSettings(newSettings);
      console.log('[Settings] Syncing AI Config changes to Backend...');
      await syncService.syncAll();
      handleCloseAiModal();
    } catch (err) {
      console.error('[Settings] Save failed:', err);
      notificationService.sendNotification("Error", "Failed to save settings to server.");
    }
  };

  const handleDeleteAiConfig = async (id: string) => { // Make async
    if (confirm('Are you sure you want to delete this configuration?')) {
      const updated = settings.aiConfigs.filter(c => c.id !== id);
      updateSetting('aiConfigs', updated);
      // Trigger Background Sync
      await syncService.syncAll();
    }
  };

  // --- Handlers: Image Configuration ---

  const handleEditImageConfig = (config: ImageGenConfig) => {
    setEditingImageConfig(config);
    setShowImageForm(true);
  };

  const handleCloseImageModal = () => {
    setShowImageForm(false);
    setEditingImageConfig(null);
  };

  const handleSaveImageConfig = async (configData: Partial<ImageGenConfig>) => { // Make async
    if (!configData.label || !configData.workerUrl || !configData.apiKey) return;

    let updatedConfigs: ImageGenConfig[];

    if (editingImageConfig) {
      updatedConfigs = (settings.imageGenConfigs || []).map(c =>
        c.id === editingImageConfig.id
          ? { ...c, ...configData } as ImageGenConfig
          : c
      );
    } else {
      const config: ImageGenConfig = {
        id: Date.now().toString(),
        label: configData.label || 'New Image Worker',
        provider: 'Cloudflare',
        workerUrl: configData.workerUrl || '',
        apiKey: configData.apiKey || ''
      };
      updatedConfigs = [...(settings.imageGenConfigs || []), config];
    }

    // 2. Update state and persists
    const newSettings = { ...settings, imageGenConfigs: updatedConfigs };
    setSettings(newSettings);

    try {
      await storageService.saveSettings(newSettings);
      handleCloseImageModal();
      console.log('[Settings] Syncing Image Config changes to Backend...');
      await syncService.syncAll();
    } catch (err) {
      console.error('[Settings] Save failed:', err);
      notificationService.sendNotification("Error", "Failed to save settings to server.");
    }
  };

  const handleDeleteImageConfig = async (id: string) => { // Make async
    if (confirm('Are you sure you want to delete this configuration?')) {
      const updated = (settings.imageGenConfigs || []).filter(c => c.id !== id);
      updateSetting('imageGenConfigs', updated);
      // Trigger Background Sync
      await syncService.syncAll();
    }
  };

  // --- Handlers: Theme ---

  const toggleTheme = () => {
    // Binary toggle: If dark, go light. Otherwise (light or system), go dark.
    const newTheme = settings.theme === 'dark' ? 'light' : 'dark';
    updateSetting('theme', newTheme);

    // Apply immediately
    if (newTheme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  };

  // --- Handlers: Backup/Restore (ENCRYPTED) ---

  // --- Handlers: Backup/Restore (SERVER-SIDE) ---
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleExport = async () => {
    try {
      // Direct download from API
      const response = await httpClient.get('/api/settings/backup');

      if (!response.ok) throw new Error("Export failed");

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      // Use .nexus extension
      a.download = `nexus_backup_${new Date().toISOString().slice(0, 10)}.nexus`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);

    } catch (e) {
      console.error("Export Failed", e);
      alert("Export failed. Ensure server is running.");
    }
  };

  const handleImportClick = () => {
    fileInputRef.current?.click();
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Check extension
    if (!file.name.endsWith('.nexus')) {
      alert("Invalid file type. Please select a .nexus file.");
      e.target.value = '';
      return;
    }

    if (!confirm("WARNING: Restoring data will MERGE/OVERWRITE server settings.\n\nContinue?")) {
      e.target.value = '';
      return;
    }

    const formData = new FormData();
    formData.append('file', file);

    try {
      const response = await httpClient.post('/api/settings/restore', formData);

      if (!response.ok) throw new Error("Import failed");

      const res = await response.json();
      alert(`Success: ${res.message}. App will reload.`);
      window.location.reload();

    } catch (err) {
      console.error(err);
      alert('Restore failed. Check server logs or ensure file is valid.');
    }
    e.target.value = '';
  };

  // --- Render: Time Config Sub-Screen ---
  if (view === 'time_config') {
    return <TimeSettingScreen onBack={() => setView('main')} />;
  }

  // --- Render: Social Media Config Sub-Screen ---
  if (view === 'social_config') {
    return <SocialMediaConfigScreen onBack={() => setView('main')} />;
  }

  // --- Render: NCA API Config Sub-Screen ---
  if (view === 'nca_config') {
    const handleVerifyNca = async () => {
      if (!ncaUrl) return;
      setNcaStatus('checking');
      try {
        // Use verifyHealthWithUrl with the input URL directly (before saving)
        const trimmedUrl = ncaUrl.trim(); // Remove whitespace
        const isHealthy = await ncakitService.verifyHealthWithUrl(trimmedUrl);
        if (isHealthy) {
          setNcaStatus('verified');
          updateSetting('ncaApiUrl', trimmedUrl); // Save trimmed URL
          console.log('[Settings] NCA API URL saved:', trimmedUrl);
          // Verify it was saved correctly
          const savedUrl = storageService.getSettings().ncaApiUrl;
          console.log('[Settings] Verified saved URL:', savedUrl);
        } else {
          setNcaStatus('failed');
        }
      } catch {
        setNcaStatus('failed');
      }
    };

    return (
      <div className="flex flex-col bg-gray-50 dark:bg-[#101622]">
        <div className="bg-white dark:bg-[#1C1E21] px-4 py-4 flex items-center gap-3 sticky top-0 z-10 shadow-sm border-b border-gray-100 dark:border-[#3b4354]">
          <button onClick={() => setView('main')} className="p-2 -ml-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-full">
            <ArrowLeft size={24} className="text-gray-700 dark:text-gray-200" />
          </button>
          <h1 className="text-xl font-bold text-gray-900 dark:text-white">NCA API Configuration</h1>
        </div>

        <div className="flex-1 overflow-y-auto p-4 pb-24">
          <div className="bg-white dark:bg-[#1C1E21] p-4 rounded-xl shadow-sm border border-gray-100 dark:border-[#3b4354]">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center text-white">
                <Video size={20} />
              </div>
              <div>
                <h3 className="font-bold text-gray-800 dark:text-gray-200">NCA Video API</h3>
                <p className="text-xs text-gray-500 dark:text-gray-400">Neural Content Automation Toolkit</p>
              </div>
            </div>

            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">API URL</label>
              <input
                type="text"
                value={ncaUrl}
                onChange={(e) => {
                  setNcaUrl(e.target.value);
                  setNcaStatus('idle');
                }}
                placeholder="https://your-space.hf.space"
                className="w-full p-3 border border-gray-200 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-purple-500 focus:border-transparent"
              />
            </div>

            {/* HuggingFace Token for Private Repos */}
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                HuggingFace Token <span className="text-xs text-gray-400">(Optional)</span>
              </label>
              <input
                type="password"
                value={settings.hfToken || ''}
                onChange={(e) => updateSetting('hfToken', e.target.value)}
                placeholder="hf_xxxxxxxxxxxxxxxx"
                className="w-full p-3 border border-gray-200 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-purple-500 focus:border-transparent"
              />
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                Required for private HF datasets. Get from huggingface.co/settings/tokens
              </p>
            </div>

            {/* HuggingFace Repo */}
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                HuggingFace Repo <span className="text-xs text-gray-400">(Optional)</span>
              </label>
              <input
                type="text"
                value={settings.hfRepo || ''}
                onChange={(e) => updateSetting('hfRepo', e.target.value)}
                placeholder="username/repo-name"
                className="w-full p-3 border border-gray-200 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-purple-500 focus:border-transparent"
              />
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                HuggingFace repository for video storage. Format: username/repo-name
              </p>
            </div>

            <button
              onClick={handleVerifyNca}
              disabled={!ncaUrl || ncaStatus === 'checking'}
              className={`w-full py-3 rounded-lg font-medium flex items-center justify-center gap-2 transition-all ${ncaStatus === 'checking'
                ? 'bg-gray-200 dark:bg-gray-700 text-gray-500'
                : 'bg-purple-600 hover:bg-purple-700 text-white'
                }`}
            >
              {ncaStatus === 'checking' ? (
                <>
                  <Loader2 size={18} className="animate-spin" />
                  Checking...
                </>
              ) : (
                'Verify & Save'
              )}
            </button>

            {/* Status Indicator */}
            {ncaStatus === 'verified' && (
              <div className="mt-4 p-3 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg flex items-center gap-2 text-green-700 dark:text-green-300">
                <CheckCircle size={18} />
                <span className="text-sm font-medium">Connected Successfully!</span>
              </div>
            )}
            {ncaStatus === 'failed' && (
              <div className="mt-4 p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg flex items-center gap-2 text-red-700 dark:text-red-300">
                <XCircle size={18} />
                <span className="text-sm font-medium">Connection Failed. Check URL and try again.</span>
              </div>
            )}

            <p className="mt-4 text-xs text-gray-500 dark:text-gray-400">
              Enter your NCAKit server URL. The app will verify the connection by calling the /health endpoint.
            </p>
          </div>
        </div>
      </div>
    );
  }

  // --- Render: Backend URL Config Sub-Screen ---
  if (view === 'backend_config') {
    return (
      <div className="flex flex-col bg-gray-50 dark:bg-[#101622]">
        <div className="bg-white dark:bg-[#1C1E21] px-4 py-4 flex items-center gap-3 sticky top-0 z-10 shadow-sm border-b border-gray-100 dark:border-[#3b4354]">
          <button onClick={() => setView('main')} className="p-2 -ml-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-full">
            <ArrowLeft size={24} className="text-gray-700 dark:text-gray-200" />
          </button>
          <h1 className="text-xl font-bold text-gray-900 dark:text-white">Backend URL</h1>
        </div>

        <div className="flex-1 overflow-y-auto p-4 pb-24">
          <div className="bg-white dark:bg-[#1C1E21] p-4 rounded-xl shadow-sm border border-gray-100 dark:border-[#3b4354]">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-green-500 to-emerald-500 flex items-center justify-center text-white">
                <Database size={20} />
              </div>
              <div>
                <h3 className="font-bold text-gray-800 dark:text-gray-200">FastAPI Backend</h3>
                <p className="text-xs text-gray-500 dark:text-gray-400">Sync, AI Generation, Publishing</p>
              </div>
            </div>

            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Backend URL</label>
              <input
                type="text"
                value={backendUrlInput}
                onChange={(e) => {
                  setBackendUrlInput(e.target.value);
                  setBackendStatus('idle'); // Reset status when URL changes
                }}
                placeholder="http://localhost:8000"
                className="w-full p-3 border border-gray-200 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-green-500 focus:border-transparent"
              />
            </div>

            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">App Secret Key</label>
              <input
                type="password"
                value={settings.appSecretKey || ''}
                onChange={(e) => updateSetting('appSecretKey', e.target.value)}
                placeholder="SECURE_AUTOMATION_APP_KEY_2025"
                className="w-full p-3 border border-gray-200 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-green-500 focus:border-transparent"
              />
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                Shared secret for Backend Authentication (X-App-Secret header).
              </p>
            </div>

            {/* Verify & Save Button */}
            <button
              onClick={handleVerifyBackend}
              disabled={backendStatus === 'checking' || !backendUrlInput.trim()}
              className={`w-full py-3 px-4 rounded-lg font-medium flex items-center justify-center gap-2 transition-all ${backendStatus === 'checking'
                ? 'bg-gray-400 cursor-wait'
                : backendStatus === 'verified'
                  ? 'bg-green-500 hover:bg-green-600'
                  : backendStatus === 'failed'
                    ? 'bg-red-500 hover:bg-red-600'
                    : 'bg-gradient-to-r from-green-500 to-emerald-500 hover:from-green-600 hover:to-emerald-600'
                } text-white`}
            >
              {backendStatus === 'checking' && <Loader2 size={18} className="animate-spin" />}
              {backendStatus === 'verified' && <CheckCircle size={18} />}
              {backendStatus === 'failed' && <XCircle size={18} />}
              {backendStatus === 'checking' ? 'Verifying...' : backendStatus === 'verified' ? 'Connected & Saved!' : backendStatus === 'failed' ? 'Connection Failed - Retry' : 'Verify & Save'}
            </button>

            {/* Status Messages */}
            {backendStatus === 'verified' && (
              <div className="mt-3 p-3 bg-green-50 dark:bg-green-900/30 border border-green-200 dark:border-green-700 rounded-lg flex items-center gap-2 text-green-700 dark:text-green-300">
                <CheckCircle size={18} />
                <span className="text-sm font-medium">Backend server verified and saved!</span>
              </div>
            )}

            {backendStatus === 'failed' && (
              <div className="mt-3 p-3 bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-700 rounded-lg flex items-center gap-2 text-red-700 dark:text-red-300">
                <XCircle size={18} />
                <span className="text-sm font-medium">Could not connect. Check URL and ensure server is running.</span>
              </div>
            )}

            <p className="mt-4 text-xs text-gray-500 dark:text-gray-400">
              Enter your FastAPI backend server URL. The app will verify by calling the /health endpoint.
            </p>
          </div>
        </div>
      </div>
    );
  }

  // --- Render: AI Config Sub-Screen ---

  if (view === 'ai_config') {
    return (
      <div className="flex flex-col bg-gray-50 dark:bg-[#101622]">
        <div className="bg-white dark:bg-[#1C1E21] px-4 py-4 flex items-center gap-3 sticky top-0 z-10 shadow-sm border-b border-gray-100 dark:border-[#3b4354]">
          <button onClick={() => setView('main')} className="p-2 -ml-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-full">
            <ArrowLeft size={24} className="text-gray-700 dark:text-gray-200" />
          </button>
          <h1 className="text-xl font-bold text-gray-900 dark:text-white">Manage AI Models</h1>
        </div>

        <div className="flex-1 overflow-y-auto p-4">
          {settings.aiConfigs.length === 0 ? (
            <div className="text-center py-12 opacity-50">
              <Bot size={48} className="mx-auto text-gray-400 mb-4" />
              <p className="text-gray-600 font-medium">No AI models configured</p>
            </div>
          ) : (
            <div className="space-y-3 pb-24">
              {settings.aiConfigs.map(config => (
                <div key={config.id} className="bg-white dark:bg-[#1C1E21] p-4 rounded-xl shadow-sm border border-gray-100 dark:border-[#3b4354] flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 rounded-full bg-blue-50 flex items-center justify-center text-blue-600">
                      <Bot size={20} />
                    </div>
                    <div>
                      <h3 className="font-bold text-gray-800 dark:text-gray-200">{config.configName}</h3>
                      <p className="text-xs text-gray-500 dark:text-gray-400 font-medium uppercase tracking-wide">
                        {config.provider} • <span className="text-gray-400">{config.model}</span>
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    <button onClick={() => handleEditAiConfig(config)} className="text-gray-400 hover:text-blue-600 p-2 transition-colors">
                      <Edit2 size={18} />
                    </button>
                    <button onClick={() => handleDeleteAiConfig(config.id)} className="text-gray-400 hover:text-red-500 p-2 transition-colors">
                      <Trash2 size={18} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Floating Action Button */}
        <button
          onClick={() => {
            setEditingConfig(null);
            setShowAiForm(true);
          }}
          className="fixed bottom-32 right-6 w-14 h-14 bg-blue-600 hover:bg-blue-700 text-white rounded-full shadow-lg flex items-center justify-center transition-transform active:scale-95 z-[60]"
        >
          <Plus size={28} />
        </button>

        {/* Reusable AI Form Component */}
        <AIConfigModal
          visible={showAiForm}
          onClose={handleCloseAiModal}
          onSave={handleSaveAiConfig}
          initialConfig={editingConfig}
        />
      </div>
    );
  }

  // --- Render: Image Config Sub-Screen ---

  if (view === 'img_config') {
    return (
      <div className="flex flex-col h-full bg-gray-50 dark:bg-[#101622]">
        <div className="bg-white dark:bg-[#1C1E21] px-4 py-4 flex items-center gap-3 sticky top-0 z-10 shadow-sm border-b border-gray-100 dark:border-[#3b4354]">
          <button onClick={() => setView('main')} className="p-2 -ml-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-full">
            <ArrowLeft size={24} className="text-gray-700 dark:text-gray-200" />
          </button>
          <h1 className="text-xl font-bold text-gray-900 dark:text-white">Manage Image Workers</h1>
        </div>

        <div className="flex-1 overflow-y-auto p-4">
          {(!settings.imageGenConfigs || settings.imageGenConfigs.length === 0) ? (
            <div className="text-center py-12 opacity-50">
              <div className="mx-auto text-gray-400 mb-4 w-12 h-12 flex items-center justify-center bg-gray-100 dark:bg-gray-800 rounded-full">
                <Edit2 size={24} />
              </div>
              <p className="text-gray-600 font-medium">No Image Workers configured</p>
            </div>
          ) : (
            <div className="space-y-3 pb-24">
              {settings.imageGenConfigs.map(config => (
                <div key={config.id} className="bg-white dark:bg-[#1C1E21] p-4 rounded-xl shadow-sm border border-gray-100 dark:border-[#3b4354] flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 rounded-full bg-purple-50 flex items-center justify-center text-purple-600">
                      <Edit2 size={20} />
                    </div>
                    <div>
                      <h3 className="font-bold text-gray-800 dark:text-gray-200">{config.label}</h3>
                      <p className="text-xs text-gray-500 dark:text-gray-400 font-medium truncate max-w-[200px]">
                        {config.workerUrl}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    <button onClick={() => handleEditImageConfig(config)} className="text-gray-400 hover:text-blue-600 p-2 transition-colors">
                      <Edit2 size={18} />
                    </button>
                    <button onClick={() => handleDeleteImageConfig(config.id)} className="text-gray-400 hover:text-red-500 p-2 transition-colors">
                      <Trash2 size={18} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Floating Action Button */}
        <button
          onClick={() => {
            setEditingImageConfig(null);
            setShowImageForm(true);
          }}
          className="fixed bottom-32 right-6 w-14 h-14 bg-blue-600 hover:bg-blue-700 text-white rounded-full shadow-lg flex items-center justify-center transition-transform active:scale-95 z-[60]"
        >
          <Plus size={28} />
        </button>

        <ImageConfigModal
          visible={showImageForm}
          onClose={handleCloseImageModal}
          onSave={handleSaveImageConfig}
          initialConfig={editingImageConfig}
        />
      </div>
    );
  }

  // --- Render: Custom In-App Console ---
  if (view === 'logs_view') {
    return <LogsScreen onBack={() => setView('main')} />;
  }

  // --- Render: Main Settings Screen ---

  return (
    <div className="flex flex-col bg-white dark:bg-background-dark pb-32">
      {/* Header */}
      <div className="bg-white dark:bg-[#1C1E21] px-4 py-3 flex items-center gap-3 sticky top-0 z-10 border-b border-gray-100 dark:border-[#3b4354]">
        <button onClick={() => setActiveTab('home')} className="p-2 -ml-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-full">
          <ArrowLeft size={20} className="text-gray-700 dark:text-gray-200" />
        </button>
        <h1 className="text-lg font-bold text-gray-900 dark:text-white">Settings</h1>
      </div>

      <div className="p-0">

        {/* 1. AI API Configuration */}
        <div
          onClick={() => setView('ai_config')}
          className="flex items-center justify-between p-3 border-b border-gray-50 dark:border-[#3b4354] hover:bg-gray-50 dark:hover:bg-gray-800 cursor-pointer active:bg-gray-100 dark:active:bg-gray-700 transition-colors"
        >
          <div className="flex items-center gap-3">
            <div className="text-blue-600 dark:text-blue-400">
              <Bot size={20} />
            </div>
            <span className="font-medium text-gray-900 dark:text-white text-sm">AI API Configuration</span>
          </div>
          <ChevronRight size={16} className="text-gray-300" />
        </div>

        {/* 2. IMG API Configuration (New) */}
        <div
          onClick={() => setView('img_config')}
          className="flex items-center justify-between p-3 border-b border-gray-50 dark:border-[#3b4354] hover:bg-gray-50 dark:hover:bg-gray-800 cursor-pointer active:bg-gray-100 dark:active:bg-gray-700 transition-colors"
        >
          <div className="flex items-center gap-3">
            <div className="text-purple-600 dark:text-purple-400">
              <Edit2 size={20} />
            </div>
            <span className="font-medium text-gray-900 dark:text-white text-sm">IMG API Configuration</span>
          </div>
          <ChevronRight size={16} className="text-gray-300" />
        </div>

        {/* 3. NCA Video API */}
        <div
          onClick={() => setView('nca_config')}
          className="flex items-center justify-between p-3 border-b border-gray-50 dark:border-[#3b4354] hover:bg-gray-50 dark:hover:bg-gray-800 cursor-pointer active:bg-gray-100 dark:active:bg-gray-700 transition-colors"
        >
          <div className="flex items-center gap-3">
            <div className="text-pink-600 dark:text-pink-400">
              <Video size={20} />
            </div>
            <div>
              <span className="font-medium text-gray-900 dark:text-white text-sm block">NCA Video API</span>
              <span className="text-[10px] text-gray-500 dark:text-gray-400">{settings.ncaApiUrl ? 'Connected' : 'Not configured'}</span>
            </div>
          </div>
          <ChevronRight size={16} className="text-gray-300" />
        </div>

        {/* 4. Backend URL */}
        <div
          onClick={() => setView('backend_config')}
          className="flex items-center justify-between p-3 border-b border-gray-50 dark:border-[#3b4354] hover:bg-gray-50 dark:hover:bg-gray-800 cursor-pointer active:bg-gray-100 dark:active:bg-gray-700 transition-colors"
        >
          <div className="flex items-center gap-3">
            <div className="text-green-600 dark:text-green-400">
              <Database size={20} />
            </div>
            <div>
              <span className="font-medium text-gray-900 dark:text-white text-sm block">Backend URL</span>
              <span className="text-[10px] text-gray-500 dark:text-gray-400">{settings.backendUrl || 'http://localhost:8000'}</span>
            </div>
          </div>
          <ChevronRight size={16} className="text-gray-300" />
        </div>

        {/* 2. Social Media Accounts (Renamed) */}
        <div
          onClick={() => setView('social_config')}
          className="flex items-center justify-between p-3 border-b border-gray-50 dark:border-[#3b4354] hover:bg-gray-50 dark:hover:bg-gray-800 cursor-pointer active:bg-gray-100 dark:active:bg-gray-700 transition-colors"
        >
          <div className="flex items-center gap-4">
            <div className="text-blue-600">
              <Globe size={24} />
            </div>
            <div>
              <span className="font-medium text-gray-900 dark:text-white text-base block">Social Media Accounts</span>
              <span className="text-xs text-gray-500 dark:text-gray-400">Manage connected platforms</span>
            </div>
          </div>
          <ChevronRight size={20} className="text-gray-300" />
        </div>

        {/* 3. Time Zone Configuration (New) */}
        <div
          onClick={() => setView('time_config')}
          className="flex items-center justify-between p-4 border-b border-gray-50 dark:border-[#3b4354] hover:bg-gray-50 dark:hover:bg-gray-800 cursor-pointer active:bg-gray-100 dark:active:bg-gray-700 transition-colors"
        >
          <div className="flex items-center gap-4">
            <div className="text-blue-600">
              <Clock size={24} />
            </div>
            <div>
              <span className="font-medium text-gray-900 dark:text-white text-base block">Time Zone Settings</span>
              <span className="text-xs text-gray-500 dark:text-gray-400">Configure app base time</span>
            </div>
          </div>
          <ChevronRight size={20} className="text-gray-300" />
        </div>

        {/* 5. System Logs (Console) */}
        <div
          onClick={() => setView('logs_view')}
          className="flex items-center justify-between p-4 border-b border-gray-50 dark:border-[#3b4354] hover:bg-gray-50 dark:hover:bg-gray-800 cursor-pointer active:bg-gray-100 dark:active:bg-gray-700 transition-colors"
        >
          <div className="flex items-center gap-4">
            <div className="text-gray-600 dark:text-gray-400">
              <Monitor size={24} />
            </div>
            <div>
              <span className="font-medium text-gray-900 dark:text-white text-base block">System Logs & Console</span>
              <span className="text-xs text-gray-500 dark:text-gray-400">Debug errors & activity</span>
            </div>
          </div>
          <ChevronRight size={20} className="text-gray-300" />
        </div>

        {/* 6. Notifications */}
        <div className="flex items-center justify-between p-4 border-b border-gray-50 dark:border-[#3b4354]">
          <div className="flex items-center gap-4">
            <div className="text-yellow-600 dark:text-yellow-400">
              <span className="material-symbols-outlined text-2xl">notifications</span>
            </div>
            <div>
              <span className="font-medium text-gray-900 dark:text-white text-base block">Notifications</span>
              <span className="text-xs text-gray-500 dark:text-gray-400">Alert on auto-post success/fail</span>
            </div>
          </div>

          <button
            onClick={async () => {
              const isEnabled = settings.enableNotifications;
              if (!isEnabled) {
                // Request Permission when enabling
                const granted = await notificationService.requestPermissions();
                if (granted) {
                  updateSetting('enableNotifications', true);
                  notificationService.sendNotification('Notifications Enabled', 'You will now receive alerts for automation tasks.');
                } else {
                  alert('Permission Denied. Please enable notifications in Android Settings.');
                }
              } else {
                updateSetting('enableNotifications', false);
              }
            }}
            className={`w-12 h-6 rounded-full p-1 transition-colors duration-200 ease-in-out ${settings.enableNotifications ? 'bg-blue-600' : 'bg-gray-300'}`}
          >
            <div className={`bg-white w-4 h-4 rounded-full shadow-sm transform transition-transform duration-200 ${settings.enableNotifications ? 'translate-x-6' : ''}`} />
          </button>
        </div>

        {/* 6. Theme Toggle */}
        <div className="flex items-center justify-between p-4 border-b border-gray-50 dark:border-[#3b4354]">
          <div className="flex items-center gap-4">
            <div className="text-blue-600 dark:text-blue-400">
              <Moon size={24} />
            </div>
            <span className="font-medium text-gray-900 dark:text-white text-base">Dark Mode</span>
          </div>

          <button
            onClick={toggleTheme}
            className={`w-12 h-6 rounded-full p-1 transition-colors duration-200 ease-in-out ${settings.theme === 'dark' ? 'bg-blue-600' : 'bg-gray-300'}`}
          >
            <div className={`bg-white w-4 h-4 rounded-full shadow-sm transform transition-transform duration-200 ${settings.theme === 'dark' ? 'translate-x-6' : ''}`} />
          </button>
        </div>

        {/* 5. Backup & Restore */}
        <div className="p-4">
          <div className="flex items-center gap-4 mb-3">
            <div className="text-blue-600 dark:text-blue-400">
              <Database size={24} />
            </div>
            <span className="font-medium text-gray-900 dark:text-white text-base">Backup & Restore</span>
          </div>

          <div className="flex gap-3 pl-10">
            <button
              onClick={handleImportClick}
              className="text-sm font-medium text-blue-600 hover:text-blue-800 transition-colors py-2 px-1"
            >
              Import Data
            </button>
            <span className="text-gray-300 py-2">|</span>
            <button
              onClick={handleExport}
              className="text-sm font-medium text-blue-600 hover:text-blue-800 transition-colors py-2 px-1"
            >
              Export Data
            </button>
            <input
              type="file"
              ref={fileInputRef}
              style={{ opacity: 0, position: 'absolute', width: 0, height: 0, zIndex: -1, display: 'block' }}
              accept="*/*"
              onChange={handleImportFile}
            />
          </div>
        </div>

      </div>
    </div>
  );
};

export default SettingsScreen;
