import React, { useState, useEffect, useCallback } from 'react';
import { Plus, ExternalLink, RefreshCw, Trash, PenTool, Check, Zap, Clock, TrendingUp, Globe, Settings } from 'lucide-react';
import { storageService, STORAGE_EVENT } from '../services/storageService';
import { fetchRSS } from '../services/rssService';
import { RSSFeed, RSSItem, GeneratedPost } from '../types';

// --- STUBS for Deleted News Services (Moving to Backend) ---
// Bing News Stub
interface BingNewsArticle {
  name: string;
  url: string;
  image?: { thumbnail?: { contentUrl?: string } };
  description?: string;
  provider?: { name: string }[];
  datePublished: string;
}

const fetchBingNewsTrends = async (): Promise<BingNewsArticle[]> => {
  console.warn("Bing News Client Service removed. Implement /api/news in backend.");
  return [];
};

// NewsAPI Stub
interface NewsArticle {
  title: string;
  description: string;
  url: string;
  source: string;
  publishedAt: string;
  category: string;
  image?: string;
}
type NewsCategory = 'general' | 'business' | 'technology' | 'entertainment' | 'health' | 'science' | 'sports';

// Stub Constants
const NEWS_CATEGORIES: { value: NewsCategory; label: string; emoji: string }[] = [
  { value: 'general', label: 'General', emoji: '🌍' },
  { value: 'technology', label: 'Technology', emoji: '💻' },
  { value: 'business', label: 'Business', emoji: '💼' }
];

const NEWS_COUNTRIES = [
  { code: 'us', name: 'United States' },
  { code: 'gb', name: 'United Kingdom' },
  { code: 'in', name: 'India' }
];

// Stub Functions
const fetchNewsDataIO = async (category: string, country: string, apiKey: string): Promise<NewsArticle[]> => {
  console.warn("NewsData.io Client Service removed. Implement /api/news in backend.");
  return [];
};

const fetchGNews = async (category: string, country: string, apiKey: string): Promise<NewsArticle[]> => {
  console.warn("GNews Client Service removed. Implement /api/news in backend.");
  return [];
};
// ---------------------------------------------------------

interface RSSFeedScreenProps {
  onSelectForGeneration: (text: string, sourceUrl: string) => void;
}

type NewsSource = 'bing' | 'newsdata' | 'gnews';

