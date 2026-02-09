import React, { useState, useEffect } from 'react';
import Navigation from './components/Navigation';
import PermissionGuard from './components/PermissionGuard';
import { logger } from './services/logger';

// Initialize Logging Globally
logger.init();
import WelcomeScreen from './screens/WelcomeScreen';
import RSSFeedScreen from './screens/RSSFeedScreen';
import AnalyticsScreen from './screens/AnalyticsScreen';
import VideoCreatorScreen from './screens/VideoCreatorScreen';
import GeneratorScreen from './screens/GeneratorScreen';
import HistoryScreen from './screens/HistoryScreen';
import SettingsScreen from './screens/SettingsScreen';
import MyAssistantsScreen from './screens/MyAssistantsScreen';
import FlowBuilderScreen from './screens/FlowBuilderScreen';
import HomeScreen from './screens/HomeScreen';
import FlowExecutionLogScreen from './screens/FlowExecutionLogScreen';
import ManualPostScreen from './screens/ManualPostScreen';
import FileManagerScreen from './screens/FileManagerScreen';
import BackendConnectModal from './components/BackendConnectModal'; // New Modal
import { storageService } from './services/storageService';
import { ncakitService } from './services/ncakitService';
import { FlowConfig, FlowType, VideoModuleType } from './types';

import { App as CapacitorApp } from '@capacitor/app';

