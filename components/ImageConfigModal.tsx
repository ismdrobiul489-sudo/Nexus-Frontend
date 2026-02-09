import React, { useState, useEffect } from 'react';
import { X, Image as ImageIcon, Settings, Save, Loader2, RefreshCw, Cpu, Globe, Palette, Zap } from 'lucide-react';
import { ImageGenConfig, ImageProvider, CLOUDFLARE_MODELS } from '../types';

interface ImageConfigModalProps {
    visible: boolean;
    onClose: () => void;
    onSave: (config: ImageGenConfig) => void;
    initialConfig?: ImageGenConfig;
}

const ImageConfigModal: React.FC<ImageConfigModalProps> = ({ visible, onClose, onSave, initialConfig }) => {
    const [provider, setProvider] = useState<ImageProvider>('Flux');
    const [apiKey, setApiKey] = useState('');
    const [label, setLabel] = useState('Default Image Gen');
    const [workerUrl, setWorkerUrl] = useState('');
    const [model, setModel] = useState('');

    useEffect(() => {
        if (visible) {
            if (initialConfig) {
                setProvider(initialConfig.provider);
                setApiKey(initialConfig.apiKey || '');
                setLabel(initialConfig.label || 'Default Image Gen');
                setWorkerUrl(initialConfig.workerUrl || '');
                setModel(initialConfig.model || '');
            } else {
                // Reset for new
                setProvider('Flux');
                setApiKey('');
                setLabel('New Image Config');
                setWorkerUrl('');
                setModel('flux-schnell');
            }
        }
    }, [visible, initialConfig]);

    const handleSave = () => {
        onSave({
            id: initialConfig?.id || Date.now().toString(),
            provider,
            apiKey,
            workerUrl,
            model,
            label: label || `${provider} Config`
        });
        onClose();
    };

    if (!visible) return null;

    const providers: { id: ImageProvider; label: string; icon: any; color: string }[] = [
        { id: 'Cloudflare', label: 'Cloudflare', icon: Globe, color: 'text-orange-500' },
        { id: 'HuggingFace', label: 'Hugging Face', icon: Palette, color: 'text-yellow-500' },
        { id: 'Leonardo.Ai', label: 'Leonardo.Ai', icon: Zap, color: 'text-purple-500' },
        { id: 'Nvidia', label: 'Nvidia', icon: Cpu, color: 'text-green-500' },
        { id: 'OpenRouter', label: 'OpenRouter', icon: Globe, color: 'text-blue-500' },
        { id: 'Flux', label: 'Flux AI', icon: Zap, color: 'text-pink-500' },
        { id: 'DallE3', label: 'DALL-E 3', icon: ImageIcon, color: 'text-teal-500' },
        { id: 'ComfyUI', label: 'ComfyUI', icon: Settings, color: 'text-indigo-500' },
    ];

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
            <div className="bg-white dark:bg-[#1C1E21] w-full max-w-lg rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">

                {/* Header */}
                <div className="px-6 py-4 border-b border-gray-100 dark:border-[#3b4354] flex justify-between items-center bg-gray-50/50 dark:bg-[#1C1E21]">
                    <h2 className="text-xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
                        <ImageIcon className="text-pink-500" size={24} />
                        Image Generation Setup
                    </h2>
                    <button onClick={onClose} className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-[#3A3B3C] text-gray-500 dark:text-gray-400 transition-colors">
                        <X size={20} />
                    </button>
                </div>

                {/* Content */}
                <div className="p-6 space-y-6 overflow-y-auto">

                    {/* Configuration Name */}
                    <div>
                        <label className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider block mb-2">Config Name</label>
                        <input
                            type="text"
                            value={label}
                            onChange={(e) => setLabel(e.target.value)}
                            placeholder="e.g. My Flux Config"
                            className="w-full p-3 bg-gray-50 dark:bg-[#101622] border border-gray-200 dark:border-[#3b4354] rounded-xl text-sm focus:ring-2 focus:ring-pink-500 outline-none transition-all"
                        />
                    </div>

                    {/* 1. Provider Selection Grid */}
                    <div className="space-y-3">
                        <label className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider block">Select Provider</label>
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                            {providers.map((p) => {
                                const Icon = p.icon;
                                const isSelected = provider === p.id;
                                return (
                                    <button
                                        key={p.id}
                                        onClick={() => {
                                            setProvider(p.id);
                                            // Set default model based on provider
                                            if (p.id === 'Flux') setModel('flux-schnell');
                                            if (p.id === 'DallE3') setModel('dall-e-3');
                                            if (p.id === 'Cloudflare') {
                                                setWorkerUrl('https://image-api.is01781747273.workers.dev');
                                                setModel("@cf/stabilityai/stable-diffusion-xl-base-1.0");
                                            }
                                        }}
                                        className={`flex flex-col items-center justify-center p-3 rounded-xl border transition-all gap-1.5 ${isSelected
                                            ? 'bg-pink-50 border-pink-500 text-pink-700 dark:bg-pink-900/10 dark:border-pink-500/50 dark:text-pink-400 shadow-md ring-2 ring-pink-500/20'
                                            : 'bg-white dark:bg-[#1C1E21] border-gray-200 dark:border-[#3b4354] text-gray-600 dark:text-gray-400 hover:border-pink-300'
                                            }`}
                                    >
                                        <Icon className={`${isSelected ? p.color : 'text-gray-400'} transition-colors`} size={20} />
                                        <span className="text-[11px] font-bold leading-tight">{p.label}</span>
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    {/* 2. Provider Specific Settings */}
                    <div className="bg-gray-50 dark:bg-[#101622] rounded-2xl p-5 border border-gray-100 dark:border-[#3b4354] space-y-4 shadow-inner">
                        <div className="flex items-center gap-2 mb-2">
                            <Settings size={16} className="text-pink-500" />
                            <h3 className="text-sm font-bold text-gray-700 dark:text-white uppercase tracking-tight">{provider} Configuration</h3>
                        </div>

                        {provider === 'Cloudflare' && (
                            <>
                                <div>
                                    <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 mb-1">Model ID (Cloudflare)</label>
                                    <select
                                        value={model}
                                        onChange={(e) => setModel(e.target.value)}
                                        className="w-full p-2.5 bg-white dark:bg-[#1C1E21] border border-gray-200 dark:border-[#3b4354] rounded-lg text-sm focus:ring-2 focus:ring-pink-500 outline-none"
                                    >
                                        {Object.entries(CLOUDFLARE_MODELS).map(([id, label]) => (
                                            <option key={id} value={id}>{label} ({id})</option>
                                        ))}
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 mb-1">Worker URL</label>
                                    <input
                                        type="text"
                                        value={workerUrl}
                                        onChange={(e) => setWorkerUrl(e.target.value)}
                                        placeholder="https://your-worker.workers.dev"
                                        className="w-full p-2.5 bg-white dark:bg-[#1C1E21] border border-gray-200 dark:border-[#3b4354] rounded-lg text-sm font-mono focus:ring-2 focus:ring-pink-500 outline-none"
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 mb-1">API Token (Bearer)</label>
                                    <input
                                        type="password"
                                        value={apiKey}
                                        onChange={(e) => setApiKey(e.target.value)}
                                        placeholder="Cloudflare API Token"
                                        className="w-full p-2.5 bg-white dark:bg-[#1C1E21] border border-gray-200 dark:border-[#3b4354] rounded-lg text-sm font-mono focus:ring-2 focus:ring-pink-500 outline-none"
                                    />
                                </div>
                            </>
                        )}

                        {provider === 'HuggingFace' && (
                            <>
                                <div>
                                    <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 mb-1">Model ID / Repo</label>
                                    <input
                                        type="text"
                                        value={model}
                                        onChange={(e) => setModel(e.target.value)}
                                        placeholder="e.g. black-forest-labs/FLUX.1-schnell"
                                        className="w-full p-2.5 bg-white dark:bg-[#1C1E21] border border-gray-200 dark:border-[#3b4354] rounded-lg text-sm font-mono focus:ring-2 focus:ring-pink-500 outline-none"
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 mb-1">HF Token (hf_...)</label>
                                    <input
                                        type="password"
                                        value={apiKey}
                                        onChange={(e) => setApiKey(e.target.value)}
                                        placeholder="hf_..."
                                        className="w-full p-2.5 bg-white dark:bg-[#1C1E21] border border-gray-200 dark:border-[#3b4354] rounded-lg text-sm font-mono focus:ring-2 focus:ring-pink-500 outline-none"
                                    />
                                </div>
                            </>
                        )}

                        {provider === 'Leonardo.Ai' && (
                            <div>
                                <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 mb-1">Leonardo API Key</label>
                                <input
                                    type="password"
                                    value={apiKey}
                                    onChange={(e) => setApiKey(e.target.value)}
                                    placeholder="Enter Leonardo.ai Key"
                                    className="w-full p-2.5 bg-white dark:bg-[#1C1E21] border border-gray-200 dark:border-[#3b4354] rounded-lg text-sm font-mono focus:ring-2 focus:ring-pink-500 outline-none"
                                />
                            </div>
                        )}

                        {provider === 'Nvidia' && (
                            <>
                                <div>
                                    <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 mb-1">Nvidia API Key</label>
                                    <input
                                        type="password"
                                        value={apiKey}
                                        onChange={(e) => setApiKey(e.target.value)}
                                        placeholder="nvapi-..."
                                        className="w-full p-2.5 bg-white dark:bg-[#1C1E21] border border-gray-200 dark:border-[#3b4354] rounded-lg text-sm font-mono focus:ring-2 focus:ring-pink-500 outline-none"
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 mb-1">Model Name</label>
                                    <input
                                        type="text"
                                        value={model}
                                        onChange={(e) => setModel(e.target.value)}
                                        placeholder="e.g. nvidia/stable-diffusion-xl"
                                        className="w-full p-2.5 bg-white dark:bg-[#1C1E21] border border-gray-200 dark:border-[#3b4354] rounded-lg text-sm font-mono focus:ring-2 focus:ring-pink-500 outline-none"
                                    />
                                </div>
                            </>
                        )}

                        {provider === 'OpenRouter' && (
                            <>
                                <div>
                                    <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 mb-1">OpenRouter Key</label>
                                    <input
                                        type="password"
                                        value={apiKey}
                                        onChange={(e) => setApiKey(e.target.value)}
                                        placeholder="sk-or-v1-..."
                                        className="w-full p-2.5 bg-white dark:bg-[#1C1E21] border border-gray-200 dark:border-[#3b4354] rounded-lg text-sm font-mono focus:ring-2 focus:ring-pink-500 outline-none"
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 mb-1">Model ID</label>
                                    <input
                                        type="text"
                                        value={model}
                                        onChange={(e) => setModel(e.target.value)}
                                        placeholder="e.g. black-forest-labs/flux-1-dev"
                                        className="w-full p-2.5 bg-white dark:bg-[#1C1E21] border border-gray-200 dark:border-[#3b4354] rounded-lg text-sm font-mono focus:ring-2 focus:ring-pink-500 outline-none"
                                    />
                                </div>
                            </>
                        )}

                        {provider === 'Flux' && (
                            <>
                                <div>
                                    <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 mb-1">Flux Model Variant</label>
                                    <select
                                        value={model}
                                        onChange={(e) => setModel(e.target.value)}
                                        className="w-full p-2.5 bg-white dark:bg-[#1C1E21] border border-gray-200 dark:border-[#3b4354] rounded-lg text-sm focus:ring-2 focus:ring-pink-500 outline-none"
                                    >
                                        <option value="flux-schnell">Flux Schnell (Fastest)</option>
                                        <option value="flux-dev">Flux Dev (High Quality)</option>
                                        <option value="flux-pro">Flux Pro (Realistic)</option>
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 mb-1">HuggingFace Token</label>
                                    <input
                                        type="password"
                                        value={apiKey}
                                        onChange={(e) => setApiKey(e.target.value)}
                                        placeholder="hf_..."
                                        className="w-full p-2.5 bg-white dark:bg-[#1C1E21] border border-gray-200 dark:border-[#3b4354] rounded-lg text-sm font-mono focus:ring-2 focus:ring-pink-500 outline-none"
                                    />
                                </div>
                            </>
                        )}

                        {provider === 'DallE3' && (
                            <div>
                                <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 mb-1">OpenAI API Key</label>
                                <input
                                    type="password"
                                    value={apiKey}
                                    onChange={(e) => setApiKey(e.target.value)}
                                    placeholder="sk-..."
                                    className="w-full p-2.5 bg-white dark:bg-[#1C1E21] border border-gray-200 dark:border-[#3b4354] rounded-lg text-sm font-mono focus:ring-2 focus:ring-pink-500 outline-none"
                                />
                            </div>
                        )}

                        {provider === 'ComfyUI' && (
                            <div>
                                <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 mb-1">Server URL</label>
                                <div className="flex gap-2">
                                    <input
                                        type="text"
                                        value={workerUrl}
                                        onChange={(e) => setWorkerUrl(e.target.value)}
                                        placeholder="http://127.0.0.1:8188"
                                        className="flex-1 p-2.5 bg-white dark:bg-[#1C1E21] border border-gray-200 dark:border-[#3b4354] rounded-lg text-sm font-mono focus:ring-2 focus:ring-pink-500 outline-none"
                                    />
                                    <button className="p-2.5 bg-pink-100 text-pink-600 rounded-lg dark:bg-pink-900/30 dark:text-pink-400 hover:bg-pink-200 transition-colors">
                                        <RefreshCw size={18} />
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>

                </div>

                {/* Footer */}
                <div className="p-6 border-t border-gray-50 dark:border-[#3b4354] bg-white dark:bg-[#1C1E21] flex gap-3">
                    <button
                        onClick={onClose}
                        className="flex-1 py-3 text-gray-600 dark:text-gray-400 font-bold hover:bg-gray-100 dark:hover:bg-[#3A3B3C] rounded-xl transition-all"
                    >
                        Cancel
                    </button>
                    <button
                        onClick={handleSave}
                        className="flex-[2] py-3 bg-pink-600 hover:bg-pink-700 text-white font-bold rounded-xl shadow-lg shadow-pink-200 dark:shadow-none transition-all active:scale-[0.98] flex items-center justify-center gap-2"
                    >
                        <Save size={18} />
                        Save Configuration
                    </button>
                </div>

            </div>
        </div>
    );
};

export default ImageConfigModal;
