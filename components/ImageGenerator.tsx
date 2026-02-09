import React, { useState, useEffect } from 'react';
import { RefreshCw, Download, Share2, Wand2, ArrowRight, Loader2, Image as ImageIcon, Cpu } from 'lucide-react';
import { ImageGenConfig, ImageProvider, CLOUDFLARE_MODELS } from '../types';
import { logger } from '../services/logger';
import { manualService } from '../services/manualService';

interface ImageGeneratorProps {
    config?: ImageGenConfig;
    // Fallbacks for older usage
    workerUrl?: string;
    apiKey?: string;
    provider?: ImageProvider;
    model?: string;
    onSuccess?: (url: string, prompt: string) => void;
}

const ImageGenerator: React.FC<ImageGeneratorProps> = ({ config, workerUrl, apiKey, provider, model, onSuccess }) => {
    const [prompt, setPrompt] = useState('');
    const [isGenerating, setIsGenerating] = useState(false);
    const [generatedImage, setGeneratedImage] = useState<string | null>(null);
    const [generationTime, setGenerationTime] = useState<number | null>(null);
    const [selectedModel, setSelectedModel] = useState(config?.model || model || '');

    // Sync selectedModel if config changes
    useEffect(() => {
        if (config?.model) setSelectedModel(config.model);
        else if (model) setSelectedModel(model);
    }, [config, model]);

    const handleGenerate = async () => {
        if (!prompt || isGenerating) return;

        // Resolve config
        const finalConfig: ImageGenConfig = config || {
            id: 'temp',
            label: 'Temporary',
            provider: provider || 'Cloudflare',
            apiKey: apiKey || '',
            workerUrl: workerUrl || '',
            model: selectedModel || ''
        };

        const requestConfig = { ...finalConfig, model: selectedModel };

        setIsGenerating(true);
        const startTime = Date.now();
        setGenerationTime(null);

        try {
            logger.log("info", `Generating image with ${requestConfig.provider} (${requestConfig.model}): ${prompt}`);

            // Call Backend via Manual Service
            const imageUrl = await manualService.generateImage(prompt, requestConfig);

            setGeneratedImage(imageUrl);
            setGenerationTime((Date.now() - startTime) / 1000);

            if (onSuccess) {
                onSuccess(imageUrl, prompt);
            }
        } catch (error: any) {
            console.error("Generation Failed", error);
            alert(`Image Generation Failed: ${error.message}`);
        } finally {
            setIsGenerating(false);
        }
    };

    const handleDownload = () => {
        if (generatedImage) {
            const link = document.createElement('a');
            link.href = generatedImage;
            link.download = `ai-gen-${Date.now()}.png`;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
        }
    };

    const currentProvider = config?.provider || provider || 'Cloudflare';

    return (
        <div className="bg-white dark:bg-[#1C1E21] rounded-2xl shadow-xl border border-gray-100 dark:border-[#3b4354] overflow-hidden transition-all hover:shadow-2xl">

            {/* Input Section */}
            <div className="p-5 border-b border-gray-100 dark:border-[#3b4354] bg-gray-50/50 dark:bg-[#101622] space-y-4">

                {/* Model Selection Dropdown (Only for Cloudflare for now) */}
                {currentProvider === 'Cloudflare' && (
                    <div className="flex items-center gap-3 p-3 bg-white dark:bg-[#1C1E21] border border-gray-200 dark:border-[#3b4354] rounded-xl shadow-sm">
                        <Cpu className="text-orange-500" size={18} />
                        <div className="flex-1">
                            <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-0.5">Neural Model</label>
                            <select
                                value={selectedModel}
                                onChange={(e) => setSelectedModel(e.target.value)}
                                className="w-full bg-transparent text-sm font-bold text-gray-700 dark:text-gray-200 outline-none appearance-none"
                            >
                                {Object.entries(CLOUDFLARE_MODELS).map(([id, label]) => (
                                    <option key={id} value={id}>{label}</option>
                                ))}
                            </select>
                        </div>
                    </div>
                )}

                <div className="flex flex-col sm:flex-row gap-3">
                    <div className="relative flex-1">
                        <input
                            type="text"
                            value={prompt}
                            onChange={(e) => setPrompt(e.target.value)}
                            placeholder="Describe the image you want to create..."
                            className="w-full p-4 pr-12 bg-white dark:bg-[#1C1E21] border border-gray-200 dark:border-[#3b4354] rounded-2xl outline-none focus:ring-2 focus:ring-green-500 transition-all text-sm font-medium shadow-sm"
                            onKeyDown={(e) => e.key === 'Enter' && handleGenerate()}
                        />
                        <Wand2 className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                    </div>
                    <button
                        onClick={handleGenerate}
                        disabled={isGenerating || !prompt}
                        className="px-6 py-4 bg-green-600 hover:bg-green-700 text-white rounded-2xl font-bold transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 shadow-lg shadow-green-100 dark:shadow-none active:scale-[0.98]"
                    >
                        {isGenerating ? <Loader2 className="animate-spin" size={20} /> : <Wand2 size={20} />}
                        <span>Generate</span>
                    </button>
                </div>
            </div>

            {/* Canvas Area */}
            <div className="aspect-square w-full bg-[#0B0F17] relative flex items-center justify-center overflow-hidden">
                {/* Background Pattern */}
                <div className="absolute inset-0 opacity-[0.03] pointer-events-none bg-[url('https://www.transparenttextures.com/patterns/carbon-fibre.png')]"></div>

                {!generatedImage && !isGenerating && (
                    <div className="text-center group">
                        <div className="w-20 h-20 bg-gray-800/50 rounded-full flex items-center justify-center mx-auto mb-4 group-hover:scale-110 transition-transform">
                            <ImageIcon size={40} className="text-gray-600" />
                        </div>
                        <p className="text-sm text-gray-500 font-medium">Your masterpiece will appear here</p>
                        <p className="text-[10px] text-gray-600 mt-1 uppercase tracking-widest">Awaiting Prompt</p>
                    </div>
                )}

                {isGenerating && (
                    <div className="text-center">
                        <div className="relative w-24 h-24 mx-auto mb-6">
                            <div className="absolute inset-0 border-4 border-green-500/20 rounded-full"></div>
                            <div className="absolute inset-0 border-4 border-green-500 border-t-transparent rounded-full animate-spin"></div>
                            <div className="absolute inset-0 flex items-center justify-center">
                                <RefreshCw className="text-green-500 animate-pulse" size={32} />
                            </div>
                        </div>
                        <p className="text-green-400 font-mono text-xs uppercase tracking-[0.2em] animate-pulse">Processing Neural Flow...</p>
                        <div className="mt-4 flex gap-1 justify-center">
                            {[1, 2, 3].map(i => (
                                <div key={i} className={`w-1.5 h-1.5 rounded-full bg-green-500/40 animate-bounce delay-${i * 100}`}></div>
                            ))}
                        </div>
                    </div>
                )}

                {generatedImage && !isGenerating && (
                    <div className="relative w-full h-full group animate-in zoom-in duration-300">
                        <img
                            src={generatedImage}
                            alt={prompt}
                            className="w-full h-full object-contain"
                        />

                        {/* Overlay Actions */}
                        <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-all duration-300 flex items-center justify-center gap-6 backdrop-blur-[2px]">
                            <button
                                onClick={handleDownload}
                                className="p-4 bg-white text-gray-900 rounded-2xl hover:scale-110 transition-transform shadow-2xl flex flex-col items-center gap-1"
                                title="Download"
                            >
                                <Download size={24} />
                                <span className="text-[10px] font-bold uppercase">Save</span>
                            </button>
                            <button
                                className="p-4 bg-green-600 text-white rounded-2xl hover:scale-110 transition-transform shadow-2xl flex flex-col items-center gap-1"
                                title="Post to Facebook"
                            >
                                <Share2 size={24} />
                                <span className="text-[10px] font-bold uppercase">Action</span>
                            </button>
                        </div>

                        {/* Info Badge */}
                        {generationTime && (
                            <div className="absolute bottom-6 left-6 bg-black/40 backdrop-blur-md text-white text-[10px] px-3 py-1.5 rounded-full border border-white/10 font-mono">
                                TIME: {generationTime?.toFixed(2)}s
                            </div>
                        )}
                    </div>
                )}
            </div>

            {/* Footer */}
            <div className="p-4 bg-white dark:bg-[#1C1E21] border-t border-gray-100 dark:border-[#3b4354] flex justify-between items-center">
                <div className="flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></div>
                    <span className="text-[10px] font-bold text-gray-500 uppercase tracking-wider">
                        {currentProvider} Ready
                    </span>
                </div>
                {generatedImage && (
                    <div className="text-[10px] font-medium text-gray-400 italic max-w-[200px] truncate">
                        "{prompt}"
                    </div>
                )}
            </div>
        </div>
    );
};

export default ImageGenerator;
