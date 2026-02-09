import React, { useState, useEffect, useRef } from 'react';
import VideoCreatorScreen from './VideoCreatorScreen'; // Import the Video Creator component
import ImageGenerator from '../components/ImageGenerator'; // Import the Image Generator component
import { Image as ImageIcon, Send, Upload, X, AlertCircle, CheckCircle, Loader2, ListPlus, Plus, Trash2, Film, Clapperboard, HardDrive, FolderOpen, Palette } from 'lucide-react';
import { storageService, STORAGE_EVENT } from '../services/storageService';
// import { uploadPhoto, uploadVideoWithUrl, uploadReel, uploadReelWithUrl } from '../services/facebookService';
import { hfStorageService } from '../services/hfStorageService';
import { tempFileManager } from '../utils/tempFileManager';
import { SocialMediaAccount, GeneratedPost, SocialPlatform, ImageGenConfig } from '../types';
import { youtubeService } from '../services/youtubeService';
import { manualService } from '../services/manualService';
// import { queueService } from '../services/queueService';
// import { backgroundService } from '../services/backgroundService';
import { xService } from '../services/xService';
import { dailymotionService } from '../services/dailymotionService';
import { syncService } from '../services/syncService';

interface ManualPostScreenProps {
    onBack?: () => void;
    showHeader?: boolean;
}

