import React, { useState, useEffect } from 'react';
import {
    BarChart3, TrendingUp, Users, Eye, Loader2, RefreshCw,
    Facebook, Youtube, Twitter, Globe, Activity, Search,
    ThumbsUp, AlertCircle, Hash
} from 'lucide-react';
import { ncakitService } from '../services/ncakitService';
import { storageService } from '../services/storageService';
import { SocialPlatform } from '../types';

type AnalyticsTab = 'social' | 'trends';
type TrendSource = 'nca' | 'google';

const AnalyticsScreen: React.FC = () => {
    const [activeTab, setActiveTab] = useState<AnalyticsTab>('trends');
    const [trendSource, setTrendSource] = useState<TrendSource>('google');

    // --- Social Media Analytics State ---
    const [socialAccounts, setSocialAccounts] = useState<any[]>([]);

    // --- NCA Trends State ---
    const [trendCountry, setTrendCountry] = useState('united_states');
    const [trendLimit, setTrendLimit] = useState(20);
    const [ncaTrends, setNcaTrends] = useState<any[]>([]);
    const [isNcaLoading, setIsNcaLoading] = useState(false);
    const [ncaError, setNcaError] = useState<string | null>(null);

    // --- Google Suggest State (FREE API - No Auth!) ---
    const [keywordInput, setKeywordInput] = useState('');
    const [suggestResults, setSuggestResults] = useState<any[]>([]);
    const [displayResults, setDisplayResults] = useState<any[]>([]); // For filtered/sorted display
    const [isSuggestLoading, setIsSuggestLoading] = useState(false);
    const [suggestError, setSuggestError] = useState<string | null>(null);
    const [sortMode, setSortMode] = useState<'all' | 'vol' | 'comp' | 'diff'>('all');

    // Load settings
    useEffect(() => {
        const settings = storageService.getSettings();
        setSocialAccounts(settings.socialMediaAccounts || []);
    }, []);

    // NCA Kit Handler
    const handleNcaTrendsFetch = async () => {
        setIsNcaLoading(true);
        setNcaError(null);
        try {
            const result = await ncakitService.getTrendingNow({
                country: trendCountry,
                limit: trendLimit
            });
            setNcaTrends(result.trends || []);
        } catch (err: any) {
            setNcaError(err.message);
        } finally {
            setIsNcaLoading(false);
        }
    };

    // Google Suggest API - JSONP based (FREE, No Auth!)
    const fetchGoogleSuggestions = (query: string): Promise<any[]> => {
        return new Promise((resolve) => {
            const callbackName = 'cb_' + Math.round(100000 * Math.random());

            (window as any)[callbackName] = (data: any) => {
                delete (window as any)[callbackName];
                document.body.removeChild(script);
                resolve(data[1] || []);
            };

            const script = document.createElement('script');
            script.src = `https://suggestqueries.google.com/complete/search?client=youtube&ds=yt&q=${encodeURIComponent(query)}&callback=${callbackName}`;
            script.onerror = () => {
                delete (window as any)[callbackName];
                document.body.removeChild(script);
                resolve([]);
            };
            document.body.appendChild(script);
        });
    };

    const handleGoogleSuggestFetch = async (directKeyword?: string) => {
        const searchTerm = directKeyword || keywordInput;
        if (!searchTerm.trim()) {
            setSuggestError('Please enter a keyword.');
            return;
        }
        if (directKeyword) setKeywordInput(directKeyword);
        setIsSuggestLoading(true);
        setSuggestError(null);
        try {
            // Fetch from multiple queries for more results
            const queries = [searchTerm, searchTerm + ' ', searchTerm + ' a'];
            const results = await Promise.all(queries.map(q => fetchGoogleSuggestions(q)));

            // Flatten and process
            const uniqueMap = new Map<string, any>();
            let rank = 1;
            results.flat().forEach((tag: any) => {
                let item;
                if (Array.isArray(tag)) {
                    const text = String(tag[0]).trim();
                    const comp = tag[1] !== undefined ? tag[1] : 0;
                    let vol = 0;
                    let diff = 0;

                    if (typeof tag[2] === 'number') vol = tag[2];
                    if (Array.isArray(tag[2])) {
                        vol = tag[2][0] || 0;
                        diff = tag[2][1] || 0;
                    }

                    item = { rank, text, comp, vol, diff };
                } else {
                    item = { rank, text: String(tag).trim(), comp: 0, vol: 0, diff: 0 };
                }

                if (item.text && !uniqueMap.has(item.text)) {
                    uniqueMap.set(item.text, item);
                    rank++;
                }
            });

            const processed = Array.from(uniqueMap.values()).slice(0, 20);
            // Store original index for "All" restoration
            processed.forEach((t, i) => t.originalIndex = i);
            setSuggestResults(processed);
            setDisplayResults(processed);
            setSortMode('all');
        } catch (err: any) {
            setSuggestError(err.message || 'Failed to fetch suggestions');
        } finally {
            setIsSuggestLoading(false);
        }
    };

    // Sort/Filter Results
    const sortResults = (mode: 'all' | 'vol' | 'comp' | 'diff') => {
        setSortMode(mode);
        const sorted = [...suggestResults];

        if (mode === 'all') {
            sorted.sort((a, b) => a.originalIndex - b.originalIndex);
        } else if (mode === 'vol') {
            // High volume first
            sorted.sort((a, b) => (b.vol || 0) - (a.vol || 0));
        } else if (mode === 'comp') {
            // Low competition first (better)
            sorted.sort((a, b) => (a.comp || 0) - (b.comp || 0));
        } else if (mode === 'diff') {
            // Low difficulty first (easier)
            sorted.sort((a, b) => (a.diff || 0) - (b.diff || 0));
        }

        setDisplayResults(sorted);
    };

    const getPlatformIcon = (platform: SocialPlatform) => {
        switch (platform) {
            case SocialPlatform.FACEBOOK: return <Facebook className="text-blue-600" size={20} />;
            case SocialPlatform.YOUTUBE: return <Youtube className="text-red-600" size={20} />;
            case SocialPlatform.X: return <Twitter className="text-sky-500" size={20} />;
            default: return <Globe className="text-gray-500" size={20} />;
        }
    };

    return (
        <div className="p-4 safe-area-bottom pb-24 h-full overflow-y-auto">
            <h1 className="text-xl font-bold mb-3 text-gray-800 dark:text-white flex items-center gap-2">
                <BarChart3 className="w-6 h-6 text-blue-600" />
                Analytics
            </h1>

            {/* Tab Selector */}
            <div className="flex gap-2 p-1 bg-gray-100 dark:bg-gray-800 rounded-xl mb-4">
                <button
                    onClick={() => setActiveTab('social')}
                    className={`flex-1 py-2 rounded-lg font-medium text-xs transition-all flex items-center justify-center gap-1 ${activeTab === 'social'
                        ? 'bg-white dark:bg-gray-700 shadow-sm text-blue-600 dark:text-blue-400'
                        : 'text-gray-500 hover:text-gray-700'
                        }`}
                >
                    <Activity size={14} />
                    Social Analytics
                </button>
                <button
                    onClick={() => setActiveTab('trends')}
                    className={`flex-1 py-2 rounded-lg font-medium text-xs transition-all flex items-center justify-center gap-1 ${activeTab === 'trends'
                        ? 'bg-white dark:bg-gray-700 shadow-sm text-purple-600 dark:text-purple-400'
                        : 'text-gray-500 hover:text-gray-700'
                        }`}
                >
                    <TrendingUp size={14} />
                    Trend Analysis
                </button>
            </div>

            {/* ============ SOCIAL MEDIA ANALYTICS TAB ============ */}
            {activeTab === 'social' && (
                <div className="space-y-4">
                    <div className="bg-white dark:bg-gray-800 rounded-xl p-4 shadow-sm border border-gray-200 dark:border-gray-700">
                        <h2 className="text-base font-bold text-gray-900 dark:text-white mb-3 flex items-center gap-2">
                            <Activity className="text-blue-600" size={18} />
                            Connected Accounts
                        </h2>

                        {socialAccounts.length === 0 ? (
                            <div className="text-center py-6 text-gray-500">
                                <Globe size={32} className="mx-auto mb-2 opacity-30" />
                                <p className="text-xs">No accounts connected yet.</p>
                                <p className="text-[10px] mt-1">Go to Settings → Social Accounts to add accounts.</p>
                            </div>
                        ) : (
                            <div className="space-y-3">
                                {socialAccounts.map((account) => (
                                    <div key={account.id} className="p-3 bg-gray-50 dark:bg-gray-900 rounded-lg border border-gray-100 dark:border-gray-700">
                                        <div className="flex items-center gap-2 mb-2">
                                            {getPlatformIcon(account.platform)}
                                            <div>
                                                <h3 className="font-medium text-sm text-gray-900 dark:text-white">{account.accountName}</h3>
                                                <span className="text-[10px] text-gray-500">{account.platform}</span>
                                            </div>
                                        </div>

                                        <div className="grid grid-cols-3 gap-2 text-center">
                                            <div className="p-2 bg-white dark:bg-gray-800 rounded-lg">
                                                <Eye size={10} className="mx-auto text-gray-500 mb-0.5" />
                                                <p className="text-xs font-bold text-gray-900 dark:text-white">--</p>
                                                <span className="text-[9px] text-gray-400">Views</span>
                                            </div>
                                            <div className="p-2 bg-white dark:bg-gray-800 rounded-lg">
                                                <ThumbsUp size={10} className="mx-auto text-gray-500 mb-0.5" />
                                                <p className="text-xs font-bold text-gray-900 dark:text-white">--</p>
                                                <span className="text-[9px] text-gray-400">Likes</span>
                                            </div>
                                            <div className="p-2 bg-white dark:bg-gray-800 rounded-lg">
                                                <Users size={10} className="mx-auto text-gray-500 mb-0.5" />
                                                <p className="text-xs font-bold text-gray-900 dark:text-white">--</p>
                                                <span className="text-[9px] text-gray-400">Followers</span>
                                            </div>
                                        </div>

                                        <div className="mt-2 p-1.5 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg">
                                            <p className="text-[10px] text-yellow-700 dark:text-yellow-300 flex items-center gap-1 justify-center">
                                                <AlertCircle size={10} />
                                                Analytics coming soon!
                                            </p>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            )}

            {/* ============ TREND ANALYSIS TAB ============ */}
            {activeTab === 'trends' && (
                <div className="space-y-4">
                    {/* Trend Source Selector */}
                    <div className="bg-white dark:bg-gray-800 rounded-xl p-3 shadow-sm border border-gray-200 dark:border-gray-700">
                        <label className="block text-xs font-medium mb-2 text-gray-700 dark:text-gray-300">Trend Source</label>
                        <div className="flex gap-2">
                            <button
                                onClick={() => setTrendSource('google')}
                                className={`flex-1 py-1.5 rounded-lg font-medium text-xs border transition-all ${trendSource === 'google'
                                    ? 'bg-blue-600 text-white border-blue-600'
                                    : 'bg-gray-50 dark:bg-gray-900 text-gray-600 dark:text-gray-300 border-gray-200 dark:border-gray-700'
                                    }`}
                            >
                                🔍 Google Suggest (FREE)
                            </button>
                            <button
                                onClick={() => setTrendSource('nca')}
                                className={`flex-1 py-1.5 rounded-lg font-medium text-xs border transition-all ${trendSource === 'nca'
                                    ? 'bg-purple-600 text-white border-purple-600'
                                    : 'bg-gray-50 dark:bg-gray-900 text-gray-600 dark:text-gray-300 border-gray-200 dark:border-gray-700'
                                    }`}
                            >
                                🔥 NCA Kit Trends
                            </button>
                        </div>
                    </div>

                    {/* ===== GOOGLE SUGGEST SECTION ===== */}
                    {trendSource === 'google' && (
                        <div className="bg-white dark:bg-gray-800 rounded-xl p-4 shadow-sm border border-gray-200 dark:border-gray-700">
                            <div className="flex items-center gap-2 mb-3">
                                <Hash className="text-blue-600" size={18} />
                                <h2 className="text-base font-bold text-gray-900 dark:text-white">Keyword Research</h2>
                                <span className="ml-auto text-[10px] bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 px-1.5 py-0.5 rounded-full">FREE • No API Key</span>
                            </div>

                            <div className="space-y-3">
                                {/* Category Preset Buttons */}
                                <div>
                                    <label className="block text-xs font-medium mb-1.5 text-gray-700 dark:text-gray-300">🏷️ Quick Categories</label>
                                    <div className="flex gap-1.5 flex-wrap">
                                        {[
                                            { label: '🎬 Entertainment', keyword: 'entertainment' },
                                            { label: '😂 Funny', keyword: 'funny videos' },
                                            { label: '💼 Business', keyword: 'business' },
                                            { label: '📰 News', keyword: 'news today' },
                                            { label: '🎮 Gaming', keyword: 'gaming' },
                                            { label: '💻 Tech', keyword: 'technology' },
                                            { label: '🍳 Food', keyword: 'cooking recipes' },
                                            { label: '💪 Fitness', keyword: 'workout' },
                                            { label: '🎵 Music', keyword: 'music' },
                                            { label: '📚 Education', keyword: 'tutorial' },
                                        ].map((cat) => (
                                            <button
                                                key={cat.keyword}
                                                onClick={() => handleGoogleSuggestFetch(cat.keyword)}
                                                className="px-2.5 py-1 rounded-full text-[10px] font-medium bg-gradient-to-r from-gray-100 to-gray-50 dark:from-gray-800 dark:to-gray-900 border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300 hover:border-blue-400 hover:text-blue-600 transition-all"
                                            >
                                                {cat.label}
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-xs font-medium mb-1.5 text-gray-700 dark:text-gray-300">Enter Seed Keyword</label>
                                    <input
                                        type="text"
                                        value={keywordInput}
                                        onChange={(e) => setKeywordInput(e.target.value)}
                                        onKeyPress={(e) => e.key === 'Enter' && handleGoogleSuggestFetch()}
                                        placeholder="e.g. funny cat videos, python tutorial..."
                                        className="w-full p-2.5 border border-gray-200 dark:border-gray-700 rounded-lg bg-gray-50 dark:bg-gray-900 text-gray-900 dark:text-white text-sm"
                                    />
                                </div>

                                <button
                                    onClick={() => handleGoogleSuggestFetch()}
                                    disabled={isSuggestLoading}
                                    className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-300 text-white rounded-lg font-medium flex items-center justify-center gap-2 text-sm"
                                >
                                    {isSuggestLoading ? <Loader2 size={16} className="animate-spin" /> : <Search size={16} />}
                                    {isSuggestLoading ? 'Searching...' : 'Get Related Keywords'}
                                </button>

                                {suggestError && (
                                    <div className="p-2 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg text-red-700 dark:text-red-300 text-xs">
                                        {suggestError}
                                    </div>
                                )}

                                {suggestResults.length > 0 && (
                                    <div className="space-y-2 mt-3">
                                        {/* Filter Buttons */}
                                        <div className="flex gap-1.5 flex-wrap">
                                            <button
                                                onClick={() => sortResults('all')}
                                                className={`px-2 py-1 rounded-full text-[10px] font-medium border transition-all ${sortMode === 'all'
                                                    ? 'bg-blue-600 text-white border-blue-600'
                                                    : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 border-gray-200 dark:border-gray-700'
                                                    }`}
                                            >
                                                All
                                            </button>
                                            <button
                                                onClick={() => sortResults('vol')}
                                                className={`px-2 py-1 rounded-full text-[10px] font-medium border transition-all ${sortMode === 'vol'
                                                    ? 'bg-green-600 text-white border-green-600'
                                                    : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 border-gray-200 dark:border-gray-700'
                                                    }`}
                                            >
                                                📈 Vol
                                            </button>
                                            <button
                                                onClick={() => sortResults('comp')}
                                                className={`px-2 py-1 rounded-full text-[10px] font-medium border transition-all ${sortMode === 'comp'
                                                    ? 'bg-yellow-600 text-white border-yellow-600'
                                                    : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 border-gray-200 dark:border-gray-700'
                                                    }`}
                                            >
                                                ⚔️ Low Comp
                                            </button>
                                            <button
                                                onClick={() => sortResults('diff')}
                                                className={`px-2 py-1 rounded-full text-[10px] font-medium border transition-all ${sortMode === 'diff'
                                                    ? 'bg-purple-600 text-white border-purple-600'
                                                    : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 border-gray-200 dark:border-gray-700'
                                                    }`}
                                            >
                                                ⚡ Easy
                                            </button>
                                        </div>

                                        {/* Results Header */}
                                        <div className="flex justify-between text-[10px] text-gray-500 px-2 pt-1 border-t border-gray-200 dark:border-gray-700">
                                            <span>Keyword</span>
                                            <div className="flex gap-2">
                                                <span className="w-8 text-center">Comp</span>
                                                <span className="w-8 text-center">Vol</span>
                                                <span className="w-8 text-center">Diff</span>
                                            </div>
                                        </div>

                                        {/* Results List */}
                                        {displayResults.map((item, i) => (
                                            <div key={i} className="p-2 bg-gray-50 dark:bg-gray-900 rounded-lg border border-gray-100 dark:border-gray-700 flex justify-between items-center hover:bg-gray-100 dark:hover:bg-gray-800 cursor-pointer transition-colors"
                                                onClick={() => navigator.clipboard.writeText(item.text)}
                                            >
                                                <div className="flex items-center gap-2">
                                                    <div className="w-5 h-5 rounded-full bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center text-blue-600 dark:text-blue-400 font-bold text-[10px]">
                                                        {i + 1}
                                                    </div>
                                                    <span className="font-medium text-xs text-gray-900 dark:text-white truncate max-w-[120px]">{item.text}</span>
                                                    {item.vol >= 650 && <span className="text-[10px]">🔥</span>}
                                                </div>
                                                <div className="flex gap-1 text-[10px]">
                                                    <span className="w-8 text-center bg-gray-100 dark:bg-gray-800 px-1 py-0.5 rounded">{item.comp}</span>
                                                    <span className="w-8 text-center bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 px-1 py-0.5 rounded">{item.vol}</span>
                                                    <span className="w-8 text-center bg-yellow-100 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-400 px-1 py-0.5 rounded">{item.diff}</span>
                                                </div>
                                            </div>
                                        ))}
                                        <p className="text-[10px] text-center text-gray-400 mt-1">Click to copy</p>
                                    </div>

                                )}
                            </div>
                        </div>
                    )}

                    {/* ===== NCA KIT SECTION ===== */}
                    {trendSource === 'nca' && (
                        <div className="bg-white dark:bg-gray-800 rounded-xl p-4 shadow-sm border border-gray-200 dark:border-gray-700">
                            <div className="flex items-center gap-2 mb-3">
                                <TrendingUp className="text-purple-600" size={18} />
                                <h2 className="text-base font-bold text-gray-900 dark:text-white">Trending Topics</h2>
                            </div>

                            <div className="space-y-3">
                                <div className="grid grid-cols-2 gap-3">
                                    <div>
                                        <label className="block text-xs font-medium mb-1.5 text-gray-700 dark:text-gray-300">Country</label>
                                        <select
                                            value={trendCountry}
                                            onChange={(e) => setTrendCountry(e.target.value)}
                                            className="w-full p-2.5 border border-gray-200 dark:border-gray-700 rounded-lg bg-gray-50 dark:bg-gray-900 text-gray-900 dark:text-white text-sm"
                                        >
                                            <option value="united_states">🇺🇸 USA</option>
                                            <option value="bangladesh">🇧🇩 BD</option>
                                            <option value="india">🇮🇳 India</option>
                                            <option value="united_kingdom">🇬🇧 UK</option>
                                        </select>
                                    </div>
                                    <div>
                                        <label className="block text-xs font-medium mb-1.5 text-gray-700 dark:text-gray-300">Limit</label>
                                        <select
                                            value={trendLimit}
                                            onChange={(e) => setTrendLimit(Number(e.target.value))}
                                            className="w-full p-2.5 border border-gray-200 dark:border-gray-700 rounded-lg bg-gray-50 dark:bg-gray-900 text-gray-900 dark:text-white text-sm"
                                        >
                                            <option value={10}>10</option>
                                            <option value={20}>20</option>
                                            <option value={30}>30</option>
                                        </select>
                                    </div>
                                </div>

                                <button
                                    onClick={handleNcaTrendsFetch}
                                    disabled={isNcaLoading}
                                    className="w-full py-2.5 bg-purple-600 hover:bg-purple-700 disabled:bg-gray-300 text-white rounded-lg font-medium flex items-center justify-center gap-2 text-sm"
                                >
                                    {isNcaLoading ? <Loader2 size={16} className="animate-spin" /> : <RefreshCw size={16} />}
                                    {isNcaLoading ? 'Fetching...' : 'Get Trending Now'}
                                </button>

                                {ncaError && (
                                    <div className="p-2 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg text-red-700 dark:text-red-300 text-xs">
                                        {ncaError}
                                    </div>
                                )}

                                {ncaTrends.length > 0 && (
                                    <div className="space-y-2 mt-3">
                                        {ncaTrends.map((trend, i) => (
                                            <div key={i} className="p-2 bg-gray-50 dark:bg-gray-900 rounded-lg border border-gray-100 dark:border-gray-700 flex justify-between items-center">
                                                <div className="flex items-center gap-2">
                                                    <div className="w-6 h-6 rounded-full bg-purple-100 dark:bg-purple-900/30 flex items-center justify-center text-purple-600 dark:text-purple-400 font-bold text-xs">
                                                        #{trend.rank}
                                                    </div>
                                                    <span className="font-medium text-xs text-gray-900 dark:text-white truncate max-w-[150px]">{trend.topic}</span>
                                                </div>
                                                <span className="text-[10px] text-gray-500 bg-white dark:bg-gray-800 px-1.5 py-0.5 rounded-md border border-gray-100 dark:border-gray-700">
                                                    {trend.traffic}
                                                </span>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
};

export default AnalyticsScreen;