const RSSFeedScreen: React.FC<RSSFeedScreenProps> = ({ onSelectForGeneration }) => {
  // --- STATE ---
  const [currentCategory, setCurrentCategory] = useState<'RSS' | 'NEWS'>('RSS');

  // RSS State
  const [feeds, setFeeds] = useState<RSSFeed[]>([]);
  const [newFeedUrl, setNewFeedUrl] = useState('');
  const [newFeedName, setNewFeedName] = useState('');
  const [rssArticles, setRssArticles] = useState<RSSItem[]>([]);
  const [postedLinks, setPostedLinks] = useState<Set<string>>(new Set());
  const [rssLoading, setRssLoading] = useState(false);
  const [isAdding, setIsAdding] = useState(false);
  const [rssLastUpdated, setRssLastUpdated] = useState<Date | null>(null);

  // News State
  const [newsSource, setNewsSource] = useState<NewsSource>('bing');
  const [newsArticles, setNewsArticles] = useState<BingNewsArticle[]>([]);
  const [apiNewsArticles, setApiNewsArticles] = useState<NewsArticle[]>([]);
  const [newsLoading, setNewsLoading] = useState(false);
  const [newsLastUpdated, setNewsLastUpdated] = useState<Date | null>(null);
  const [newsError, setNewsError] = useState<string | null>(null);

  // News API Settings
  const [newsCategory, setNewsCategory] = useState<NewsCategory>('general');
  const [newsCountry, setNewsCountry] = useState('us');
  const [showApiSettings, setShowApiSettings] = useState(false);
  const [newsDataApiKey, setNewsDataApiKey] = useState(() => localStorage.getItem('newsdata_api_key') || '');
  const [gnewsApiKey, setGnewsApiKey] = useState(() => localStorage.getItem('gnews_api_key') || '');

  // --- RSS LOGIC ---

  const loadRssData = useCallback(() => {
    setFeeds(storageService.getFeeds());
    const history: GeneratedPost[] = storageService.getHistory();
    const sourceLinks: string[] = history.map(h => h.originalSource);
    const links = new Set<string>(sourceLinks);
    setPostedLinks(links);
  }, []);

  useEffect(() => {
    loadRssData();
    window.addEventListener(STORAGE_EVENT, loadRssData);
    return () => window.removeEventListener(STORAGE_EVENT, loadRssData);
  }, [loadRssData]);

  const handleAddFeed = () => {
    if (!newFeedName || !newFeedUrl) return;
    const newFeed: RSSFeed = {
      id: Date.now().toString(),
      name: newFeedName,
      url: newFeedUrl,
      autoFetch: false
    };
    const updatedFeeds = [...feeds, newFeed];
    storageService.saveFeeds(updatedFeeds);
    setNewFeedName('');
    setNewFeedUrl('');
    setIsAdding(false);
  };

  const handleDeleteFeed = (id: string) => {
    const updatedFeeds = feeds.filter(f => f.id !== id);
    storageService.saveFeeds(updatedFeeds);
  };

  const toggleAutoFetch = (id: string) => {
    const updatedFeeds = feeds.map(f => {
      if (f.id === id) return { ...f, autoFetch: !f.autoFetch };
      return f;
    });
    storageService.saveFeeds(updatedFeeds);
  };

  const handleFetchRssFeeds = useCallback(async () => {
    if (feeds.length === 0) return;
    setRssLoading(true);

    const allArticles: RSSItem[] = [];
    for (const feed of feeds) {
      try {
        const items = await fetchRSS(feed.url);
        allArticles.push(...items.slice(0, 5));
      } catch (e) {
        console.error(`Failed to fetch ${feed.name}`);
      }
    }

    allArticles.sort((a, b) => {
      const dateA = new Date(a.pubDate).getTime() || 0;
      const dateB = new Date(b.pubDate).getTime() || 0;
      return dateB - dateA;
    });

    setRssArticles(allArticles);
    setRssLastUpdated(new Date());
    setRssLoading(false);
  }, [feeds]);

  // Auto-Fetch RSS
  useEffect(() => {
    let intervalId: ReturnType<typeof setInterval>;
    if (feeds.length > 0) {
      handleFetchRssFeeds();
      intervalId = setInterval(() => {
        handleFetchRssFeeds();
      }, 5 * 60 * 1000);
    }
    return () => {
      if (intervalId) clearInterval(intervalId);
    };
  }, [feeds, handleFetchRssFeeds]);

  // --- NEWS LOGIC ---

  // Save API keys to localStorage
  const saveApiKey = (key: 'newsdata' | 'gnews', value: string) => {
    localStorage.setItem(`${key}_api_key`, value);
    if (key === 'newsdata') setNewsDataApiKey(value);
    else setGnewsApiKey(value);
  };

  const handleFetchNewsTrends = useCallback(async () => {
    setNewsLoading(true);
    setNewsError(null);

    try {
      if (newsSource === 'bing') {
        const trends = await fetchBingNewsTrends();
        setNewsArticles(trends);
        setApiNewsArticles([]);
      } else if (newsSource === 'newsdata') {
        if (!newsDataApiKey) {
          throw new Error('NewsData.io API key required. Click ⚙️ to add.');
        }
        const articles = await fetchNewsDataIO(newsCategory, newsCountry, newsDataApiKey);
        setApiNewsArticles(articles);
        setNewsArticles([]);
      } else if (newsSource === 'gnews') {
        if (!gnewsApiKey) {
          throw new Error('GNews API key required. Click ⚙️ to add.');
        }
        const articles = await fetchGNews(newsCategory, newsCountry, gnewsApiKey);
        setApiNewsArticles(articles);
        setNewsArticles([]);
      }
      setNewsLastUpdated(new Date());
    } catch (err: any) {
      console.error('Failed to fetch news:', err);
      setNewsError(err.message || 'Failed to load news. Please try again.');
    } finally {
      setNewsLoading(false);
    }
  }, [newsSource, newsCategory, newsCountry, newsDataApiKey, gnewsApiKey]);

  const handleGenerateNewsPost = (article: BingNewsArticle) => {
    const contentSeed = `${article.name}\n\n${article.description}`;
    onSelectForGeneration(contentSeed, article.url);
  };

  const handleGenerateApiNewsPost = (article: NewsArticle) => {
    const contentSeed = `${article.title}\n\n${article.description}`;
    onSelectForGeneration(contentSeed, article.url);
  };

  const formatNewsDate = (dateString: string) => {
    try {
      const date = new Date(dateString);
      const now = new Date();
      const diffMs = now.getTime() - date.getTime();
      const diffMins = Math.floor(diffMs / 60000);
      const diffHours = Math.floor(diffMins / 60);
      const diffDays = Math.floor(diffHours / 24);

      if (diffMins < 60) return `${diffMins}m ago`;
      if (diffHours < 24) return `${diffHours}h ago`;
      if (diffDays < 7) return `${diffDays}d ago`;
      return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
    } catch {
      return 'Recently';
    }
  };

  // --- RENDER ---
  return (
    <div className="p-4 pb-24 max-w-md mx-auto bg-gray-50 dark:bg-[#101622] min-h-full">

      {/* Category Selector */}
      <div className="flex mb-6 bg-white dark:bg-[#1C1E21] p-1 rounded-xl border border-gray-100 dark:border-[#3b4354] shadow-sm">
        <button
          onClick={() => setCurrentCategory('RSS')}
          className={`flex-1 py-2 text-sm font-bold rounded-lg transition-all ${currentCategory === 'RSS'
            ? 'bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 shadow-sm'
            : 'text-gray-500 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800'
            }`}
        >
          RSS Feeds
        </button>
        <button
          onClick={() => setCurrentCategory('NEWS')}
          className={`flex-1 py-2 text-sm font-bold rounded-lg transition-all ${currentCategory === 'NEWS'
            ? 'bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 shadow-sm'
            : 'text-gray-500 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800'
            }`}
        >
          News Trends
        </button>
      </div>

      {/* RSS VIEW */}
      {currentCategory === 'RSS' && (
        <div className="animate-fade-in">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-2xl font-bold text-gray-800 dark:text-white">RSS Feeds</h2>
            <button
              onClick={() => setIsAdding(!isAdding)}
              className="bg-gray-900 text-white p-2 rounded-full shadow hover:bg-gray-700"
            >
              <Plus size={20} />
            </button>
          </div>

          {isAdding && (
            <div className="bg-white dark:bg-[#1C1E21] p-4 rounded-lg shadow mb-6 border border-gray-100 dark:border-[#3b4354] animate-fade-in">
              <h3 className="font-semibold mb-2 text-gray-900 dark:text-white">Add New Feed</h3>
              <input
                type="text"
                placeholder="Feed Name"
                className="w-full mb-2 p-2 border rounded text-sm bg-white dark:bg-gray-800 dark:border-gray-700 dark:text-white"
                value={newFeedName}
                onChange={e => setNewFeedName(e.target.value)}
              />
              <input
                type="text"
                placeholder="RSS URL"
                className="w-full mb-3 p-2 border rounded text-sm bg-white dark:bg-gray-800 dark:border-gray-700 dark:text-white"
                value={newFeedUrl}
                onChange={e => setNewFeedUrl(e.target.value)}
              />
              <div className="flex justify-end gap-2">
                <button
                  onClick={() => setIsAdding(false)}
                  className="px-3 py-1 text-sm text-gray-600 dark:text-gray-400"
                >
                  Cancel
                </button>
                <button
                  onClick={handleAddFeed}
                  className="bg-blue-600 text-white px-3 py-1 rounded text-sm"
                >
                  Save Feed
                </button>
              </div>
            </div>
          )}

          {feeds.length === 0 ? (
            <div className="text-center text-gray-400 dark:text-gray-500 py-8 border-2 border-dashed border-gray-200 dark:border-gray-700 rounded-lg">
              <p>No feeds added yet.</p>
              <p className="text-xs mt-1">Tap + to add your first RSS feed.</p>
            </div>
          ) : (
            <div className="mb-6 space-y-2">
              {feeds.map(feed => (
                <div key={feed.id} className="flex justify-between items-center bg-white dark:bg-[#1C1E21] p-3 rounded-lg shadow-sm border border-gray-100 dark:border-[#3b4354]">
                  <div className="flex-1 min-w-0 mr-2">
                    <h4 className="font-medium text-gray-800 dark:text-white">{feed.name}</h4>
                    <p className="text-xs text-gray-400 dark:text-gray-500 truncate">{feed.url}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => toggleAutoFetch(feed.id)}
                      className={`p-1.5 rounded-full transition-colors ${feed.autoFetch ? 'bg-green-100 dark:bg-green-900/30 text-green-600 dark:text-green-300' : 'bg-gray-100 dark:bg-gray-700 text-gray-400 dark:text-gray-500'}`}
                      title="Toggle Auto-Fetch"
                    >
                      <Zap size={16} fill={feed.autoFetch ? "currentColor" : "none"} />
                    </button>
                    <button onClick={() => handleDeleteFeed(feed.id)} className="text-gray-400 hover:text-red-500 dark:hover:text-red-400 p-1">
                      <Trash size={16} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="flex justify-between items-center mb-4">
            <button
              onClick={handleFetchRssFeeds}
              disabled={feeds.length === 0 || rssLoading}
              className={`flex-1 py-2 rounded-lg font-medium flex items-center justify-center gap-2 mr-2 ${rssLoading ? 'bg-gray-200 dark:bg-gray-700 text-gray-500 dark:text-gray-400' : 'bg-blue-600 text-white hover:bg-blue-700'
                }`}
            >
              <RefreshCw size={18} className={rssLoading ? "animate-spin" : ""} />
              {rssLoading ? 'Refreshing...' : 'Refresh Now'}
            </button>
            {rssLastUpdated && (
              <div className="text-xs text-gray-400 dark:text-gray-500 flex items-center gap-1 bg-gray-100 dark:bg-gray-800 px-2 py-2 rounded-lg">
                <Clock size={12} />
                {rssLastUpdated.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </div>
            )}
          </div>

          <div className="space-y-4">
            {rssArticles.map((item, idx) => {
              const isPosted = postedLinks.has(item.link);
              return (
                <div key={idx} className={`bg-white dark:bg-[#1C1E21] p-4 rounded-lg shadow-sm border ${isPosted ? 'border-green-200 dark:border-green-800 bg-green-50 dark:bg-green-900/10' : 'border-gray-200 dark:border-[#3b4354]'}`}>
                  <div className="flex justify-between items-start mb-2">
                    <h3 className="font-semibold text-gray-900 dark:text-white leading-tight">{item.title}</h3>
                    <span className="text-[10px] bg-gray-100 dark:bg-gray-700 text-gray-500 dark:text-gray-300 px-1.5 py-0.5 rounded whitespace-nowrap ml-2">
                      {new Date(item.pubDate).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                    </span>
                  </div>

                  {item.description && (
                    <p className="text-sm text-gray-600 dark:text-gray-300 mb-3 line-clamp-3">
                      {item.description}
                    </p>
                  )}

                  <div className="text-xs text-gray-500 dark:text-gray-400 mb-3">
                    <span className="truncate max-w-[200px]">{item.author || 'Unknown Source'}</span>
                  </div>

                  {item.image && (
                    <div className="mb-3 rounded-lg overflow-hidden">
                      <img
                        src={item.image}
                        alt={item.title}
                        className="w-full h-32 object-cover"
                        onError={(e) => {
                          e.currentTarget.style.display = 'none';
                        }}
                      />
                    </div>
                  )}

                  {isPosted ? (
                    <div className="w-full py-2 text-green-600 dark:text-green-400 border border-green-200 dark:border-green-800 rounded-md flex items-center justify-center gap-2 text-sm bg-white dark:bg-transparent">
                      <Check size={14} /> Posted
                    </div>
                  ) : (
                    <button
                      onClick={() => onSelectForGeneration(item.title + ": " + item.description, item.link)}
                      className="w-full py-2 bg-purple-50 dark:bg-purple-900/20 text-purple-700 dark:text-purple-300 rounded-md border border-purple-200 dark:border-purple-800 flex items-center justify-center gap-2 font-medium text-sm hover:bg-purple-100 dark:hover:bg-purple-900/40"
                    >
                      <PenTool size={14} />
                      Generate Post
                    </button>
                  )}
                </div>
              );
            })}
            {rssArticles.length === 0 && feeds.length > 0 && !rssLoading && (
              <div className="text-center text-gray-400 dark:text-gray-500 py-4">
                No articles found. Try refreshing.
              </div>
            )}
          </div>
        </div>
      )}

      {/* NEWS VIEW */}
      {currentCategory === 'NEWS' && (
        <div className="animate-fade-in">
          <div className="flex justify-between items-center mb-4">
            <div>
              <h2 className="text-2xl font-bold text-gray-800 dark:text-white flex items-center gap-2">
                <TrendingUp size={28} className="text-blue-600 dark:text-blue-400" />
                News Trends
              </h2>
            </div>
            <button
              onClick={() => setShowApiSettings(!showApiSettings)}
              className="p-2 rounded-lg bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 hover:bg-gray-200"
            >
              <Settings size={18} />
            </button>
          </div>

          {/* News Source Tabs */}
          <div className="flex gap-1 p-1 bg-gray-100 dark:bg-gray-800 rounded-lg mb-4">
            <button
              onClick={() => setNewsSource('bing')}
              className={`flex-1 py-2 text-xs font-medium rounded-md transition-all ${newsSource === 'bing' ? 'bg-white dark:bg-gray-700 shadow-sm text-blue-600' : 'text-gray-500'
                }`}
            >
              🔍 Bing News
            </button>
            <button
              onClick={() => setNewsSource('newsdata')}
              className={`flex-1 py-2 text-xs font-medium rounded-md transition-all ${newsSource === 'newsdata' ? 'bg-white dark:bg-gray-700 shadow-sm text-green-600' : 'text-gray-500'
                }`}
            >
              📰 NewsData
            </button>
            <button
              onClick={() => setNewsSource('gnews')}
              className={`flex-1 py-2 text-xs font-medium rounded-md transition-all ${newsSource === 'gnews' ? 'bg-white dark:bg-gray-700 shadow-sm text-purple-600' : 'text-gray-500'
                }`}
            >
              📡 GNews
            </button>
          </div>

          {/* API Settings Modal */}
          {showApiSettings && (
            <div className="bg-yellow-50 dark:bg-yellow-900/20 p-4 rounded-lg mb-4 border border-yellow-200 dark:border-yellow-800">
              <h3 className="font-medium text-yellow-800 dark:text-yellow-200 mb-3">API Settings</h3>
              <div className="space-y-3">
                <div>
                  <label className="text-xs text-gray-600 dark:text-gray-400 block mb-1">NewsData.io API Key</label>
                  <input
                    type="password"
                    value={newsDataApiKey}
                    onChange={(e) => saveApiKey('newsdata', e.target.value)}
                    placeholder="Get free key at newsdata.io"
                    className="w-full p-2 text-sm border rounded-lg dark:bg-gray-800 dark:border-gray-700"
                  />
                </div>
                <div>
                  <label className="text-xs text-gray-600 dark:text-gray-400 block mb-1">GNews API Key</label>
                  <input
                    type="password"
                    value={gnewsApiKey}
                    onChange={(e) => saveApiKey('gnews', e.target.value)}
                    placeholder="Get free key at gnews.io"
                    className="w-full p-2 text-sm border rounded-lg dark:bg-gray-800 dark:border-gray-700"
                  />
                </div>
                <p className="text-xs text-gray-500">Free tier: NewsData (200/day), GNews (100/day)</p>
              </div>
            </div>
          )}

          {/* Category & Country Filter (for NewsData & GNews) */}
          {newsSource !== 'bing' && (
            <div className="flex gap-2 mb-4">
              <select
                value={newsCategory}
                onChange={(e) => setNewsCategory(e.target.value as NewsCategory)}
                className="flex-1 p-2 text-sm border rounded-lg bg-white dark:bg-gray-800 dark:border-gray-700"
              >
                {NEWS_CATEGORIES.map((cat) => (
                  <option key={cat.value} value={cat.value}>{cat.emoji} {cat.label}</option>
                ))}
              </select>
              <select
                value={newsCountry}
                onChange={(e) => setNewsCountry(e.target.value)}
                className="flex-1 p-2 text-sm border rounded-lg bg-white dark:bg-gray-800 dark:border-gray-700"
              >
                {NEWS_COUNTRIES.map((c) => (
                  <option key={c.code} value={c.code}>{c.name}</option>
                ))}
              </select>
            </div>
          )}

          <div className="flex justify-between items-center mb-4">
            <button
              onClick={handleFetchNewsTrends}
              disabled={newsLoading}
              className={`flex-1 py-2 rounded-lg font-medium flex items-center justify-center gap-2 mr-2 ${newsLoading ? 'bg-gray-200 dark:bg-gray-700 text-gray-500 dark:text-gray-400' : 'bg-blue-600 text-white hover:bg-blue-700'
                }`}
            >
              <RefreshCw size={18} className={newsLoading ? "animate-spin" : ""} />
              {newsLoading ? 'Refreshing...' : 'Refresh Now'}
            </button>
            {newsLastUpdated && (
              <div className="text-xs text-gray-400 dark:text-gray-500 flex items-center gap-1 bg-gray-100 dark:bg-gray-800 px-2 py-2 rounded-lg">
                <Clock size={12} />
                {newsLastUpdated.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </div>
            )}
          </div>

          {newsError && (
            <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 p-3 rounded-lg mb-4 text-sm">
              {newsError}
            </div>
          )}

          <div className="space-y-4">
            {/* Bing News Articles */}
            {newsSource === 'bing' && newsArticles.map((article, idx) => (
              <div
                key={idx}
                className="bg-white dark:bg-[#1C1E21] p-4 rounded-lg shadow-sm border border-gray-200 dark:border-[#3b4354] hover:shadow-md transition-shadow"
              >
                <div className="flex justify-between items-start mb-2">
                  <h3 className="font-semibold text-gray-900 dark:text-white leading-tight flex-1 pr-2">
                    {article.name}
                  </h3>
                  <span className="text-[10px] bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-300 px-1.5 py-0.5 rounded whitespace-nowrap">
                    {formatNewsDate(article.datePublished)}
                  </span>
                </div>

                {article.description && (
                  <p className="text-sm text-gray-600 dark:text-gray-300 mb-3 line-clamp-3">
                    {article.description}
                  </p>
                )}

                <div className="text-xs text-gray-500 dark:text-gray-400 mb-3 flex gap-2 items-center flex-wrap">
                  {article.provider && article.provider.length > 0 && (
                    <>
                      <span className="truncate max-w-[200px] font-medium">
                        {article.provider[0].name}
                      </span>
                      <span>•</span>
                    </>
                  )}
                  <a
                    href={article.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-1 text-blue-500 hover:text-blue-700 dark:hover:text-blue-300"
                  >
                    Read More <ExternalLink size={10} />
                  </a>
                </div>

                {article.image?.thumbnail?.contentUrl && (
                  <div className="mb-3 rounded-lg overflow-hidden">
                    <img
                      src={article.image.thumbnail.contentUrl}
                      alt={article.name}
                      className="w-full h-32 object-cover"
                      onError={(e) => {
                        e.currentTarget.style.display = 'none';
                      }}
                    />
                  </div>
                )}

                <button
                  onClick={() => handleGenerateNewsPost(article)}
                  className="w-full py-2 bg-purple-50 dark:bg-purple-900/20 text-purple-700 dark:text-purple-300 rounded-md border border-purple-200 dark:border-purple-800 flex items-center justify-center gap-2 font-medium text-sm hover:bg-purple-100 dark:hover:bg-purple-900/40 transition-colors"
                >
                  <PenTool size={14} />
                  Generate Post
                </button>
              </div>
            ))}

            {/* NewsAPI Articles (NewsData.io & GNews) */}
            {newsSource !== 'bing' && apiNewsArticles.map((article, idx) => (
              <div
                key={idx}
                className="bg-white dark:bg-[#1C1E21] p-4 rounded-lg shadow-sm border border-gray-200 dark:border-[#3b4354] hover:shadow-md transition-shadow"
              >
                <div className="flex justify-between items-start mb-2">
                  <h3 className="font-semibold text-gray-900 dark:text-white leading-tight flex-1 pr-2">
                    {article.title}
                  </h3>
                  <span className={`text-[10px] px-1.5 py-0.5 rounded whitespace-nowrap ${newsSource === 'newsdata'
                    ? 'bg-green-100 dark:bg-green-900/30 text-green-600 dark:text-green-300'
                    : 'bg-purple-100 dark:bg-purple-900/30 text-purple-600 dark:text-purple-300'
                    }`}>
                    {formatNewsDate(article.publishedAt)}
                  </span>
                </div>

                {article.description && (
                  <p className="text-sm text-gray-600 dark:text-gray-300 mb-3 line-clamp-3">
                    {article.description}
                  </p>
                )}

                <div className="text-xs text-gray-500 dark:text-gray-400 mb-3 flex gap-2 items-center flex-wrap">
                  <span className="font-medium">{article.source}</span>
                  <span>•</span>
                  <span className="px-1.5 py-0.5 bg-gray-100 dark:bg-gray-800 rounded text-gray-600">{article.category}</span>
                  <a
                    href={article.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-1 text-blue-500 hover:text-blue-700 dark:hover:text-blue-300 ml-auto"
                  >
                    Read More <ExternalLink size={10} />
                  </a>
                </div>

                {article.image && (
                  <div className="mb-3 rounded-lg overflow-hidden">
                    <img
                      src={article.image}
                      alt={article.title}
                      className="w-full h-32 object-cover"
                      onError={(e) => {
                        e.currentTarget.style.display = 'none';
                      }}
                    />
                  </div>
                )}

                <button
                  onClick={() => handleGenerateApiNewsPost(article)}
                  className="w-full py-2 bg-purple-50 dark:bg-purple-900/20 text-purple-700 dark:text-purple-300 rounded-md border border-purple-200 dark:border-purple-800 flex items-center justify-center gap-2 font-medium text-sm hover:bg-purple-100 dark:hover:bg-purple-900/40 transition-colors"
                >
                  <PenTool size={14} />
                  Generate Post
                </button>
              </div>
            ))}

            {/* Empty State */}
            {newsSource === 'bing' && newsArticles.length === 0 && !newsLoading && !newsError && (
              <div className="text-center text-gray-400 dark:text-gray-500 py-8 border-2 border-dashed border-gray-200 dark:border-gray-700 rounded-lg">
                <TrendingUp size={48} className="mx-auto mb-3 opacity-30" />
                <p>Click "Refresh Now" to load trending news</p>
              </div>
            )}

            {newsSource !== 'bing' && apiNewsArticles.length === 0 && !newsLoading && !newsError && (
              <div className="text-center text-gray-400 dark:text-gray-500 py-8 border-2 border-dashed border-gray-200 dark:border-gray-700 rounded-lg">
                <TrendingUp size={48} className="mx-auto mb-3 opacity-30" />
                <p>Click "Refresh Now" to load {newsSource === 'newsdata' ? 'NewsData.io' : 'GNews'} articles</p>
                <p className="text-xs mt-1">Make sure you have an API key set in ⚙️ Settings</p>
              </div>
            )}

            {newsLoading && newsArticles.length === 0 && apiNewsArticles.length === 0 && (
              <div className="space-y-4">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="bg-white dark:bg-[#1C1E21] p-4 rounded-lg shadow-sm border border-gray-200 dark:border-[#3b4354] animate-pulse">
                    <div className="h-5 bg-gray-200 dark:bg-gray-700 rounded w-3/4 mb-3"></div>
                    <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-full mb-2"></div>
                    <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-5/6 mb-3"></div>
                    <div className="h-8 bg-gray-200 dark:bg-gray-700 rounded"></div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default RSSFeedScreen;