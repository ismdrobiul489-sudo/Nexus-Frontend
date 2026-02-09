
import React, { useState, useEffect, useRef } from 'react';
import { X, ChevronDown, Eye, EyeOff, Check, Bot, Loader2, AlertCircle } from 'lucide-react';
import { AiConfig, AiProvider } from '../types';
import { validateAndFetchModels as validateGemini } from '../services/geminiService';
import { validateAndFetchModels as validateOpenRouter } from '../services/openRouterService';
import { validateAndFetchModels as validateGroq } from '../services/groqService';

interface AIFormProps {
    visible: boolean;
    onClose: () => void;
    onSave: (config: Partial<AiConfig>) => void;
    initialConfig?: Partial<AiConfig> | null;
}

const STATIC_PROVIDER_MODELS: Record<string, string[]> = {
    OpenAI: ["gpt-4o", "gpt-4-turbo", "gpt-3.5-turbo"],
    Claude: ["claude-3-opus", "claude-3-sonnet", "claude-3-haiku"],
    OpenRouter: ["openrouter/auto", "openai/gpt-4o", "anthropic/claude-3.5-sonnet"], // Fallback
    Groq: ["llama-3.3-70b-versatile", "llama-3.1-8b-instant", "mixtral-8x7b-32768", "openai/gpt-oss-120b"] // Fallback
};

const PROVIDERS: AiProvider[] = ['Gemini', 'OpenAI', 'Claude', 'OpenRouter', 'Groq'];

type ValidationStatus = 'IDLE' | 'LOADING' | 'SUCCESS' | 'FAILED';

