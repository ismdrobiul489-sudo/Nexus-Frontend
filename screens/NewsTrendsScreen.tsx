import React, { useState, useCallback } from 'react';
import { RefreshCw, PenTool, ExternalLink, Clock, TrendingUp, Globe } from 'lucide-react';
// import { fetchBingNewsTrends, BingNewsArticle } from '../services/bingNewsService'; // REMOVED

// Stub Types
interface BingNewsArticle {
    name: string;
    url: string;
    description: string;
    datePublished: string;
    image?: { thumbnail: { contentUrl: string } };
    provider?: { name: string }[];
}

interface NewsTrendsScreenProps {
    onSelectForGeneration: (text: string, sourceUrl: string) => void;
}

const NewsTrendsScreen: React.FC<NewsTrendsScreenProps> = ({ onSelectForGeneration }) => {
    const [articles, setArticles] = useState<BingNewsArticle[]>([]);
    const [loading, setLoading] = useState(false);
    const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
    const [error, setError] = useState<string | null>(null);

    const handleFetchTrends = useCallback(async () => {
        setLoading(true);
        setError(null);

        try {
            // Stubbed for Thin Client Cleanup
            // const trends = await fetchBingNewsTrends();
            console.warn("Bing News Client Service removed. Implement /api/news in backend.");
            await new Promise(r => setTimeout(r, 1000)); // Simulate loading

            const trends: BingNewsArticle[] = []; // Empty for now

            setArticles(trends);
            setLastUpdated(new Date());
            if (trends.length === 0) setError("News Service is moving to Backend. Please configure RSS Feeds for now.");

        } catch (err) {
            console.error('Failed to fetch Bing News trends:', err);
            setError('Failed to load news trends.');
        } finally {
            setLoading(false);
        }
    }, []);

    // ... (Rest of component remains mostly same, just renders empty state)

    const handleGeneratePost = (article: BingNewsArticle) => {
        const contentSeed = `${article.name}\n\n${article.description}`;
        onSelectForGeneration(contentSeed, article.url);
    };

    const formatDate = (dateString: string) => {
        if (!dateString) return '';
        try {
            const date = new Date(dateString);
            const now = new Date();
            const diffMs = now.getTime() - date.getTime();
            const diffMins = Math.floor(diffMs / 60000);
            if (diffMins < 60) return `${diffMins}m ago`;
            return date.toLocaleDateString();
        } catch { return 'Recently'; }
    };

    return (
        <div className="p-4 pb-24 max-w-md mx-auto bg-gray-50 dark:bg-background-dark min-h-full">
            <div className="flex justify-between items-center mb-6">
                <div>
                    <h2 className="text-2xl font-bold text-gray-800 dark:text-white flex items-center gap-2">
                        <TrendingUp size={28} className="text-blue-600 dark:text-blue-400" />
                        News Trends
                    </h2>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-1 flex items-center gap-1">
                        <Globe size={12} />
                        Moving to Server-Side
                    </p>
                </div>
            </div>

            <div className="flex justify-between items-center mb-4">
                <button
                    onClick={handleFetchTrends}
                    disabled={loading}
                    className={`flex-1 py-2 rounded-lg font-medium flex items-center justify-center gap-2 mr-2 ${loading ? 'bg-gray-200 dark:bg-gray-700 text-gray-500 dark:text-gray-400' : 'bg-blue-600 text-white hover:bg-blue-700'}`}
                >
                    <RefreshCw size={18} className={loading ? "animate-spin" : ""} />
                    {loading ? 'Refreshing...' : 'Refresh Now'}
                </button>
            </div>

            {error && (
                <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 text-yellow-700 dark:text-yellow-300 p-3 rounded-lg mb-4 text-sm">
                    {error}
                </div>
            )}

            <div className="space-y-4">
                {articles.map((article, idx) => (
                    <div key={idx} className="bg-white dark:bg-surface-dark p-4 rounded-lg shadow-sm border border-gray-200 dark:border-border-dark">
                        <h3 className="font-semibold">{article.name}</h3>
                        <button onClick={() => handleGeneratePost(article)}>Generate</button>
                    </div>
                ))}

                {articles.length === 0 && !loading && !error && (
                    <div className="text-center text-gray-400 py-10">
                        <TrendingUp size={48} className="mx-auto mb-3 opacity-30" />
                        <p>No trends found. Please use RSS Feed.</p>
                    </div>
                )}
            </div>
        </div>
    );
};

export default NewsTrendsScreen;

