import { RSSItem } from '../types';

// Using rss2json to bypass CORS restrictions on client-side RSS fetching
const RSS_TO_JSON_API = 'https://api.rss2json.com/v1/api.json';

export const fetchRSS = async (rssUrl: string): Promise<RSSItem[]> => {
  try {
    const apiUrl = `${RSS_TO_JSON_API}?rss_url=${encodeURIComponent(rssUrl)}&t=${Date.now()}`;
    console.log(`[RSS] Fetching: ${apiUrl}`);
    const response = await fetch(apiUrl);
    console.log(`[RSS] Response Status: ${response.status}`);

    const data = await response.json();

    if (data.status === 'ok') {
      return data.items.map((item: any) => ({
        title: item.title,
        link: item.link,
        pubDate: item.pubDate,
        description: item.description,
        author: item.author,
        image: item.enclosure?.link || item.thumbnail || item.content?.match(/<img[^>]+src="([^">]+)"/)?.[1] || undefined,
        guid: item.guid || item.link || item.title
      }));
    } else {
      throw new Error('Failed to parse RSS feed');
    }
  } catch (error) {
    console.error("RSS Fetch Error:", error);
    throw error;
  }
};
