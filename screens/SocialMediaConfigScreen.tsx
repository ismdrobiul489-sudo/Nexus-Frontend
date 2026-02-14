
import React, { useState, useEffect } from 'react';
import {
    ArrowLeft,
    Facebook,
    Twitter,
    Instagram,
    Youtube,
    Linkedin,
    Plus,
    Trash2,
    Eye,
    EyeOff,
    Wifi,
    Check,
    AlertCircle,
    Copy,
    Loader2,
    Save,
    Globe
} from 'lucide-react';
import { storageService } from '../services/storageService';
import { socialMediaService } from '../services/socialMediaService';
import { youtubeService } from '../services/youtubeService';
import { SocialMediaAccount, AppSettings, SocialPlatform } from '../types';
import { dailymotionService } from '../services/dailymotionService';
import { syncService } from '../services/syncService';
import { notificationService } from '../services/notificationService';

interface SocialMediaConfigScreenProps {
    onBack: () => void;
}

type ValidationStatus = 'IDLE' | 'LOADING' | 'VERIFIED' | 'FAILED';

const SocialMediaConfigScreen: React.FC<SocialMediaConfigScreenProps> = ({ onBack }) => {
    const [settings, setSettings] = useState<AppSettings>(storageService.getSettings());
    const [accounts, setAccounts] = useState<SocialMediaAccount[]>([]);

    // Modal State
    const [isAddModalVisible, setIsAddModalVisible] = useState(false);
    const [modalStep, setModalStep] = useState<'PLATFORM' | 'DETAILS'>('PLATFORM');
    const [isSecureTextEntry, setIsSecureTextEntry] = useState(true);

    // Form State
    const [selectedPlatform, setSelectedPlatform] = useState<SocialPlatform>(SocialPlatform.FACEBOOK);
    const [accountName, setAccountName] = useState('');
    const [handle, setHandle] = useState('');
    const [accessToken, setAccessToken] = useState('');
    const [pageId, setPageId] = useState('');

    // YouTube Specific State
    const [clientId, setClientId] = useState('');
    const [clientSecret, setClientSecret] = useState('');
    const [redirectUri, setRedirectUri] = useState('http://localhost:8000/oauth-callback');
    // Refresh Token is now managed by Backend, so we hide it from state/UI or keep it read-only if verification returns it.
    // We'll fetch status from backend to know if we are 'Connected'
    const [backendStatus, setBackendStatus] = useState<{ configured: boolean, connected: boolean, tokens?: any } | null>(null);

    // X (Twitter) Specific State - OAuth 1.0a
    const [xApiKey, setXApiKey] = useState('');
    const [xApiSecret, setXApiSecret] = useState('');

    const [xAccessToken, setXAccessToken] = useState('');
    const [xAccessTokenSecret, setXAccessTokenSecret] = useState('');

    // Dailymotion Specific State
    const [dmUsername, setDmUsername] = useState('');
    const [dmPassword, setDmPassword] = useState('');

    // Validation State
    const [validationStatus, setValidationStatus] = useState<ValidationStatus>('IDLE');
    const [fetchedProfile, setFetchedProfile] = useState<{ accountName: string, profilePictureUrl: string } | null>(null);

    // Auto-generate Redirect URI for YouTube
    useEffect(() => {
        if (selectedPlatform === SocialPlatform.YOUTUBE) {
            // Prioritize settings.backendUrl (Saved Server Link) over fallback detection
            const apiUrl = (settings.backendUrl && settings.backendUrl.trim())
                ? storageService._sanitizeUrl(settings.backendUrl)
                : storageService._getApiUrl();

            const autoRedirectUri = `${apiUrl}/oauth-callback`;
            setRedirectUri(autoRedirectUri);
            console.log('[SocialConfig] Auto-generated YouTube Redirect URI using Server Link:', autoRedirectUri);
        }
    }, [selectedPlatform, isAddModalVisible, settings.backendUrl]);

    // Listen for Storage Updates (Background Sync/Settings Changes)
    useEffect(() => {
        const handleStorageUpdate = () => {
            console.log('[SocialConfig] Storage update detected, refreshing state...');
            const updatedSettings = storageService.getSettings();
            setSettings(updatedSettings);
            setAccounts(updatedSettings.socialMediaAccounts || []);
        };

        window.addEventListener('fba_storage_update', handleStorageUpdate);
        return () => window.removeEventListener('fba_storage_update', handleStorageUpdate);
    }, []);

    useEffect(() => {
        setAccounts(settings.socialMediaAccounts || []);
    }, [settings]);

    // Reset form when modal opens
    useEffect(() => {
        if (!isAddModalVisible) {
            setModalStep('PLATFORM');
            setAccountName('');
            setHandle('');
            setAccessToken('');
            setPageId('');
            setFetchedProfile(null);
            setSelectedPlatform(SocialPlatform.FACEBOOK);
            // Reset YouTube
            setClientId('');
            setClientSecret('');
            setRedirectUri('');
            // Reset YouTube Status
            setBackendStatus(null);
            // Reset X
            setXApiKey('');
            setXApiSecret('');
            setXAccessToken('');

            setXAccessTokenSecret('');
            // Reset DM
            setDmUsername('');
            setDmPassword('');
        }
    }, [isAddModalVisible]);

    // Auto-verify when inputs change
    useEffect(() => {
        // Skip for YouTube as it handles verification differently (via OAuth flow)
        if (selectedPlatform === SocialPlatform.YOUTUBE) return;

        const identifier = selectedPlatform === SocialPlatform.FACEBOOK ? pageId : handle;

        if (accessToken && identifier && identifier.length > 2 && accessToken.length > 10) {
            const timer = setTimeout(() => {
                handleVerification();
            }, 1000); // 1s debounce
            return () => clearTimeout(timer);
        } else {
            setValidationStatus('IDLE');
        }
    }, [accessToken, pageId, handle, selectedPlatform]);

    const updateSettings = (updatedAccounts: SocialMediaAccount[]) => {
        const newSettings = { ...settings, socialMediaAccounts: updatedAccounts };

        // Legacy Sync for Facebook (Keep backward compatibility)
        const fbAccounts = updatedAccounts.filter(c => c.platform === SocialPlatform.FACEBOOK);
        if (fbAccounts.length === 1 || (fbAccounts.length > 0 && !newSettings.fbPageId)) {
            newSettings.fbPageId = fbAccounts[0].pageId || '';
            newSettings.fbAccessToken = fbAccounts[0].accessToken || '';
        }
        if (fbAccounts.length === 0) {
            newSettings.fbPageId = '';
            newSettings.fbAccessToken = '';
        }

        setSettings(newSettings);
        setAccounts(updatedAccounts);
        storageService.saveSettings(newSettings);

        // Trigger Background Sync to Backend
        syncService.syncAll().catch(err => console.error("Auto-sync failed:", err));
    };

    const handleAddAccount = () => {
        setIsAddModalVisible(true);
    };

    const handleDeleteAccount = (id: string) => {
        if (confirm('Are you sure you want to remove this account?')) {
            const updated = accounts.filter(c => c.id !== id);
            updateSettings(updated);
        }
    };



    const handlePasteToken = async () => {
        try {
            const text = await navigator.clipboard.readText();
            setAccessToken(text);
            setValidationStatus('IDLE');
        } catch (err) {
            console.error('Failed to read clipboard', err);
            // Fallback for permission errors
            const manualPaste = prompt("Clipboard access denied. Please paste your token here:");
            if (manualPaste) {
                setAccessToken(manualPaste);
                setValidationStatus('IDLE');
            }
        }
    };

    // Backend polling removed - now using browser-based OAuth

    const handleConnectBackend = async () => {
        // Backend-first OAuth - No frontend token exchange!
        setValidationStatus('LOADING');
        setErrorMessage('');

        try {
            const cId = clientId.trim();
            const cSec = clientSecret.trim();

            if (!cId || !cSec) {
                throw new Error('Client ID and Client Secret are required.');
            }

            // Start OAuth popup flow - Backend handles everything
            const result = await youtubeService.startOAuthFlow(cId, cSec);

            if (result.refreshToken) {
                // Channel info comes directly from backend response
                let profile = result.channel;

                // If channel info is empty or default, fetch from API using refresh token
                if (!profile.name || profile.name === 'Unknown' || !profile.id) {
                    console.log('[YouTube] Channel info missing from OAuth, fetching from API...');
                    try {
                        const backendUrl = import.meta.env.VITE_BACKEND_URL || 'http://localhost:8000';
                        const settings = storageService.getSettings();
                        const response = await fetch(`${backendUrl}/api/youtube/profile`, {
                            method: 'POST',
                            headers: {
                                'Content-Type': 'application/json',
                                'X-App-Secret': settings.appSecretKey || 'SECURE_AUTOMATION_APP_KEY_2025'
                            },
                            body: JSON.stringify({
                                client_id: cId,
                                client_secret: cSec,
                                refresh_token: result.refreshToken
                            })
                        });
                        if (response.ok) {
                            const data = await response.json();
                            if (data.success && data.channel) {
                                profile = data.channel;
                                console.log('[YouTube] Fetched channel from API:', profile.name);
                            }
                        }
                    } catch (profileErr) {
                        console.error('[YouTube] Failed to fetch channel profile from API:', profileErr);
                    }
                }

                setFetchedProfile({
                    accountName: profile.name || 'YouTube Channel',
                    profilePictureUrl: profile.thumbnail || ''
                });
                setPageId(profile.id || '');
                if (!accountName) setAccountName(profile.name || 'YouTube Channel');

                // --- AUTOMATED SAVE FOR YOUTUBE ---
                const newAccount: SocialMediaAccount = {
                    id: Date.now().toString(),
                    platform: SocialPlatform.YOUTUBE,
                    accountName: profile.name || 'YouTube Channel',
                    handle: profile.id || '',
                    pageId: profile.id || '',
                    profilePictureUrl: profile.thumbnail || '',
                    clientId: cId,
                    clientSecret: cSec,
                    refreshToken: result.refreshToken,
                    accessToken: result.accessToken,
                    tokenExpiryDate: result.expiryDate
                };
                // Update accounts list using functional state update to avoid race conditions
                setAccounts(prev => {
                    const updated = [...prev, newAccount];
                    storageService.saveSettings({ ...settings, socialMediaAccounts: updated });
                    syncService.syncAll().catch(err => console.error("Sync failed:", err));
                    return updated;
                });

                // Store in backendStatus to satisfy handleVerification
                setBackendStatus({
                    configured: true,
                    connected: true,
                    tokens: {
                        access_token: result.accessToken,
                        refresh_token: result.refreshToken
                    }
                });

                setValidationStatus('VERIFIED');
                alert(`SUCCESS: YouTube channel "${profile.name || 'YouTube Channel'}" connected and saved!`);
                setIsAddModalVisible(false);
            } else {
                throw new Error('No refresh token received. Please try again.');
            }
        } catch (e: any) {
            console.error("Browser OAuth failed:", e);
            setErrorMessage(e.message || "OAuth failed. Please try again.");
            setValidationStatus('FAILED');
        }
    };



    const [errorMessage, setErrorMessage] = useState<string>('');

    const handleVerification = async () => {
        setValidationStatus('LOADING');
        setFetchedProfile(null);
        setErrorMessage('');
        try {
            const identifier = selectedPlatform === SocialPlatform.FACEBOOK ? pageId : handle;
            let isValid = false;

            if (selectedPlatform === SocialPlatform.YOUTUBE) {
                // Trim inputs to avoid copy-paste whitespace issues
                const cId = clientId.trim();
                const cSec = clientSecret.trim();
                setClientId(cId); setClientSecret(cSec);

                // For YouTube, "verification" is checked via Backend Status in useEffect.
                // But if user clicks Verify manually, we can re-check status or simple pass if backendStatus is connected.
                if (backendStatus?.connected) {
                    isValid = true;
                } else {
                    // Trigger backend connect flow if not connected? 
                    // Actually logic is handled by 'Connect' button. 
                    // If we are here, it means something is wrong or this button shouldn't be clicked for YT if not connected.
                    isValid = false;
                }
            } else if (selectedPlatform === SocialPlatform.DAILYMOTION) {
                // Dailymotion Password Grant Verification
                const auth = await dailymotionService.authenticate(clientId.trim(), clientSecret.trim(), dmUsername.trim(), dmPassword.trim());
                setAccessToken(auth.access_token); // Store token temporarily for fetching profile/saving? Actually we save credentials, but token is proof of concept.

                const profile = await dailymotionService.getProfile(auth.access_token);
                setFetchedProfile({
                    accountName: profile.name,
                    profilePictureUrl: profile.avatar || ''
                });

                if (!accountName) setAccountName(profile.name);
                setPageId(profile.id); // Store DM User ID in pageId field for reference
                isValid = true;

            } else {
                isValid = await socialMediaService.validateConnection(selectedPlatform, accessToken, identifier);
            }

            if (isValid) {
                let profile = null;
                if (selectedPlatform !== SocialPlatform.YOUTUBE && selectedPlatform !== SocialPlatform.DAILYMOTION) {
                    profile = await socialMediaService.fetchAccountProfile(selectedPlatform, accessToken, identifier);
                } else if (selectedPlatform === SocialPlatform.DAILYMOTION) {
                    // Profile already fetched during verification
                    profile = fetchedProfile;
                } else {
                    // Fetch real YouTube Profile
                    // Fetch real YouTube Profile
                    try {
                        const ytProfile = await youtubeService.getChannelProfile({ clientId: clientId.trim(), clientSecret: clientSecret.trim(), refreshToken: backendStatus?.tokens?.refresh_token });
                        profile = {
                            accountName: ytProfile.name,
                            profilePictureUrl: ytProfile.thumbnail,
                            id: ytProfile.id
                        };
                        setPageId(ytProfile.id);
                        if (!accountName) setAccountName(ytProfile.name);
                    } catch (e) {
                        console.error("Failed to fetch YT Profile", e);
                        profile = { accountName: 'YouTube Channel', profilePictureUrl: '' };
                    }
                }

                setFetchedProfile(profile);
                if (profile && !accountName) {
                    setAccountName(profile.accountName);
                }
                setValidationStatus('VERIFIED');
            } else {
                setValidationStatus('FAILED');
                setErrorMessage('Verification failed. Invalid response.');
            }
        } catch (error: any) {
            setValidationStatus('FAILED');
            setErrorMessage(error.message || 'Verification Failed. Check credentials.');
        }
    };

    const handleSave = () => {
        if (validationStatus !== 'VERIFIED') return;
        if (!accountName) {
            alert("Please enter an Account Name.");
            return;
        }

        const newAccount: SocialMediaAccount = {
            id: Date.now().toString(),
            platform: selectedPlatform,
            accountName,
            handle: selectedPlatform === SocialPlatform.FACEBOOK ? pageId : handle,

            pageId: selectedPlatform === SocialPlatform.FACEBOOK ? pageId : (selectedPlatform === SocialPlatform.YOUTUBE ? pageId : handle), // pageId holds Channel ID for YouTube now
            profilePictureUrl: fetchedProfile?.profilePictureUrl,
            clientId: selectedPlatform === SocialPlatform.YOUTUBE ? clientId : undefined,
            clientSecret: selectedPlatform === SocialPlatform.YOUTUBE ? clientSecret : undefined,
            refreshToken: selectedPlatform === SocialPlatform.YOUTUBE ? backendStatus?.tokens?.refresh_token : undefined,
            // X (Twitter) OAuth 1.0a credentials
            xApiKey: selectedPlatform === SocialPlatform.X ? xApiKey : undefined,
            xApiSecret: selectedPlatform === SocialPlatform.X ? xApiSecret : undefined,
            xAccessToken: selectedPlatform === SocialPlatform.X ? xAccessToken : undefined,
            xAccessTokenSecret: selectedPlatform === SocialPlatform.X ? xAccessTokenSecret : undefined,
            // Dailymotion
            dmUsername: selectedPlatform === SocialPlatform.DAILYMOTION ? dmUsername : undefined,
            dmPassword: selectedPlatform === SocialPlatform.DAILYMOTION ? dmPassword : undefined,
            accessToken: (selectedPlatform === SocialPlatform.X || selectedPlatform === SocialPlatform.DAILYMOTION) ? '' : accessToken, // Explicitly clear accessToken for X and DM (dm uses pass grant on fly)
        };

        // Check for existing account by Page ID (or Handle) to UPDATE instead of ADD
        const existingIndex = accounts.findIndex(a =>
            (a.platform === selectedPlatform) &&
            (a.pageId === newAccount.pageId || a.handle === newAccount.handle)
        );

        let updatedAccounts;
        if (existingIndex >= 0) {
            // Update existing
            updatedAccounts = [...accounts];
            updatedAccounts[existingIndex] = { ...newAccount, id: accounts[existingIndex].id }; // Keep old ID if preferred, or replace? Let's keep old ID to preserve history references if any
        } else {
            // Add new
            updatedAccounts = [...accounts, newAccount];
        }

        updateSettings(updatedAccounts);
        setIsAddModalVisible(false);
    };

    const getPlatformIcon = (platform: SocialPlatform, size: number = 24) => {
        switch (platform) {
            case SocialPlatform.FACEBOOK: return <Facebook size={size} className="text-blue-600" />;
            case SocialPlatform.X: return <Twitter size={size} className="text-sky-500" />;
            case SocialPlatform.INSTAGRAM: return <Instagram size={size} className="text-pink-600" />;
            case SocialPlatform.YOUTUBE: return <Youtube size={size} className="text-red-600" />;
            case SocialPlatform.DAILYMOTION: return <div className="text-black dark:text-white font-bold" style={{ fontSize: size * 0.8 }}>dm</div>;
            default: return <Globe size={size} className="text-gray-500" />;
        }
    };

    // Helper: Visual feedback for inputs
    const getInputStatusClass = () => {
        switch (validationStatus) {
            case 'VERIFIED': return 'bg-green-50 border-green-500 text-green-900 focus:ring-green-500';
            case 'FAILED': return 'bg-red-50 border-red-500 text-red-900 focus:ring-red-500';
            case 'LOADING': return 'bg-gray-50 border-blue-300 focus:ring-blue-500';
            default: return 'bg-gray-50 border-transparent focus:ring-blue-500';
        }
    };

    const getStatusIcon = () => {
        switch (validationStatus) {
            case 'VERIFIED': return <Check size={18} className="text-green-600" />;
            case 'FAILED': return <AlertCircle size={18} className="text-red-500" />;
            case 'LOADING': return <Loader2 size={18} className="text-blue-500 animate-spin" />;
            default: return null;
        }
    };

    const isFormValid = selectedPlatform === SocialPlatform.FACEBOOK
        ? (pageId && accessToken)
        : (selectedPlatform === SocialPlatform.YOUTUBE
            ? (clientId && clientSecret)
            : (selectedPlatform === SocialPlatform.X
                ? (xApiKey && xApiSecret && xAccessToken && xAccessTokenSecret)
                : (selectedPlatform === SocialPlatform.DAILYMOTION
                    ? (clientId && clientSecret && dmUsername && dmPassword)
                    : (handle && accessToken))));

    return (
        <div className="flex flex-col h-full bg-gray-50 dark:bg-[#101622]">
            {/* Header */}
            <div className="bg-white dark:bg-[#1C1E21] px-4 py-4 flex items-center gap-3 sticky top-0 z-10 shadow-sm border-b border-gray-100 dark:border-[#3b4354]">
                <button onClick={onBack} className="p-2 -ml-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-full transition-colors">
                    <ArrowLeft size={24} className="text-gray-700 dark:text-gray-200" />
                </button>
                <h1 className="text-xl font-bold text-gray-900 dark:text-white">Social Media Accounts</h1>
            </div>

            {/* List Container */}
            <div className="flex-1 overflow-y-auto p-4 pb-24">
                {accounts.length === 0 ? (
                    <div className="flex flex-col items-center justify-center h-64 text-center opacity-60">
                        <div className="bg-gray-200 dark:bg-gray-700 p-4 rounded-full mb-4">
                            <Globe size={32} className="text-gray-500 dark:text-gray-400" />
                        </div>
                        <h3 className="text-lg font-medium text-gray-700 dark:text-gray-300">No Accounts Connected</h3>
                        <p className="text-sm text-gray-500 dark:text-gray-400 mt-1 max-w-[200px]">
                            Tap the button below to add your first social media account.
                        </p>
                    </div>
                ) : (
                    <div className="space-y-3">
                        {accounts.map((item) => (
                            <div
                                key={item.id}
                                className="bg-white dark:bg-[#1C1E21] p-4 rounded-xl shadow-sm border border-gray-100 dark:border-[#3b4354] flex items-center justify-between animate-fade-in hover:border-blue-200 dark:hover:border-blue-800 hover:shadow-md transition-all"
                            >
                                <div className="flex items-center gap-4 flex-1 min-w-0">
                                    {/* Profile Picture with Overlay */}
                                    <div className="relative w-12 h-12 shrink-0">
                                        <img
                                            src={item.profilePictureUrl || `https://ui-avatars.com/api/?name=${encodeURIComponent(item.accountName)}&background=random`}
                                            alt={item.accountName}
                                            className="w-12 h-12 rounded-full object-cover border border-gray-200 dark:border-gray-600 bg-gray-100"
                                            onError={(e) => {
                                                (e.target as HTMLImageElement).src = `https://ui-avatars.com/api/?name=${encodeURIComponent(item.accountName)}&background=random`;
                                            }}
                                        />
                                        <div className="absolute -bottom-1 -right-1 bg-white dark:bg-gray-800 rounded-full p-0.5 border border-gray-100 dark:border-gray-700 shadow-sm">
                                            {getPlatformIcon(item.platform, 14)}
                                        </div>
                                    </div>

                                    <div className="min-w-0">
                                        <h3 className="font-bold text-gray-900 dark:text-white truncate text-base">{item.accountName}</h3>
                                        <p className="text-xs text-gray-500 dark:text-gray-400 font-medium mt-1">
                                            {item.platform} {item.handle ? `• ${item.handle}` : ''}
                                        </p>
                                        {/* Token Expiry for YouTube - Separate line for clarity */}
                                        {item.platform === SocialPlatform.YOUTUBE && item.tokenExpiryDate && (() => {
                                            const now = Date.now();
                                            const remaining = item.tokenExpiryDate - now;
                                            const expiryDate = new Date(item.tokenExpiryDate);
                                            const formattedDate = expiryDate.toLocaleDateString('en-US', {
                                                month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit'
                                            });

                                            if (remaining <= 0) {
                                                return <p className="text-xs text-red-500 font-bold mt-1">⚠️ Token Expired - Please reconnect</p>;
                                            }

                                            const days = Math.floor(remaining / (1000 * 60 * 60 * 24));
                                            const hours = Math.floor((remaining % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
                                            const minutes = Math.floor((remaining % (1000 * 60 * 60)) / (1000 * 60));

                                            let timeText = '';
                                            let colorClass = 'text-green-500';

                                            if (days > 0) {
                                                timeText = `${days}d ${hours}h remaining`;
                                                colorClass = days < 3 ? 'text-orange-500' : 'text-green-500';
                                            } else if (hours > 0) {
                                                timeText = `${hours}h ${minutes}m remaining`;
                                                colorClass = hours < 6 ? 'text-orange-500' : 'text-yellow-500';
                                            } else {
                                                timeText = `${minutes}m remaining`;
                                                colorClass = 'text-red-500';
                                            }

                                            return (
                                                <p className={`text-xs ${colorClass} mt-1`}>
                                                    🕐 {timeText} (expires {formattedDate})
                                                </p>
                                            );
                                        })()}
                                    </div>
                                </div>
                                <button
                                    onClick={() => handleDeleteAccount(item.id)}
                                    className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors ml-2"
                                >
                                    <Trash2 size={20} />
                                </button>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {/* FAB */}
            <button
                onClick={handleAddAccount}
                className="fixed bottom-32 right-6 w-14 h-14 bg-blue-600 hover:bg-blue-700 text-white rounded-2xl shadow-lg shadow-blue-200 flex items-center justify-center transition-transform active:scale-95 z-[50]"
            >
                <Plus size={28} strokeWidth={2.5} />
            </button>

            {/* Add/Edit Modal */}
            {isAddModalVisible && (
                <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
                    <div className="bg-white dark:bg-[#1C1E21] w-full max-w-md rounded-2xl shadow-2xl flex flex-col max-h-[85vh] animate-slide-up">

                        <div className="px-6 py-5 border-b border-gray-100 dark:border-[#3b4354] flex justify-between items-center bg-white dark:bg-[#1C1E21] rounded-t-2xl">
                            <h2 className="text-xl font-bold text-gray-900 dark:text-white">
                                {modalStep === 'PLATFORM' ? 'Select Platform' : 'Account Details'}
                            </h2>
                            <button
                                onClick={() => setIsAddModalVisible(false)}
                                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 p-1"
                            >
                                <Plus size={24} className="rotate-45" />
                            </button>
                        </div>

                        <div className="p-6 overflow-y-auto flex-1 space-y-5">

                            {/* STEP A: PLATFORM SELECTION */}
                            {modalStep === 'PLATFORM' && (
                                <div className="grid grid-cols-2 gap-3">
                                    {Object.values(SocialPlatform).map((p) => (
                                        <button
                                            key={p}
                                            onClick={() => {
                                                setSelectedPlatform(p);
                                                setModalStep('DETAILS');
                                            }}
                                            className="flex flex-col items-center justify-center gap-3 p-4 rounded-xl border border-gray-200 dark:border-gray-700 hover:bg-blue-50 hover:border-blue-200 dark:hover:bg-gray-800 transition-all"
                                        >
                                            {getPlatformIcon(p, 32)}
                                            <span className="font-semibold text-gray-700 dark:text-gray-200 text-sm">{p}</span>
                                        </button>
                                    ))}
                                </div>
                            )}

                            {/* STEP B: DETAILS FORM */}
                            {modalStep === 'DETAILS' && (
                                <>
                                    {/* Platform Indicator */}
                                    <div className="flex items-center gap-2 mb-2">
                                        <button onClick={() => setModalStep('PLATFORM')} className="text-sm text-blue-600 hover:underline">Change</button>
                                        <span className="text-gray-400">|</span>
                                        <div className="flex items-center gap-2 text-gray-700 dark:text-gray-300 font-medium">
                                            {getPlatformIcon(selectedPlatform, 16)}
                                            {selectedPlatform}
                                        </div>
                                    </div>

                                    {/* Account Name */}
                                    <div className="space-y-2">
                                        <label className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider block">
                                            Account Name
                                        </label>
                                        <input
                                            type="text"
                                            value={accountName}
                                            onChange={(e) => setAccountName(e.target.value)}
                                            placeholder="e.g. My Business Page"
                                            className="w-full p-3.5 bg-gray-50 dark:bg-gray-800 border border-transparent dark:border-gray-700 rounded-xl text-gray-900 dark:text-white placeholder-gray-400 focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                                        />
                                    </div>

                                    {/* FACEBOOK SPECIFIC */}
                                    {selectedPlatform === SocialPlatform.FACEBOOK && (
                                        <div className="space-y-2">
                                            <div className="flex justify-between items-center">
                                                <label className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider block">
                                                    Page ID
                                                </label>
                                                {getStatusIcon()}
                                            </div>
                                            <input
                                                type="number"
                                                inputMode="numeric"
                                                value={pageId}
                                                onChange={(e) => {
                                                    setPageId(e.target.value);
                                                    setValidationStatus('IDLE');
                                                }}
                                                placeholder="e.g. 10456..."
                                                className={`w-full p-3.5 rounded-xl placeholder-gray-400 border font-mono outline-none transition-all focus:ring-2 dark:bg-gray-800 dark:text-white dark:border-gray-700 ${getInputStatusClass()}`}
                                            />
                                        </div>
                                    )}

                                    {/* X (TWITTER) SPECIFIC - OAuth 1.0a */}
                                    {selectedPlatform === SocialPlatform.X && (
                                        <div className="space-y-3 bg-sky-50 dark:bg-sky-900/10 p-4 rounded-xl border border-sky-100 dark:border-sky-900/30">
                                            <div className="p-2 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg">
                                                <p className="text-xs text-yellow-700 dark:text-yellow-300">
                                                    ⚠️ Free Tier: 500 posts/month, NO trends access
                                                </p>
                                            </div>

                                            <div className="space-y-1">
                                                <label className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase">Handle</label>
                                                <input
                                                    type="text"
                                                    value={handle}
                                                    onChange={(e) => setHandle(e.target.value)}
                                                    placeholder="@username"
                                                    className="w-full p-2 rounded-lg text-sm border focus:ring-2 focus:ring-sky-500 outline-none dark:bg-gray-800 dark:text-white dark:border-gray-700"
                                                />
                                            </div>
                                            <div className="space-y-1">
                                                <label className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase">API Key</label>
                                                <input
                                                    type="text"
                                                    value={xApiKey}
                                                    onChange={(e) => { setXApiKey(e.target.value); setValidationStatus('IDLE'); }}
                                                    placeholder="Your X API Key"
                                                    className="w-full p-2 rounded-lg text-sm border focus:ring-2 focus:ring-sky-500 outline-none dark:bg-gray-800 dark:text-white dark:border-gray-700 font-mono"
                                                />
                                            </div>
                                            <div className="space-y-1">
                                                <label className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase">API Secret</label>
                                                <input
                                                    type="password"
                                                    value={xApiSecret}
                                                    onChange={(e) => { setXApiSecret(e.target.value); setValidationStatus('IDLE'); }}
                                                    placeholder="Your X API Secret"
                                                    className="w-full p-2 rounded-lg text-sm border focus:ring-2 focus:ring-sky-500 outline-none dark:bg-gray-800 dark:text-white dark:border-gray-700 font-mono"
                                                />
                                            </div>
                                            <div className="space-y-1">
                                                <label className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase">Access Token</label>
                                                <input
                                                    type="text"
                                                    value={xAccessToken}
                                                    onChange={(e) => { setXAccessToken(e.target.value); setValidationStatus('IDLE'); }}
                                                    placeholder="Your Access Token"
                                                    className="w-full p-2 rounded-lg text-sm border focus:ring-2 focus:ring-sky-500 outline-none dark:bg-gray-800 dark:text-white dark:border-gray-700 font-mono"
                                                />
                                            </div>
                                            <div className="space-y-1">
                                                <label className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase">Access Token Secret</label>
                                                <input
                                                    type="password"
                                                    value={xAccessTokenSecret}
                                                    onChange={(e) => { setXAccessTokenSecret(e.target.value); setValidationStatus('IDLE'); }}
                                                    placeholder="Your Access Token Secret"
                                                    className="w-full p-2 rounded-lg text-sm border focus:ring-2 focus:ring-sky-500 outline-none dark:bg-gray-800 dark:text-white dark:border-gray-700 font-mono"
                                                />
                                            </div>
                                            <p className="text-[10px] text-gray-500 mt-2">
                                                Get your API keys from <a href="https://developer.x.com/portal" target="_blank" className="text-sky-600 underline">X Developer Portal</a>
                                            </p>
                                        </div>
                                    )}

                                    {/* OTHER PLATFORMS (Not Facebook, YouTube, X, or DM) */}
                                    {selectedPlatform !== SocialPlatform.FACEBOOK && selectedPlatform !== SocialPlatform.YOUTUBE && selectedPlatform !== SocialPlatform.X && selectedPlatform !== SocialPlatform.DAILYMOTION && (
                                        <div className="space-y-2">
                                            <label className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider block">
                                                Handle / Username
                                            </label>
                                            <input
                                                type="text"
                                                value={handle}
                                                onChange={(e) => {
                                                    setHandle(e.target.value);
                                                    setValidationStatus('IDLE');
                                                }}
                                                placeholder="@username"
                                                className="w-full p-3.5 bg-gray-50 dark:bg-gray-800 border border-transparent dark:border-gray-700 rounded-xl text-gray-900 dark:text-white placeholder-gray-400 focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                                            />
                                        </div>
                                    )}

                                    {/* ACCESS TOKEN (Standard) - Not for YouTube, X, or DM */}
                                    {selectedPlatform !== SocialPlatform.YOUTUBE && selectedPlatform !== SocialPlatform.X && selectedPlatform !== SocialPlatform.DAILYMOTION && (
                                        <div className="space-y-2">
                                            <div className="flex justify-between items-center">
                                                <label className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider block">
                                                    Access Token / API Key
                                                </label>
                                                <button
                                                    onClick={handlePasteToken}
                                                    className="text-xs text-blue-600 font-semibold flex items-center gap-1 hover:text-blue-800"
                                                >
                                                    <Copy size={12} /> Paste
                                                </button>
                                            </div>
                                            <div className="relative">
                                                <textarea
                                                    value={accessToken}
                                                    onChange={(e) => {
                                                        setAccessToken(e.target.value);
                                                        setValidationStatus('IDLE');
                                                    }}
                                                    placeholder="Enter your token here..."
                                                    rows={isSecureTextEntry ? 1 : 3}
                                                    className={`w-full p-3.5 pr-12 rounded-xl font-mono text-xs outline-none transition-all resize-none border focus:ring-2 dark:bg-gray-800 dark:text-white dark:border-gray-700 ${isSecureTextEntry ? 'truncate' : ''} ${getInputStatusClass()}`}
                                                    style={isSecureTextEntry ? { whiteSpace: 'nowrap', overflow: 'hidden' } : {}}
                                                />
                                                <button
                                                    onClick={() => setIsSecureTextEntry(!isSecureTextEntry)}
                                                    className="absolute right-3 top-3.5 text-gray-400 hover:text-gray-600"
                                                >
                                                    {isSecureTextEntry ? <EyeOff size={18} /> : <Eye size={18} />}
                                                </button>
                                            </div>
                                        </div>
                                    )}

                                    {/* YOUTUBE SPECIFIC INPUTS */}
                                    {selectedPlatform === SocialPlatform.YOUTUBE && (
                                        <div className="space-y-3 bg-red-50 dark:bg-red-900/10 p-4 rounded-xl border border-red-100 dark:border-red-900/30">

                                            {/* 1. Redirect URL */}
                                            <div className="space-y-1">
                                                <label className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase">Redirect URL</label>
                                                <div className="flex gap-2">
                                                    <input
                                                        type="text"
                                                        readOnly
                                                        value={redirectUri}
                                                        placeholder="http://localhost:8000/oauth-callback"
                                                        className="w-full p-2 rounded-lg text-sm border bg-gray-50 dark:bg-gray-800 dark:text-gray-400 cursor-not-allowed outline-none dark:border-gray-700"
                                                    />
                                                    <button
                                                        onClick={() => {
                                                            navigator.clipboard.writeText(redirectUri);
                                                            alert('Redirect URL copied to clipboard!');
                                                        }}
                                                        className="p-2 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg hover:bg-gray-50 active:scale-95 transition-all"
                                                        title="Copy Path"
                                                    >
                                                        <Copy size={16} className="text-gray-500" />
                                                    </button>
                                                </div>
                                                <p className="text-[10px] text-gray-400">Add this to your Google Cloud Console Credentials.</p>
                                            </div>

                                            {/* 2. Client ID */}
                                            <div className="space-y-1">
                                                <label className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase">Client ID</label>
                                                <input
                                                    type="text"
                                                    value={clientId}
                                                    onChange={(e) => { setClientId(e.target.value); setValidationStatus('IDLE'); }}
                                                    className="w-full p-2 rounded-lg text-sm border focus:ring-2 focus:ring-red-500 outline-none dark:bg-gray-800 dark:text-white dark:border-gray-700"
                                                />
                                            </div>

                                            {/* 3. Client Secret */}
                                            <div className="space-y-1">
                                                <label className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase">Client Secret</label>
                                                <input
                                                    type="text"
                                                    value={clientSecret}
                                                    onChange={(e) => { setClientSecret(e.target.value); setValidationStatus('IDLE'); }}
                                                    className="w-full p-2 rounded-lg text-sm border focus:ring-2 focus:ring-red-500 outline-none dark:bg-gray-800 dark:text-white dark:border-gray-700"
                                                />
                                            </div>

                                            {/* Status / Connect Action */}
                                            {backendStatus?.connected && (
                                                <div className="p-3 bg-green-100 dark:bg-green-900/30 rounded-lg flex items-center justify-between gap-2 text-green-700 dark:text-green-400 text-sm font-semibold">
                                                    <div className="flex items-center gap-2">
                                                        <Check size={16} /> Backend Connected
                                                    </div>
                                                    <span className="text-[10px] uppercase tracking-wider opacity-70">Saved</span>
                                                </div>
                                            )}

                                            <p className="text-[10px] text-gray-500 mt-2">
                                                Click <b>Connect with Google</b> below to authorize.
                                                <a href="https://console.cloud.google.com/apis/credentials" target="_blank" className="text-blue-600 underline ml-1">Get Keys</a>
                                            </p>
                                        </div>
                                    )}

                                    {selectedPlatform === SocialPlatform.DAILYMOTION && (
                                        <div className="space-y-3 bg-gray-100 dark:bg-gray-800 p-4 rounded-xl border border-gray-200 dark:border-gray-700">
                                            <div className="p-2 mb-2 bg-blue-50 dark:bg-blue-900/20 border border-blue-100 dark:border-blue-800 rounded text-xs text-blue-800 dark:text-blue-300">
                                                Use your Dailymotion credentials to authenticate.
                                            </div>
                                            <div className="space-y-1">
                                                <label className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase">API Key (Client ID)</label>
                                                <input type="text" value={clientId} onChange={(e) => { setClientId(e.target.value); setValidationStatus('IDLE'); }} className="w-full p-2 rounded-lg text-sm border dark:bg-gray-800 dark:text-white dark:border-gray-700" placeholder="Your API Key" />
                                            </div>
                                            <div className="space-y-1">
                                                <label className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase">API Secret (Client Secret)</label>
                                                <input type="password" value={clientSecret} onChange={(e) => { setClientSecret(e.target.value); setValidationStatus('IDLE'); }} className="w-full p-2 rounded-lg text-sm border dark:bg-gray-800 dark:text-white dark:border-gray-700" placeholder="Your API Secret" />
                                            </div>
                                            <div className="space-y-1">
                                                <label className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase">Username (Email)</label>
                                                <input type="text" value={dmUsername} onChange={(e) => { setDmUsername(e.target.value); setValidationStatus('IDLE'); }} className="w-full p-2 rounded-lg text-sm border dark:bg-gray-800 dark:text-white dark:border-gray-700" placeholder="email@example.com" />
                                            </div>
                                            <div className="space-y-1">
                                                <label className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase">Password</label>
                                                <input type="password" value={dmPassword} onChange={(e) => { setDmPassword(e.target.value); setValidationStatus('IDLE'); }} className="w-full p-2 rounded-lg text-sm border dark:bg-gray-800 dark:text-white dark:border-gray-700" placeholder="Password" />
                                            </div>
                                        </div>
                                    )}
                                </>
                            )}

                        </div>

                        {/* FOOTER ACTIONS (Only in DETAILS step) */}
                        {modalStep === 'DETAILS' && (
                            <div className="p-6 pt-2 border-t border-gray-50 dark:border-gray-700 bg-white dark:bg-[#1C1E21] flex flex-col gap-3">
                                {/* Verify Button Logic */}
                                {validationStatus !== 'VERIFIED' ? (
                                    <button
                                        onClick={selectedPlatform === SocialPlatform.YOUTUBE ? handleConnectBackend : handleVerification}
                                        disabled={!isFormValid || validationStatus === 'LOADING'}
                                        className={`w-full py-3 text-sm font-bold rounded-xl transition-all flex items-center justify-center gap-2 ${!isFormValid
                                            ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                                            : 'bg-blue-600 hover:bg-blue-700 text-white shadow-lg shadow-blue-200'
                                            }`}
                                    >
                                        {validationStatus === 'LOADING' ? <Loader2 size={18} className="animate-spin" /> : <Wifi size={18} />}
                                        {validationStatus === 'LOADING'
                                            ? (selectedPlatform === SocialPlatform.YOUTUBE ? 'Connecting...' : 'Verifying...')
                                            : (selectedPlatform === SocialPlatform.YOUTUBE ? 'Connect with Google' : 'Verify Credentials')}
                                    </button>
                                ) : (
                                    <div className="w-full py-3 text-sm font-bold rounded-xl bg-green-100 text-green-700 border border-green-200 flex items-center justify-center gap-2">
                                        <Check size={18} /> Verified
                                    </div>
                                )}

                                {validationStatus === 'FAILED' && (
                                    <div className="w-full py-2 text-xs font-semibold rounded-lg bg-red-50 text-red-600 border border-red-100 flex items-center justify-center gap-1">
                                        <AlertCircle size={14} /> {errorMessage || 'Verification Failed. Check credentials.'}
                                    </div>
                                )}

                                {/* Save Actions */}
                                <div className="flex gap-3">
                                    <button
                                        onClick={() => setIsAddModalVisible(false)}
                                        className="flex-1 py-3.5 text-gray-600 dark:text-gray-300 font-semibold rounded-xl hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        onClick={handleSave}
                                        disabled={validationStatus !== 'VERIFIED' || !accountName}
                                        className="flex-[2] py-3.5 bg-gray-900 hover:bg-black dark:bg-blue-600 dark:hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold rounded-xl shadow-lg transition-all active:scale-[0.98] flex items-center justify-center gap-2"
                                    >
                                        <Save size={18} /> Save Account
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
};

export default SocialMediaConfigScreen;
