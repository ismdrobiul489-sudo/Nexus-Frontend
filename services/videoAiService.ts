import { AiConfig } from '../types';
import { Capacitor } from '@capacitor/core';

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
    heading_background?: {
        enabled: boolean;
        color: string;
        padding: number;
        corner_radius: number;
    };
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

import { storageService } from './storageService';

// --- Helper: Get Backend URL ---
const getBackendUrl = () => {
    return storageService._getApiUrl();
};

// --- Service ---

export const videoAiService = {

    generateConcept: async (
        config: AiConfig,
        prompt: string
    ): Promise<string> => {
        const res = await fetch(`${getBackendUrl()}/api/video/ai/concept`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                configId: config.id,
                prompt: prompt
            })
        });
        if (!res.ok) throw new Error((await res.json()).detail || 'Failed to generate concept');
        return await res.json();
    },

    generateStoryReelContent: async (
        config: AiConfig,
        topic: string,
        style: string,
        systemPrompt?: string
    ): Promise<StoryReelAiResult> => {
        const res = await fetch(`${getBackendUrl()}/api/video/ai/story-reel`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                configId: config.id,
                prompt: topic,
                style: style
            })
        });
        if (!res.ok) throw new Error((await res.json()).detail || 'Failed to generate story reel content');
        return await res.json();
    },

    generateShortVideoContent: async (
        config: AiConfig,
        topic: string,
        systemPrompt?: string
    ): Promise<ShortVideoAiResult> => {
        const res = await fetch(`${getBackendUrl()}/api/video/ai/short-video`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                configId: config.id,
                prompt: topic
            })
        });
        if (!res.ok) throw new Error((await res.json()).detail || 'Failed to generate scenes');
        return await res.json();
    },

    generateFactImageContent: async (
        config: AiConfig,
        topic: string,
        systemPrompt?: string
    ): Promise<FactImageAiResult> => {
        const res = await fetch(`${getBackendUrl()}/api/video/ai/fact-image`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                configId: config.id,
                prompt: topic
            })
        });
        if (!res.ok) throw new Error((await res.json()).detail || 'Failed to generate fact');
        return await res.json();
    },

    generateQuizContent: async (
        config: AiConfig,
        topic: string,
        count: number,
        systemPrompt?: string
    ): Promise<QuizAiResult> => {
        const res = await fetch(`${getBackendUrl()}/api/video/ai/quiz`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                configId: config.id,
                prompt: topic,
                count: count
            })
        });
        if (!res.ok) throw new Error((await res.json()).detail || 'Failed to generate quiz');
        return await res.json();
    },

    generateTextStoryContent: async (
        config: AiConfig,
        scenario: string,
        personA: string,
        personB: string,
        messageCount: number,
        tone: string,
        systemPrompt?: string
    ): Promise<TextStoryAiResult> => {
        const res = await fetch(`${getBackendUrl()}/api/video/ai/text-story`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                configId: config.id,
                prompt: scenario,
                person_a: personA,
                person_b: personB,
                count: messageCount,
                tone: tone
            })
        });
        if (!res.ok) throw new Error((await res.json()).detail || 'Failed to generate story');
        return await res.json();
    }
};
