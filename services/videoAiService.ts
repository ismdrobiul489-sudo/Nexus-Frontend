import { AiConfig } from '../types';
import { storageService } from './storageService';
import { httpClient } from '../utils/httpClient';

// --- Types ---

export interface StoryReelAiResult {
    script: string;
    image_style: string;
}

export interface ShortVideoScene {
    text: string;
    searchTerms: string[];
}

export interface ShortVideoAiResult {
    scenes: ShortVideoScene[];
}

export interface FactImageAiResult {
    model: 'nvidia' | 'cloudflare' | 'pexels';
    image_prompt: string;
    fact_heading: string;
    fact_text: string;
    duration: number;
}

export interface QuizItem {
    hook: string;
    question: string;
    options: { A: string; B: string; C: string };
    correct: 'A' | 'B' | 'C';
    explain: string;
}

export interface QuizAiResult {
    quizzes: QuizItem[];
}

export interface TextStoryMessage {
    sender: 'A' | 'B';
    text: string;
}

export interface TextStoryAiResult {
    messages: TextStoryMessage[];
    ending_text: string;
}

// --- Service ---

export const videoAiService = {

    generateConcept: async (
        config: AiConfig,
        prompt: string,
        niche: string = 'General',
        nicheDetails: string = ''
    ): Promise<string> => {
        const res = await httpClient.post('/api/video/ai/concept', {
            configId: config.id,
            prompt: prompt,
            niche,
            nicheDetails
        });
        return await res.json();
    },

    generateStoryReelContent: async (
        config: AiConfig,
        topic: string,
        style: string,
        niche: string = 'General',
        nicheDetails: string = ''
    ): Promise<StoryReelAiResult> => {
        const res = await httpClient.post('/api/video/ai/story-reel', {
            configId: config.id,
            prompt: topic,
            style: style,
            niche,
            nicheDetails
        });
        return await res.json();
    },

    generateShortVideoContent: async (
        config: AiConfig,
        topic: string,
        niche: string = 'General',
        nicheDetails: string = ''
    ): Promise<ShortVideoAiResult> => {
        const res = await httpClient.post('/api/video/ai/short-video', {
            configId: config.id,
            prompt: topic,
            niche,
            nicheDetails
        });
        return await res.json();
    },

    generateFactImageContent: async (
        config: AiConfig,
        topic: string,
        niche: string = 'General',
        nicheDetails: string = ''
    ): Promise<FactImageAiResult> => {
        const res = await httpClient.post('/api/video/ai/fact-image', {
            configId: config.id,
            prompt: topic,
            niche,
            nicheDetails
        });
        return await res.json();
    },

    generateQuizContent: async (
        config: AiConfig,
        topic: string,
        count: number,
        niche: string = 'General',
        nicheDetails: string = ''
    ): Promise<QuizAiResult> => {
        const res = await httpClient.post('/api/video/ai/quiz', {
            configId: config.id,
            prompt: topic,
            count: count,
            niche,
            nicheDetails
        });
        return await res.json();
    },

    generateTextStoryContent: async (
        config: AiConfig,
        scenario: string,
        personA: string,
        personB: string,
        messageCount: number,
        tone: string,
        niche: string = 'General',
        nicheDetails: string = ''
    ): Promise<TextStoryAiResult> => {
        const res = await httpClient.post('/api/video/ai/text-story', {
            configId: config.id,
            prompt: scenario,
            person_a: personA,
            person_b: personB,
            count: messageCount,
            tone: tone,
            niche,
            nicheDetails
        });
        return await res.json();
    }
};