const AIConfigModal: React.FC<AIFormProps> = ({ visible, onClose, onSave, initialConfig }) => {
    const [configName, setConfigName] = useState('');
    const [provider, setProvider] = useState<AiProvider>('Gemini');
    const [model, setModel] = useState('');
    const [apiKey, setApiKey] = useState('');

    const [isKeyVisible, setIsKeyVisible] = useState(false);
    const [isModelDropdownOpen, setIsModelDropdownOpen] = useState(false);

    // New State for Dynamic Validation
    const [validationStatus, setValidationStatus] = useState<ValidationStatus>('IDLE');
    const [availableModels, setAvailableModels] = useState<string[]>([]);

    const dropdownRef = useRef<HTMLDivElement>(null);

    const needsValidation = (p: AiProvider) => p === 'Gemini' || p === 'OpenRouter' || p === 'Groq';

    // Initialize form when opening
    useEffect(() => {
        if (visible) {
            if (initialConfig) {
                setConfigName(initialConfig.configName || '');
                setProvider(initialConfig.provider || 'Gemini');
                setApiKey(initialConfig.apiKey || '');

                // If editing an existing config, trigger validation to fetch all models
                if (needsValidation(initialConfig.provider || 'Gemini')) {
                    setModel(initialConfig.model || '');
                    // Set status to IDLE so validation will run with the apiKey
                    setValidationStatus('IDLE');
                    setAvailableModels([]);
                } else {
                    setModel(initialConfig.model || STATIC_PROVIDER_MODELS[initialConfig.provider || 'OpenAI'][0]);
                }
            } else {
                resetForm();
            }
        }
    }, [visible, initialConfig]);

    // Live Validation Effect
    useEffect(() => {
        if (!visible) return;

        // Skip if provider doesn't support live validation
        if (!needsValidation(provider)) {
            setValidationStatus('IDLE');
            return;
        }

        // Skip validation if it matches initial config (avoids re-validating on open)
        if (initialConfig?.apiKey === apiKey && apiKey) return;

        if (!apiKey) {
            setValidationStatus('IDLE');
            setAvailableModels([]);
            setModel('');
            return;
        }

        // Debounce validation
        const timer = setTimeout(async () => {
            setValidationStatus('LOADING');
            try {
                let result = { isValid: false, models: [] as string[] };

                if (provider === 'Gemini') {
                    result = await validateGemini(apiKey);
                } else if (provider === 'OpenRouter') {
                    result = await validateOpenRouter(apiKey);
                } else if (provider === 'Groq') {
                    result = await validateGroq(apiKey);
                }

                if (result.isValid) {
                    setValidationStatus('SUCCESS');
                    setAvailableModels(result.models);
                    // Auto-select first model if none selected or current not in list
                    if (!model || !result.models.includes(model)) {
                        setModel(result.models[0]);
                    }
                } else {
                    setValidationStatus('FAILED');
                    setAvailableModels([]);
                    setModel('');
                }
            } catch (error) {
                setValidationStatus('FAILED');
            }
        }, 800);

        return () => clearTimeout(timer);
    }, [apiKey, provider, visible]);

    // Reset logic
    const resetForm = () => {
        setConfigName('');
        setProvider('Gemini');
        setModel('');
        setApiKey('');
        setIsKeyVisible(false);
        setValidationStatus('IDLE');
        setAvailableModels([]);
    };

    const handleProviderChange = (newProvider: AiProvider) => {
        setProvider(newProvider);
        setIsModelDropdownOpen(false);

        if (needsValidation(newProvider)) {
            // Reset dynamic state when switching to a provider that needs validation
            setModel('');
            setAvailableModels([]);
            setValidationStatus(apiKey ? 'LOADING' : 'IDLE'); // Will trigger effect if key exists
            if (apiKey) {
                // Re-trigger validation manually if key exists
                setApiKey(prev => prev);
            }
        } else {
            // Use static lists for others
            setModel(STATIC_PROVIDER_MODELS[newProvider][0]);
            setValidationStatus('IDLE');
        }
    };

    const handleSave = () => {
        if (!configName || !apiKey || !model) return;
        if (needsValidation(provider) && validationStatus !== 'SUCCESS') return;

        onSave({
            configName,
            provider,
            model,
            apiKey
        });
    };

    // Close dropdown when clicking outside
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
                setIsModelDropdownOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    // UI Helpers
    const getBorderColor = () => {
        if (!needsValidation(provider)) return 'bg-gray-50 border-gray-200 focus:ring-blue-500';
        switch (validationStatus) {
            case 'SUCCESS': return 'bg-green-50/50 border-green-500 focus:ring-green-500';
            case 'FAILED': return 'bg-red-50/50 border-red-500 focus:ring-red-500';
            case 'LOADING': return 'bg-gray-50 border-blue-300 focus:ring-blue-500';
            default: return 'bg-gray-50 border-gray-200 focus:ring-blue-500';
        }
    };

    const getStatusIcon = () => {
        if (!needsValidation(provider)) return null;
        switch (validationStatus) {
            case 'LOADING': return <Loader2 size={18} className="text-blue-500 animate-spin" />;
            case 'SUCCESS': return <Check size={18} className="text-green-600" />;
            case 'FAILED': return <X size={18} className="text-red-500" />;
            default: return null;
        }
    };

    const getPlaceholder = () => {
        if (provider === 'Gemini') return "Paste key containing 'VALID-KEY'...";
        if (provider === 'OpenRouter') return "sk-or-...";
        if (provider === 'Groq') return "gsk_...";
        return "sk-...";
    };

    if (!visible) return null;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
            <div className="bg-white w-full max-w-md rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">

                <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center bg-white">
                    <h2 className="text-xl font-bold text-gray-900">
                        {initialConfig?.id ? 'Edit Configuration' : 'New Configuration'}
                    </h2>
                    <button onClick={onClose} className="p-2 rounded-full hover:bg-gray-100 text-gray-500 transition-colors">
                        <X size={20} />
                    </button>
                </div>

                <div className="p-6 overflow-y-auto space-y-6">

                    {/* A. Identity */}
                    <div className="space-y-2">
                        <label className="text-xs font-bold text-gray-500 uppercase tracking-wider block">Configuration Name</label>
                        <input
                            type="text"
                            value={configName}
                            onChange={(e) => setConfigName(e.target.value)}
                            placeholder="e.g., Tech News Bot"
                            className="w-full p-3.5 bg-gray-50 border border-gray-200 rounded-xl text-gray-900 placeholder-gray-400 focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                        />
                    </div>

                    {/* B. Provider */}
                    <div className="space-y-2">
                        <label className="text-xs font-bold text-gray-500 uppercase tracking-wider block">Select Provider</label>
                        <div className="flex flex-wrap gap-2">
                            {PROVIDERS.map((p) => {
                                const isSelected = provider === p;
                                return (
                                    <button
                                        key={p}
                                        onClick={() => handleProviderChange(p)}
                                        className={`flex-1 min-w-[30%] py-2.5 px-2 rounded-xl text-sm font-medium transition-all duration-200 border ${isSelected
                                            ? 'bg-blue-50 border-blue-200 text-blue-700 shadow-sm'
                                            : 'bg-white border-gray-200 text-gray-600 hover:bg-gray-50'
                                            }`}
                                    >
                                        {p}
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    {/* C. API Key (Refactored for Live Validation) */}
                    <div className="space-y-2">
                        <div className="flex justify-between">
                            <label className="text-xs font-bold text-gray-500 uppercase tracking-wider block">API Secret Key</label>
                            {needsValidation(provider) && validationStatus === 'FAILED' && (
                                <span className="text-xs text-red-500 font-medium flex items-center gap-1">
                                    <AlertCircle size={12} /> Invalid Key
                                </span>
                            )}
                        </div>
                        <div className="relative">
                            <input
                                type={isKeyVisible ? "text" : "password"}
                                value={apiKey}
                                onChange={(e) => setApiKey(e.target.value)}
                                placeholder={getPlaceholder()}
                                className={`w-full p-3.5 pr-20 border rounded-xl text-gray-900 font-mono text-sm focus:ring-2 outline-none transition-all ${getBorderColor()}`}
                            />

                            <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-2">
                                {getStatusIcon()}
                                <div className="w-px h-4 bg-gray-300 mx-1"></div>
                                <button
                                    onClick={() => setIsKeyVisible(!isKeyVisible)}
                                    className="text-gray-400 hover:text-gray-600 rounded-md"
                                >
                                    {isKeyVisible ? <EyeOff size={18} /> : <Eye size={18} />}
                                </button>
                            </div>
                        </div>
                    </div>

                    {/* D. Model Selection (Dynamic) */}
                    <div className="space-y-2 relative" ref={dropdownRef}>
                        <label className="text-xs font-bold text-gray-500 uppercase tracking-wider block">Select Model</label>

                        {needsValidation(provider) && validationStatus !== 'SUCCESS' ? (
                            // Disabled State for providers requiring validation
                            <div className="w-full p-3.5 bg-gray-100 border border-gray-200 rounded-xl text-gray-400 text-sm flex items-center justify-between cursor-not-allowed">
                                <span>{validationStatus === 'LOADING' ? 'Fetching models...' : 'Enter valid API Key first'}</span>
                                <ChevronDown size={20} className="text-gray-300" />
                            </div>
                        ) : (
                            // Active Dropdown
                            <>
                                <button
                                    onClick={() => setIsModelDropdownOpen(!isModelDropdownOpen)}
                                    className="w-full p-3.5 bg-gray-50 border border-gray-200 rounded-xl flex items-center justify-between hover:bg-gray-100 transition-colors group text-left focus:ring-2 focus:ring-blue-500 outline-none"
                                >
                                    <span className="text-gray-900 font-medium">{model || 'Select a model...'}</span>
                                    <ChevronDown
                                        size={20}
                                        className={`text-gray-400 transition-transform duration-200 ${isModelDropdownOpen ? 'rotate-180' : ''}`}
                                    />
                                </button>

                                {isModelDropdownOpen && (
                                    <div className="absolute top-[105%] left-0 right-0 bg-white rounded-xl shadow-xl border border-gray-100 z-10 py-1 max-h-48 overflow-y-auto">
                                        {(needsValidation(provider) ? availableModels : STATIC_PROVIDER_MODELS[provider] || []).map((m) => (
                                            <button
                                                key={m}
                                                onClick={() => {
                                                    setModel(m);
                                                    setIsModelDropdownOpen(false);
                                                }}
                                                className="w-full text-left px-4 py-3 hover:bg-blue-50 flex items-center justify-between text-sm transition-colors"
                                            >
                                                <span className={model === m ? 'text-blue-700 font-medium' : 'text-gray-700'}>
                                                    {m}
                                                </span>
                                                {model === m && <Check size={16} className="text-blue-600" />}
                                            </button>
                                        ))}
                                    </div>
                                )}
                            </>
                        )}
                    </div>

                </div>

                <div className="p-6 pt-2 border-t border-gray-50 bg-white flex gap-3">
                    <button
                        onClick={onClose}
                        className="flex-1 py-3.5 text-gray-600 font-semibold rounded-xl hover:bg-gray-50 transition-colors"
                    >
                        Cancel
                    </button>
                    <button
                        onClick={handleSave}
                        disabled={!configName || !apiKey || !model || (needsValidation(provider) && validationStatus !== 'SUCCESS')}
                        className="flex-[2] py-3.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold rounded-xl shadow-lg shadow-blue-200 transition-all active:scale-[0.98]"
                    >
                        Save Configuration
                    </button>
                </div>

            </div>
        </div>
    );
};

export default AIConfigModal;