const ManualPostScreen: React.FC<ManualPostScreenProps> = ({ onBack, showHeader = true }) => {
    const [imageUri, setImageUri] = useState<string | null>(null);
    const [caption, setCaption] = useState('');
    const [selectedPageId, setSelectedPageId] = useState('');
    const [targetPageIds, setTargetPageIds] = useState<string[]>([]); // Multi-select state
    const [pages, setPages] = useState<SocialMediaAccount[]>([]);
    const [isPublishing, setIsPublishing] = useState(false);
    const [status, setStatus] = useState<'idle' | 'success' | 'error'>('idle');
    const [statusMessage, setStatusMessage] = useState('');

    // Video State
    const [isVideoMode, setIsVideoMode] = useState(false);
    const [videoType, setVideoType] = useState<'regular' | 'reel'>('regular'); // New: Video type selector
    const [videoPath, setVideoPath] = useState(''); // Kept for logic, but maybe not UI?
    const [videoFile, setVideoFile] = useState<File | null>(null);
    const [videoTitle, setVideoTitle] = useState('');

    // HuggingFace Video Picker State
    const [hfVideoUrl, setHfVideoUrl] = useState<string | null>(null);
    const [showHfPicker, setShowHfPicker] = useState(false);
    const [hfFiles, setHfFiles] = useState<any[]>([]);
    const [hfCurrentPath, setHfCurrentPath] = useState('');
    const [hfLoading, setHfLoading] = useState(false);

    const fileInputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        const loadPages = () => {
            const settings = storageService.getSettings();
            const allPages = settings.socialMediaAccounts || [];
            console.log('[ManualPost] Loading pages:', allPages.length);
            setPages(allPages);
            if (allPages.length > 0 && !selectedPageId) {
                setSelectedPageId(allPages[0].pageId || allPages[0].id);
            }
        };

        loadPages();

        // 🚀 Proactive Sync: Ensure backend has these accounts for "Publish Now"
        syncService.syncAll().catch(err => console.error("Proactive sync failed:", err));

        // Listen for updates from sync
        window.addEventListener(STORAGE_EVENT, loadPages);
        return () => window.removeEventListener(STORAGE_EVENT, loadPages);
    }, [selectedPageId]);

    // Load HuggingFace files for picker
    const loadHfFiles = async (path: string = '') => {
        setHfLoading(true);
        try {
            const files = await hfStorageService.listFiles(path);
            setHfFiles(files);
            setHfCurrentPath(path);
        } catch (err) {
            console.error('Failed to load HF files:', err);
            setHfFiles([]);
        }
        setHfLoading(false);
    };

    const openHfPicker = () => {
        if (!hfStorageService.isConfigured()) {
            alert('HuggingFace not configured. Go to Settings > NCA API.');
            return;
        }
        setShowHfPicker(true);
        loadHfFiles('');
    };

    const selectHfVideo = (file: any) => {
        const url = hfStorageService.getFileUrl(file.path);
        setHfVideoUrl(url);
        setVideoFile(null); // Clear local file
        setVideoTitle(file.name.replace(/\.[^/.]+$/, ""));
        setShowHfPicker(false);
    };

    const handleSelectImage = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (file) {
            const reader = new FileReader();
            reader.onloadend = () => {
                setImageUri(reader.result as string);
                setStatus('idle');
            };
            reader.readAsDataURL(file);
        }
    };

    // Old Queue Logic Removed - Unified into handlePublish(true)

    // Track if publish is in progress (sync flag for race condition prevention)
    const isPublishingRef = React.useRef(false);

    const handlePublish = async (queueOnly = false) => {
        if (targetPageIds.length === 0 && !selectedPageId) {
            setStatus('error');
            setStatusMessage('Please select at least one Account.');
            return;
        }

        const targets = targetPageIds.length > 0 ? targetPageIds : [selectedPageId];
        setIsPublishing(true);
        setStatus('uploading');

        try {
            // Prepare Payload
            // If imageUri is base64, convert to Blob/File? 
            // manualService expects File or Blob for 'file' field if upload needed.
            let fileToUpload: Blob | File | undefined = videoFile || undefined;

            if (imageUri && !fileToUpload) {
                const res = await fetch(imageUri);
                fileToUpload = await res.blob();
            }

            const response = await manualService.publish({
                caption: caption,
                accounts: targets,
                videoType: videoType,
                videoTitle: videoTitle,
                file: fileToUpload,
                hfUrl: hfVideoUrl || undefined,
                queue_only: queueOnly
            });

            setStatus('success');
            setStatusMessage(response.message || (queueOnly ? `Queued for ${targets.length} accounts!` : `Sent to backend!`));

            // Clear inputs on success
            setCaption('');
            setImageUri(null);
            setVideoFile(null);
            setHfVideoUrl(null);
            setVideoTitle('');
            if (fileInputRef.current) fileInputRef.current.value = '';

        } catch (e: any) {
            console.error("Publish Error:", e);
            setStatus('error');
            setStatusMessage('Failed: ' + e.message);
        } finally {
            setIsPublishing(false);
            // Reset status after 3s
            setTimeout(() => setStatus('idle'), 3000);
        }
    };

    const [activeTab, setActiveTab] = useState<'post' | 'video-maker' | 'image-gen'>('post');

    // Image Gen State
    const [imageConfigs] = useState(() => storageService.getSettings().imageGenConfigs || []);
    const [selectedImageConfigId, setSelectedImageConfigId] = useState('');
    const [selectedImageConfig, setSelectedImageConfig] = useState<(ImageGenConfig & { lastGeneratedUrl?: string }) | null>(null);
    const [imageGenCaption, setImageGenCaption] = useState('');

    // Initialize Image Config
    useEffect(() => {
        if (imageConfigs.length > 0 && !selectedImageConfigId) {
            setSelectedImageConfigId(imageConfigs[0].id);
        }
    }, [imageConfigs, selectedImageConfigId]);

    // Sync Image Config
    useEffect(() => {
        const config = imageConfigs.find((c: ImageGenConfig) => c.id === selectedImageConfigId);
        if (config) {
            setSelectedImageConfig({
                ...config,
                lastGeneratedUrl: selectedImageConfig?.lastGeneratedUrl // Preserve last generated image if just switching config? 
                // Actually usually better to clear or keep it. Let's keep it for now.
            });
        }
    }, [selectedImageConfigId, imageConfigs]);

    return (
        <>
            <div
                className={`flex flex-col bg-gray-50 dark:bg-background-dark text-gray-900 dark:text-white p-6 ${!showHeader ? 'p-0' : 'overflow-y-auto'}`}
                style={showHeader ? { height: 'calc(100dvh - 64px)' } : {}}
            >
                <div className="max-w-4xl mx-auto w-full space-y-6 pb-10">

                    {/* Top Level Tabs */}
                    {showHeader && (
                        <div className="flex bg-white dark:bg-surface-dark rounded-xl p-1 shadow-sm border border-gray-100 dark:border-gray-800 mb-6">
                            <button
                                onClick={() => setActiveTab('post')}
                                className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-lg font-bold text-sm transition-all ${activeTab === 'post' ? 'bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400' : 'text-gray-500 hover:bg-gray-50 dark:hover:bg-gray-800'}`}
                            >
                                <Send size={18} />
                                Post
                            </button>
                            <button
                                onClick={() => setActiveTab('image-gen')}
                                className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-lg font-bold text-sm transition-all ${activeTab === 'image-gen' ? 'bg-green-50 dark:bg-green-900/20 text-green-600 dark:text-green-400' : 'text-gray-500 hover:bg-gray-50 dark:hover:bg-gray-800'}`}
                            >
                                <Palette size={18} />
                                Image Gen
                            </button>
                            <button
                                onClick={() => setActiveTab('video-maker')}
                                className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-lg font-bold text-sm transition-all ${activeTab === 'video-maker' ? 'bg-purple-50 dark:bg-purple-900/20 text-purple-600 dark:text-purple-400' : 'text-gray-500 hover:bg-gray-50 dark:hover:bg-gray-800'}`}
                            >
                                <Clapperboard size={18} />
                                Video Maker
                            </button>
                        </div>
                    )}

                    {activeTab === 'video-maker' ? (
                        <div className="bg-white dark:bg-surface-dark rounded-2xl shadow-sm border border-gray-200 dark:border-gray-800 overflow-hidden">
                            <VideoCreatorScreen />
                        </div>
                    ) : activeTab === 'image-gen' ? (
                        <div className="bg-white dark:bg-surface-dark rounded-2xl shadow-sm border border-gray-200 dark:border-gray-800 p-6 space-y-4">
                            <h2 className="text-lg font-bold flex items-center gap-2">
                                <Palette className="text-green-600" size={20} />
                                AI Image Generator
                            </h2>
                            {imageConfigs.length > 0 && (
                                <div>
                                    <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-2">Select Image Worker</label>
                                    <select
                                        value={selectedImageConfigId}
                                        onChange={(e) => setSelectedImageConfigId(e.target.value)}
                                        className="w-full p-2 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-700 rounded-lg text-gray-700 dark:text-white text-sm outline-none focus:ring-2 focus:ring-green-500"
                                    >
                                        {imageConfigs.map((c: ImageGenConfig) => (
                                            <option key={c.id} value={c.id}>{c.label}</option>
                                        ))}
                                    </select>
                                </div>
                            )}
                            <ImageGenerator
                                workerUrl={selectedImageConfig?.url}
                                apiKey={selectedImageConfig?.key}
                                provider={selectedImageConfig?.provider}
                                onSuccess={(blobUrl, prompt) => {
                                    setImageGenCaption(prompt);
                                    setSelectedImageConfig(prev => prev ? { ...prev, lastGeneratedUrl: blobUrl } : null);
                                }}
                            />
                            {selectedImageConfig?.lastGeneratedUrl && (
                                <div className="mt-4 p-4 bg-gray-50 dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700">
                                    <h3 className="font-semibold text-gray-800 dark:text-white mb-3 flex items-center gap-2">
                                        <Send size={16} /> Post Configuration
                                    </h3>

                                    {/* Account Selector for Image Gen */}
                                    <div className="mb-4">
                                        <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-2">Post To</label>
                                        {pages.length > 0 ? (
                                            <div className="space-y-2">
                                                <select
                                                    value={selectedPageId}
                                                    onChange={(e) => {
                                                        setSelectedPageId(e.target.value);
                                                        if (!targetPageIds.includes(e.target.value)) setTargetPageIds([]);
                                                    }}
                                                    className="w-full p-3 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl outline-none focus:ring-2 focus:ring-green-500 text-gray-800 dark:text-white"
                                                >
                                                    {pages.map(p => (
                                                        <option key={p.pageId || p.id} value={p.pageId || p.id}>
                                                            {p.platform === SocialPlatform.FACEBOOK && 'Facebook - '}
                                                            {p.platform === SocialPlatform.YOUTUBE && 'YouTube - '}
                                                            {p.platform === SocialPlatform.DAILYMOTION && 'Dailymotion - '}
                                                            {p.accountName}
                                                        </option>
                                                    ))}
                                                </select>
                                                <div className="flex flex-wrap gap-2">
                                                    {pages.map(p => (
                                                        <button
                                                            key={p.id}
                                                            onClick={() => {
                                                                const id = p.pageId || p.id;
                                                                if (targetPageIds.includes(id)) {
                                                                    setTargetPageIds(targetPageIds.filter(t => t !== id));
                                                                } else {
                                                                    setTargetPageIds([...targetPageIds, id]);
                                                                }
                                                            }}
                                                            className={`text-xs px-2 py-1 rounded-full border transition-all ${targetPageIds.includes(p.pageId || p.id)
                                                                ? 'bg-blue-100 dark:bg-blue-900 border-blue-400 text-blue-700 dark:text-blue-300'
                                                                : 'bg-white dark:bg-gray-800 border-gray-300 dark:border-gray-600 text-gray-600 dark:text-gray-400'
                                                                }`}
                                                        >
                                                            {targetPageIds.includes(p.pageId || p.id) ? '✓ ' : '+ '}{p.accountName}
                                                        </button>
                                                    ))}
                                                </div>
                                                {targetPageIds.length > 1 && (
                                                    <p className="text-xs text-green-600 dark:text-green-400">
                                                        Posting to {targetPageIds.length} accounts
                                                    </p>
                                                )}
                                            </div>
                                        ) : (
                                            <div className="p-3 bg-yellow-50 dark:bg-yellow-900/20 text-yellow-800 dark:text-yellow-200 text-sm rounded-lg flex items-center gap-2">
                                                <AlertCircle size={16} />
                                                No accounts connected. Go to Settings.
                                            </div>
                                        )}
                                    </div>
                                    <div className="mb-3">
                                        <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-2">Caption</label>
                                        <textarea
                                            className="w-full h-24 p-3 border border-gray-200 dark:border-gray-700 rounded-lg outline-none focus:border-green-500 text-gray-800 dark:text-white text-sm bg-white dark:bg-gray-900 resize-none"
                                            value={imageGenCaption}
                                            onChange={(e) => setImageGenCaption(e.target.value)}
                                            placeholder="Write a caption..."
                                        />
                                    </div>
                                    <div className="grid grid-cols-2 gap-3">
                                        <button
                                            onClick={async () => {
                                                alert("Direct publishing is disabled in Thin Client. Please Queue your post.");
                                            }}
                                            className="py-3 bg-gray-400 text-white rounded-lg font-medium flex items-center justify-center gap-2 shadow-lg cursor-not-allowed"
                                        >
                                            <Send size={18} />
                                            Publish Now (Disabled)
                                        </button>
                                    </div>
                                </div>
                            )}
                        </div>
                    ) : (
                        /* Existing Manual Post UI Wrapper */
                        <>
                            {showHeader && (
                                <div className="flex items-center justify-between">
                                    <h1 className="text-2xl font-bold flex items-center gap-2">
                                        <ImageIcon className="text-blue-600 dark:text-blue-400" />
                                        Create New Post
                                    </h1>
                                </div>
                            )}

                            {/* Content Type Selector (Photo vs Image Gen) */}
                            <div className="flex gap-2 p-1 bg-gray-100 dark:bg-gray-800 rounded-xl mb-6">
                                <button
                                    onClick={() => { setImageUri(null); setIsVideoMode(false); setActiveTab('post'); }}
                                    className={`flex-1 py-2 rounded-lg font-bold text-sm transition-all ${activeTab === 'post' && !isVideoMode && !imageUri ? 'bg-white dark:bg-gray-700 shadow-sm text-blue-600 dark:text-blue-400' : 'text-gray-500'}`}
                                >
                                    Photo / Text
                                </button>
                                <button
                                    onClick={() => { setImageUri(null); setIsVideoMode(true); setActiveTab('post'); }}
                                    className={`flex-1 py-2 rounded-lg font-bold text-sm transition-all flex items-center justify-center gap-1 ${activeTab === 'post' && isVideoMode ? 'bg-white dark:bg-gray-700 shadow-sm text-pink-600 dark:text-pink-400' : 'text-gray-500'}`}
                                >
                                    <Film size={14} />
                                    Video Upload
                                </button>
                                <button
                                    onClick={() => { setActiveTab('image-gen'); }}
                                    className={`flex-1 py-2 rounded-lg font-bold text-sm transition-all flex items-center justify-center gap-1 ${activeTab === 'image-gen' ? 'bg-white dark:bg-gray-700 shadow-sm text-green-600 dark:text-green-400' : 'text-gray-500'}`}
                                >
                                    <Palette size={14} />
                                    Image Gen
                                </button>
                            </div>
                            {activeTab === 'image-gen' ? (
                                /* Image Gen UI when selected from embedded mode */
                                <div className="bg-white dark:bg-surface-dark rounded-xl border border-gray-200 dark:border-gray-700 p-6 space-y-4">
                                    <h2 className="text-lg font-bold flex items-center gap-2">
                                        <Palette className="text-green-600" size={20} />
                                        AI Image Generator
                                    </h2>
                                    {imageConfigs.length > 0 && (
                                        <div>
                                            <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-2">Select Image Worker</label>
                                            <select
                                                value={selectedImageConfigId}
                                                onChange={(e) => setSelectedImageConfigId(e.target.value)}
                                                className="w-full p-2 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-700 rounded-lg text-gray-700 dark:text-white text-sm outline-none focus:ring-2 focus:ring-green-500"
                                            >
                                                {imageConfigs.map((c: ImageGenConfig) => (
                                                    <option key={c.id} value={c.id}>{c.label}</option>
                                                ))}
                                            </select>
                                        </div>
                                    )}
                                    <ImageGenerator
                                        config={selectedImageConfig || undefined}
                                        onSuccess={(blobUrl, prompt) => {
                                            setImageGenCaption(prompt);
                                            setCaption(prompt); // Auto-fill caption for posting
                                            setSelectedImageConfig(prev => prev ? { ...prev, lastGeneratedUrl: blobUrl } : null);
                                            setImageUri(blobUrl); // Set as main image for the post
                                        }}
                                    />
                                    {selectedImageConfig?.lastGeneratedUrl && (
                                        <div className="mt-4 p-4 bg-gray-50 dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700">
                                            <h3 className="font-semibold text-gray-800 dark:text-white mb-3 flex items-center gap-2">
                                                <Send size={16} /> Post Configuration
                                            </h3>

                                            {/* Account Selector for Image Gen */}
                                            <div className="mb-4">
                                                <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-2">Post To</label>
                                                {pages.length > 0 ? (
                                                    <div className="space-y-2">
                                                        <select
                                                            value={selectedPageId}
                                                            onChange={(e) => {
                                                                setSelectedPageId(e.target.value);
                                                                // If switching single select, ensure multi-select is cleared or synced
                                                                if (!targetPageIds.includes(e.target.value)) setTargetPageIds([]);
                                                            }}
                                                            className="w-full p-3 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl outline-none focus:ring-2 focus:ring-green-500 text-gray-800 dark:text-white"
                                                        >
                                                            {pages.map(p => (
                                                                <option key={p.pageId || p.id} value={p.pageId || p.id}>
                                                                    {p.platform === SocialPlatform.FACEBOOK && 'Facebook - '}
                                                                    {p.platform === SocialPlatform.YOUTUBE && 'YouTube - '}
                                                                    {p.platform === SocialPlatform.DAILYMOTION && 'Dailymotion - '}
                                                                    {p.accountName}
                                                                </option>
                                                            ))}
                                                        </select>
                                                        {/* Multi-select toggle helper */}
                                                        <div className="flex flex-wrap gap-2">
                                                            {pages.map(p => (
                                                                <button
                                                                    key={p.id}
                                                                    onClick={() => {
                                                                        const id = p.pageId || p.id;
                                                                        if (targetPageIds.includes(id)) {
                                                                            setTargetPageIds(targetPageIds.filter(t => t !== id));
                                                                        } else {
                                                                            setTargetPageIds([...targetPageIds, id]);
                                                                        }
                                                                    }}
                                                                    className={`text-xs px-2 py-1 rounded-full border transition-all ${targetPageIds.includes(p.pageId || p.id)
                                                                        ? 'bg-blue-100 dark:bg-blue-900 border-blue-400 text-blue-700 dark:text-blue-300'
                                                                        : 'bg-white dark:bg-gray-800 border-gray-300 dark:border-gray-600 text-gray-600 dark:text-gray-400'
                                                                        }`}
                                                                >
                                                                    {targetPageIds.includes(p.pageId || p.id) ? '✓ ' : '+ '}{p.accountName}
                                                                </button>
                                                            ))}
                                                        </div>
                                                        {targetPageIds.length > 1 && (
                                                            <p className="text-xs text-green-600 dark:text-green-400">
                                                                Posting to {targetPageIds.length} accounts
                                                            </p>
                                                        )}
                                                    </div>
                                                ) : (
                                                    <div className="p-3 bg-yellow-50 dark:bg-yellow-900/20 text-yellow-800 dark:text-yellow-200 text-sm rounded-lg flex items-center gap-2">
                                                        <AlertCircle size={16} />
                                                        No accounts connected. Go to Settings.
                                                    </div>
                                                )}
                                            </div>
                                            <div className="mb-3">
                                                <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-2">Caption</label>
                                                <textarea
                                                    className="w-full h-24 p-3 border border-gray-200 dark:border-gray-700 rounded-lg outline-none focus:border-green-500 text-gray-800 dark:text-white text-sm bg-white dark:bg-gray-900 resize-none"
                                                    value={imageGenCaption}
                                                    onChange={(e) => setImageGenCaption(e.target.value)}
                                                    placeholder="Write a caption..."
                                                />
                                            </div>
                                            <div className="grid grid-cols-2 gap-3">
                                                <button
                                                    onClick={async () => {
                                                        const blobUrl = selectedImageConfig?.lastGeneratedUrl;
                                                        if (!blobUrl) return;

                                                        const targets = targetPageIds.length > 0 ? targetPageIds : (selectedPageId ? [selectedPageId] : []);
                                                        if (targets.length === 0) {
                                                            alert('Please select at least one Account.');
                                                            return;
                                                        }

                                                        try {
                                                            const res = await fetch(blobUrl);
                                                            const blob = await res.blob();

                                                            // Use manualService to Queue
                                                            await manualService.publish({
                                                                caption: imageGenCaption,
                                                                accounts: targets,
                                                                videoType: 'regular',
                                                                videoTitle: '',
                                                                file: blob,
                                                                queue_only: true
                                                            });

                                                            alert('Image Queued Successfully!');
                                                            setSelectedImageConfig(prev => prev ? { ...prev, lastGeneratedUrl: undefined } : null);
                                                            setImageGenCaption('');

                                                        } catch (e: any) {
                                                            console.error(e);
                                                            alert('Failed to queue image: ' + e.message);
                                                        }
                                                    }}
                                                    className="py-3 bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-white rounded-lg font-medium flex items-center justify-center gap-2 hover:bg-gray-200 dark:hover:bg-gray-600"
                                                >
                                                    <ListPlus size={18} />
                                                    Queue
                                                </button>
                                                <button
                                                    onClick={async () => {
                                                        const blobUrl = selectedImageConfig?.lastGeneratedUrl;
                                                        if (!blobUrl) return;

                                                        const targets = targetPageIds.length > 0 ? targetPageIds : (selectedPageId ? [selectedPageId] : []);
                                                        if (targets.length === 0) {
                                                            alert('Please select at least one Account.');
                                                            return;
                                                        }

                                                        if (confirm(`Publish this image to ${targets.length} account(s) now?`)) {
                                                            try {
                                                                const res = await fetch(blobUrl);
                                                                const blob = await res.blob();

                                                                // Use manualService to Publish
                                                                const result = await manualService.publish({
                                                                    caption: imageGenCaption,
                                                                    accounts: targets,
                                                                    videoType: 'regular',
                                                                    videoTitle: '',
                                                                    file: blob,
                                                                    queue_only: false // Immediate
                                                                });

                                                                alert(`Published! Success: ${result.published_to || 0}`);
                                                                setSelectedImageConfig(prev => prev ? { ...prev, lastGeneratedUrl: undefined } : null);
                                                                setImageGenCaption('');

                                                            } catch (e: any) {
                                                                console.error(e);
                                                                alert('Failed to publish image: ' + e.message);
                                                            }
                                                        }
                                                    }}
                                                    disabled={isPublishing}
                                                    className={`py-3 bg-green-600 hover:bg-green-700 text-white rounded-lg font-medium flex items-center justify-center gap-2 shadow-lg ${isPublishing ? 'opacity-50 cursor-not-allowed' : ''}`}
                                                >
                                                    {isPublishing ? <Loader2 className="animate-spin" size={18} /> : <Send size={18} />}
                                                    {isPublishing ? 'Publishing...' : 'Publish Now'}
                                                </button>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            ) : isVideoMode ? (
                                <div className="bg-white dark:bg-surface-dark rounded-xl border border-gray-200 dark:border-gray-700 p-6 space-y-4">
                                    <div className="space-y-2">
                                        <label className="text-sm font-bold text-gray-700 dark:text-gray-300">Select Video <span className="text-red-500">*</span></label>

                                        {/* Two options: Local File or HuggingFace */}
                                        <div className="flex gap-2">
                                            {/* Local File Upload */}
                                            <div className={`flex-1 border-2 border-dashed rounded-xl p-4 text-center transition-colors relative ${videoFile && !hfVideoUrl ? 'border-green-500 bg-green-50 dark:bg-green-900/20' : 'border-gray-300 dark:border-gray-700 hover:border-blue-500'}`}>
                                                <input
                                                    type="file"
                                                    accept="video/*"
                                                    onChange={(e) => {
                                                        const file = e.target.files?.[0];
                                                        if (file) {
                                                            setVideoFile(file);
                                                            setHfVideoUrl(null); // Clear HF selection
                                                            setVideoTitle(file.name.replace(/\.[^/.]+$/, ""));
                                                        }
                                                    }}
                                                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                                                />
                                                {videoFile && !hfVideoUrl ? (
                                                    <div className="flex flex-col items-center gap-1 text-green-600">
                                                        <CheckCircle size={20} />
                                                        <span className="font-medium text-sm truncate max-w-full">{videoFile.name}</span>
                                                        <span className="text-xs text-gray-500">({(videoFile.size / (1024 * 1024)).toFixed(1)} MB)</span>
                                                    </div>
                                                ) : (
                                                    <div className="text-gray-500">
                                                        <Upload size={24} className="mx-auto mb-1 opacity-50" />
                                                        <p className="text-sm">Local File</p>
                                                    </div>
                                                )}
                                            </div>

                                            {/* HuggingFace Picker Button */}
                                            <button
                                                onClick={openHfPicker}
                                                className={`flex-1 border-2 rounded-xl p-4 text-center transition-colors flex flex-col items-center justify-center gap-1 ${hfVideoUrl ? 'border-orange-500 bg-orange-50 dark:bg-orange-900/20' : 'border-gray-300 dark:border-gray-700 hover:border-orange-500 hover:bg-orange-50/50 dark:hover:bg-orange-900/10'}`}
                                            >
                                                {hfVideoUrl ? (
                                                    <>
                                                        <CheckCircle size={20} className="text-orange-500" />
                                                        <span className="font-medium text-sm text-orange-600 truncate max-w-full">From HuggingFace</span>
                                                        <span className="text-xs text-gray-500 truncate max-w-full">{videoTitle}</span>
                                                    </>
                                                ) : (
                                                    <>
                                                        <HardDrive size={24} className="text-orange-500 opacity-70" />
                                                        <span className="text-sm text-gray-600 dark:text-gray-400">From HuggingFace</span>
                                                    </>
                                                )}
                                            </button>
                                        </div>
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-sm font-bold text-gray-700 dark:text-gray-300">Video Title</label>
                                        <input
                                            type="text"
                                            value={videoTitle}
                                            onChange={(e) => setVideoTitle(e.target.value)}
                                            placeholder="My Awesome Video"
                                            className="w-full p-3 bg-gray-50 dark:bg-gray-800 border rounded-xl outline-none focus:ring-2 focus:ring-red-500 dark:text-white dark:border-gray-700"
                                        />
                                    </div>

                                    {/* Video Type Toggle (NEW) */}
                                    <div className="space-y-2">
                                        <label className="text-sm font-bold text-gray-700 dark:text-gray-300">Video Type (Facebook)</label>
                                        <div className="flex gap-2">
                                            <button
                                                onClick={() => setVideoType('regular')}
                                                className={`flex-1 py-2.5 rounded-lg font-semibold text-sm transition-all flex items-center justify-center gap-2 ${videoType === 'regular' ? 'bg-blue-600 text-white shadow-md' : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300'}`}
                                            >
                                                <Film size={16} /> Regular Video
                                            </button>
                                            <button
                                                onClick={() => setVideoType('reel')}
                                                className={`flex-1 py-2.5 rounded-lg font-semibold text-sm transition-all flex items-center justify-center gap-2 ${videoType === 'reel' ? 'bg-pink-600 text-white shadow-md' : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300'}`}
                                            >
                                                <Clapperboard size={16} /> Reel (9:16)
                                            </button>
                                        </div>
                                        <p className="text-xs text-gray-500 dark:text-gray-400">
                                            {videoType === 'reel' ? 'Reels: 9:16 aspect ratio, 3-90 seconds.' : 'Regular: Any aspect ratio, any duration.'}
                                        </p>
                                    </div>
                                </div>
                            ) : (
                                /* Image Selector Area */
                                <div className="bg-white dark:bg-surface-dark rounded-xl border-2 border-dashed border-gray-300 dark:border-gray-700 p-8 text-center transition-colors hover:border-blue-500 dark:hover:border-blue-400 group relative overflow-hidden">
                                    <input
                                        type="file"
                                        ref={fileInputRef}
                                        accept="image/*"
                                        onChange={handleSelectImage}
                                        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                                    />

                                    {imageUri ? (
                                        <div className="relative inline-block">
                                            <img
                                                src={imageUri}
                                                alt="Preview"
                                                className="max-h-80 rounded-lg shadow-md mx-auto object-contain"
                                            />
                                            <button
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    e.preventDefault();
                                                    setImageUri(null);
                                                    if (fileInputRef.current) fileInputRef.current.value = '';
                                                }}
                                                className="absolute -top-2 -right-2 bg-red-500 text-white p-1 rounded-full shadow-lg hover:bg-red-600 z-20"
                                            >
                                                <X size={16} />
                                            </button>
                                        </div>
                                    ) : (
                                        <div className="space-y-4 py-8">
                                            <div className="w-16 h-16 bg-blue-50 dark:bg-blue-900/20 text-blue-500 dark:text-blue-400 rounded-full flex items-center justify-center mx-auto group-hover:scale-110 transition-transform">
                                                <Upload size={32} />
                                            </div>
                                            <div>
                                                <p className="text-lg font-medium text-gray-700 dark:text-gray-200">Select Photo from Gallery</p>
                                                <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">JPG, PNG supported</p>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            )}

                            {/* Controls */}
                            <div className="space-y-4">

                                {/* Page Selector (Multi-Select) */}
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Post to Accounts</label>

                                    {/* Selected Chips */}
                                    {targetPageIds.length > 0 && (
                                        <div className="flex flex-wrap gap-2 mb-2">
                                            {targetPageIds.map(id => {
                                                const p = pages.find(pg => (pg.pageId || pg.id) === id);
                                                if (!p) return null;
                                                return (
                                                    <div key={id} className="flex items-center gap-1 bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300 px-3 py-1 rounded-full text-sm font-medium">
                                                        <span>{p.accountName}</span>
                                                        <span className="text-xs opacity-70">({p.platform})</span>
                                                        <button
                                                            onClick={() => setTargetPageIds(current => current.filter(tid => tid !== id))}
                                                            className="ml-1 hover:text-red-500"
                                                        >
                                                            <X size={14} />
                                                        </button>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    )}

                                    <div className="flex gap-2">
                                        <select
                                            value={selectedPageId}
                                            onChange={(e) => setSelectedPageId(e.target.value)}
                                            className="flex-1 bg-white dark:bg-surface-dark border border-gray-200 dark:border-border-dark rounded-xl p-3 text-gray-900 dark:text-white outline-none focus:ring-2 focus:ring-blue-500"
                                        >
                                            <option value="" disabled>Select an Account...</option>
                                            {Array.from(new Map(pages.map(p => [p.pageId || p.id, p])).values()).map((page: SocialMediaAccount) => (
                                                <option key={page.id} value={page.pageId || page.id}>{page.accountName} ({page.platform})</option>
                                            ))}
                                        </select>

                                        <button
                                            onClick={() => {
                                                if (selectedPageId && !targetPageIds.includes(selectedPageId)) {
                                                    setTargetPageIds([...targetPageIds, selectedPageId]);
                                                }
                                            }}
                                            disabled={!selectedPageId || targetPageIds.includes(selectedPageId)}
                                            className="bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-white p-3 rounded-xl hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors disabled:opacity-50"
                                            title="Add to list"
                                        >
                                            <Plus size={24} />
                                        </button>
                                    </div>
                                    <p className="text-xs text-gray-500 mt-1 ml-1">
                                        {targetPageIds.length === 0 ? "Select an account to post to single target, or click + to add multiple." : `Posting to ${targetPageIds.length} selected accounts.`}
                                    </p>
                                </div>

                                {/* Caption Input */}
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">{isVideoMode ? 'Description' : 'Caption'}</label>
                                    <textarea
                                        value={caption}
                                        onChange={(e) => setCaption(e.target.value)}
                                        placeholder={isVideoMode ? "Video description..." : "Write something about this photo..."}
                                        rows={4}
                                        className="w-full bg-white dark:bg-surface-dark border border-gray-200 dark:border-border-dark rounded-xl p-3 text-gray-900 dark:text-white outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                                    />
                                </div>

                                {/* Status Messages */}
                                {status === 'error' && (
                                    <div className="bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 p-3 rounded-lg flex items-center gap-2 text-sm">
                                        <AlertCircle size={16} />
                                        {statusMessage}
                                    </div>
                                )}
                                {status === 'success' && (
                                    <div className="bg-green-50 dark:bg-green-900/20 text-green-600 dark:text-green-400 p-3 rounded-lg flex items-center gap-2 text-sm">
                                        <CheckCircle size={16} />
                                        {statusMessage}
                                    </div>
                                )}

                                {/* Progress */}
                                {status === 'uploading' && (
                                    <div className="bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 p-3 rounded-lg flex items-center gap-2 text-sm">
                                        <Loader2 size={16} className="animate-spin" />
                                        Staging video to server...
                                    </div>
                                )}

                                {/* Action Buttons */}
                                <div className="grid grid-cols-2 gap-3">


                                    <button
                                        onClick={() => handlePublish(true)}
                                        disabled={isPublishing || status === 'uploading' || (!caption.trim() && !imageUri && !videoFile && !hfVideoUrl)}
                                        className="py-3 bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-white rounded-lg font-medium flex items-center justify-center gap-2 hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                                    >
                                        <ListPlus size={18} />
                                        Queue
                                    </button>

                                    <button
                                        onClick={() => handlePublish(false)}
                                        disabled={isPublishing || status === 'uploading' || (!caption.trim() && !imageUri && !videoFile && !hfVideoUrl)}
                                        className={`py-3 rounded-lg font-medium flex items-center justify-center gap-2 transition-all shadow-lg ${isPublishing || status === 'uploading' || (!caption.trim() && !imageUri && !videoFile && !hfVideoUrl)
                                            ? 'bg-gray-300 dark:bg-gray-700 text-gray-500 dark:text-gray-400 cursor-not-allowed'
                                            : 'bg-blue-600 hover:bg-blue-700 text-white shadow-blue-500/30 hover:shadow-blue-500/50 active:scale-[0.98]'
                                            }`}
                                    >
                                        {isPublishing || status === 'uploading' ? (
                                            <>
                                                <Loader2 size={18} className="animate-spin" /> {status === 'uploading' ? 'Uploading...' : 'Publishing...'}
                                            </>
                                        ) : (
                                            <>
                                                <Send size={18} /> Publish Now
                                            </>
                                        )}
                                    </button>
                                </div>
                            </div>
                        </>
                    )}

                </div>
            </div >

            {/* HuggingFace File Picker Modal */}
            {
                showHfPicker && (
                    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
                        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-2xl w-full max-w-lg max-h-[70vh] flex flex-col">
                            <div className="flex items-center justify-between p-4 border-b border-gray-200 dark:border-gray-700">
                                <div className="flex items-center gap-2">
                                    <HardDrive className="text-orange-500" size={20} />
                                    <h3 className="font-bold text-gray-800 dark:text-white">Select Video from HuggingFace</h3>
                                </div>
                                <button onClick={() => setShowHfPicker(false)} className="p-1 hover:bg-gray-100 dark:hover:bg-gray-700 rounded">
                                    <X size={20} className="text-gray-500" />
                                </button>
                            </div>

                            {/* Path breadcrumb */}
                            <div className="px-4 py-2 text-sm text-gray-500 dark:text-gray-400 border-b border-gray-100 dark:border-gray-700 flex items-center gap-1">
                                <button onClick={() => loadHfFiles('')} className="hover:text-blue-600">Root</button>
                                {hfCurrentPath && (
                                    <>
                                        <span>/</span>
                                        <span className="text-gray-800 dark:text-gray-200">{hfCurrentPath}</span>
                                    </>
                                )}
                            </div>

                            <div className="flex-1 overflow-y-auto p-2">
                                {hfLoading ? (
                                    <div className="flex items-center justify-center py-8">
                                        <Loader2 className="animate-spin text-orange-500" size={32} />
                                    </div>
                                ) : hfFiles.length === 0 ? (
                                    <div className="text-center py-8 text-gray-500">No files found</div>
                                ) : (
                                    <div className="space-y-1">
                                        {/* Back button if in subfolder */}
                                        {hfCurrentPath && (
                                            <button
                                                onClick={() => {
                                                    const parentPath = hfCurrentPath.split('/').slice(0, -1).join('/');
                                                    loadHfFiles(parentPath);
                                                }}
                                                className="w-full flex items-center gap-3 p-3 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg text-left"
                                            >
                                                <FolderOpen size={20} className="text-gray-400" />
                                                <span className="text-gray-600 dark:text-gray-300">..</span>
                                            </button>
                                        )}
                                        {hfFiles.map((file) => (
                                            <button
                                                key={file.path}
                                                onClick={() => {
                                                    if (file.type === 'directory') {
                                                        loadHfFiles(file.path);
                                                    } else if (file.name.endsWith('.mp4') || file.name.endsWith('.mov') || file.name.endsWith('.webm')) {
                                                        selectHfVideo(file);
                                                    }
                                                }}
                                                disabled={file.type === 'file' && !file.name.match(/\.(mp4|mov|webm)$/i)}
                                                className={`w-full flex items-center gap-3 p-3 rounded-lg text-left transition-colors ${file.type === 'directory'
                                                    ? 'hover:bg-orange-50 dark:hover:bg-orange-900/20'
                                                    : file.name.match(/\.(mp4|mov|webm)$/i)
                                                        ? 'hover:bg-green-50 dark:hover:bg-green-900/20'
                                                        : 'opacity-50 cursor-not-allowed'
                                                    }`}
                                            >
                                                {file.type === 'directory' ? (
                                                    <FolderOpen size={20} className="text-orange-500" />
                                                ) : file.name.match(/\.(mp4|mov|webm)$/i) ? (
                                                    <Film size={20} className="text-green-500" />
                                                ) : (
                                                    <Film size={20} className="text-gray-400" />
                                                )}
                                                <span className="flex-1 truncate text-gray-800 dark:text-gray-200">{file.name}</span>
                                                {file.size && (
                                                    <span className="text-xs text-gray-400">
                                                        {(file.size / (1024 * 1024)).toFixed(1)} MB
                                                    </span>
                                                )}
                                            </button>
                                        ))}
                                    </div>
                                )}
                            </div>

                            <div className="p-3 border-t border-gray-200 dark:border-gray-700">
                                <button
                                    onClick={() => setShowHfPicker(false)}
                                    className="w-full py-2 bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 rounded-lg text-gray-700 dark:text-gray-300 font-medium"
                                >
                                    Cancel
                                </button>
                            </div>
                        </div>
                    </div>
                )
            }
        </>
    );
};

export default ManualPostScreen;