const App: React.FC = () => {
    const [hasSeenWelcome, setHasSeenWelcome] = useState(() => {
        return localStorage.getItem('hasSeenWelcome') === 'true';
    });
    const [activeTab, setActiveTab] = useState('home'); // Default to Home in V3
    const [showConnectModal, setShowConnectModal] = useState(false);
    const [isBackendChecking, setIsBackendChecking] = useState(true);

    // Shared state for generating from RSS
    const [generatorInitialText, setGeneratorInitialText] = useState('');
    const [generatorSourceUrl, setGeneratorSourceUrl] = useState('');

    // Automation Flow State
    const [isBuilderOpen, setIsBuilderOpen] = useState(false);
    const [editingAssistantId, setEditingAssistantId] = useState<string | null>(null);
    const [builderInitialType, setBuilderInitialType] = useState<FlowType | null>(null);
    const [builderInitialModule, setBuilderInitialModule] = useState<VideoModuleType | null>(null);

    // Refs for Back Button Handler (to access latest state in closure)
    const activeTabRef = React.useRef(activeTab);
    const isBuilderOpenRef = React.useRef(isBuilderOpen);

    useEffect(() => {
        activeTabRef.current = activeTab;
    }, [activeTab]);

    useEffect(() => {
        isBuilderOpenRef.current = isBuilderOpen;
    }, [isBuilderOpen]);

    // Backend & Video Engine Health Check on Startup
    useEffect(() => {
        const checkBackend = async () => {
            setIsBackendChecking(true);
            const settings = storageService.getSettings();

            // 1. Primary Backend Check (Essential for system operation)
            const backendUrl = settings.backendUrl || storageService._getApiUrl();
            console.log('[App] Verifying System Backend health:', backendUrl);
            const isBackendHealthy = await ncakitService.verifyHealthWithUrl(backendUrl);

            if (!isBackendHealthy) {
                console.warn('[App] System Backend unreachable. Showing connect modal.');
                setShowConnectModal(true);
            } else {
                console.log('[App] System Backend is ONLINE.');

                // 2. Secondary Video Engine Check (Optional for startup, but helpful for logs)
                if (settings.ncaApiUrl) {
                    const ncaUrl = storageService._sanitizeUrl(settings.ncaApiUrl);
                    console.log('[App] Verifying Video Engine health:', ncaUrl);
                    const isNcaHealthy = await ncakitService.verifyHealthWithUrl(ncaUrl);
                    if (!isNcaHealthy) {
                        console.warn('[App] Video Engine (NCAKit) is unreachable. Video generation may fail.');
                    } else {
                        console.log('[App] Video Engine is ONLINE.');
                    }
                }
            }
            setIsBackendChecking(false);
        };

        checkBackend();
    }, []);

    // Mobile Back Button & Deep Link Handler
    useEffect(() => {
        const setupNativeListeners = async () => {
            const { Capacitor } = await import('@capacitor/core');

            // Web: Skip native listeners
            if (Capacitor.getPlatform() === 'web') {
                storageService.initialize();
                return;
            }

            // Initialize Storage (Hydrate from Native Preferences)
            storageService.initialize();

            // Listen for Deep Links (OAuth Callbacks)
            CapacitorApp.addListener('appUrlOpen', (data) => {
                logger.log('info', 'Deep Link Opened:', data.url);
                if (data.url.includes('nexusasm://oauth/callback')) {
                    import('./services/youtubeService').then(({ youtubeService }) => {
                        youtubeService.handleDeepLink(data.url);
                    });
                }
            });

            CapacitorApp.addListener('backButton', ({ canGoBack }) => {
                if (isBuilderOpenRef.current) {
                    // If Builder is open, close it (Native Back behavior)
                    setIsBuilderOpen(false);
                    setEditingAssistantId(null);
                    setBuilderInitialType(null);
                    setBuilderInitialModule(null);
                } else if (activeTabRef.current !== 'home') {
                    // If not on Home tab, go to Home
                    setActiveTab('home');
                } else {
                    // If on Home and no modal open, exit app
                    if (!canGoBack) {
                        CapacitorApp.exitApp();
                    } else {
                        window.history.back();
                    }
                }
            });
        };

        setupNativeListeners();
    }, []);

    // --- Browser OAuth Callback Handler (for Port 3001/3000 support) ---
    useEffect(() => {
        const path = window.location.pathname;
        if (path === '/oauth-callback' || path.includes('oauth-callback')) {
            const params = new URLSearchParams(window.location.search);
            const code = params.get('code');
            const state = params.get('state');
            const error = params.get('error');

            if (window.opener) {
                // If it's a popup, talk back to the parent
                if (error) {
                    window.opener.postMessage({ type: 'youtube_oauth_error', error }, window.location.origin);
                } else if (code) {
                    window.opener.postMessage({ type: 'youtube_oauth_callback', code, state }, window.location.origin);
                }

                // Show a simple message and close
                document.body.innerHTML = `
                    <div style="display:flex; flex-direction:column; align-items:center; justify-content:center; height:100vh; font-family:sans-serif; background:#f0f2f5;">
                        <h2 style="color:#1a73e8;">Authentication Successful</h2>
                        <p>Closing this window...</p>
                    </div>
                `;
                setTimeout(() => window.close(), 1500);
            }
        }
    }, []);

    const handleStart = () => {
        localStorage.setItem('hasSeenWelcome', 'true');
        setHasSeenWelcome(true);
        setActiveTab('settings');
    };

    const handleRSSSelect = (text: string, url: string) => {
        setGeneratorInitialText(text);
        setGeneratorSourceUrl(url);
        setActiveTab('generator');
    };

    const handleGeneratorSuccess = () => {
        setActiveTab('home');
        setGeneratorInitialText('');
        setGeneratorSourceUrl('');
    };

    // --- Automation Flow Handlers ---

    const openAssistantBuilder = (type?: FlowType, module?: VideoModuleType) => {
        setEditingAssistantId(null);
        setBuilderInitialType(type || null);
        setBuilderInitialModule(module || null);
        setIsBuilderOpen(true);
    };

    const editAssistant = (id: string) => {
        setEditingAssistantId(id);
        setBuilderInitialType(null); // Reset type for edit mode (inferred from existing)
        setBuilderInitialModule(null);
        setIsBuilderOpen(true);
    };

    const closeBuilder = () => {
        setIsBuilderOpen(false);
        setEditingAssistantId(null);
        setBuilderInitialType(null);
        setBuilderInitialModule(null);
    };

    const handleSaveAssistantFlow = (config: FlowConfig) => {
        console.log("Saved Assistant Flow:", config);
        // Here we would actually save to storageService
        closeBuilder();
    };

    return (
        <PermissionGuard>
            {/* Blocking Backend Connection Modal */}
            <BackendConnectModal
                isOpen={showConnectModal}
                onConnected={() => setShowConnectModal(false)}
            />

            {!hasSeenWelcome ? (
                <WelcomeScreen onStart={handleStart} />
            ) : (
                <div className={`h-full flex flex-col bg-gray-50 dark:bg-[#101622] dark:text-white ${showConnectModal ? 'blur-sm' : ''}`}>
                    {/* Main Content Area - Scrollable */}
                    <main className="flex-1 overflow-y-auto">
                        {activeTab === 'home' && <HomeScreen onNavigate={setActiveTab} />}

                        {activeTab === 'execution_logs' && <FlowExecutionLogScreen onBack={() => setActiveTab('home')} />}

                        {activeTab === 'rss' && <RSSFeedScreen onSelectForGeneration={handleRSSSelect} />}

                        {activeTab === 'analytics' && <AnalyticsScreen />}

                        {activeTab === 'generator' && (
                            <GeneratorScreen
                                initialText={generatorInitialText}
                                sourceUrl={generatorSourceUrl}
                                onSuccess={handleGeneratorSuccess}
                            />
                        )}

                        {activeTab === 'automation' && (
                            isBuilderOpen ? (
                                <FlowBuilderScreen
                                    initialId={editingAssistantId}
                                    initialFlowType={builderInitialType}
                                    initialVideoModule={builderInitialModule}
                                    onBack={closeBuilder}
                                    onSave={handleSaveAssistantFlow}
                                />
                            ) : (
                                <MyAssistantsScreen
                                    onCreate={openAssistantBuilder}
                                    onEdit={editAssistant}
                                />
                            )
                        )}

                        {activeTab === 'settings' && <SettingsScreen setActiveTab={setActiveTab} />}

                        {activeTab === 'files' && <FileManagerScreen setActiveTab={setActiveTab} />}
                    </main>

                    {/* Navigation Bar - Fixed Bottom (Hide when Builder is open for immersive feel) */}
                    {!isBuilderOpen && activeTab !== 'execution_logs' && (
                        <Navigation activeTab={activeTab} setActiveTab={setActiveTab} />
                    )}
                </div>
            )}
        </PermissionGuard>
    );
};

export default App;
