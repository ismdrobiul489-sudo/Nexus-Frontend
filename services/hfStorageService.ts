// HuggingFace Storage Service (Thin Client Wrapper)
import { storageService } from './storageService';
import {
    listFiles as hfListFiles,
    uploadFile as hfUploadFile,
    deleteFile as hfDeleteFile
} from '@huggingface/hub';

/**
 * Helper: Get Credentials from Storage
 */
const getCredentials = () => {
    const settings = storageService.getSettings();
    return {
        token: settings.hfToken,
        repo: settings.hfRepo
    };
};

export interface HFFile {
    name: string;
    path: string;
    type: 'file' | 'directory';
    size?: number;
    oid?: string;
    lfs?: {
        size: number;
        sha256: string;
        pointer_size: number;
    };
}

export interface HFUploadProgress {
    loaded: number;
    total: number;
    percent: number;
}

/**
 * List files in a HuggingFace repository
 * @param path - Path within the repository (empty string for root)
 */
export const listFiles = async (path: string = ''): Promise<HFFile[]> => {
    const { token, repo } = getCredentials();

    if (!token || !repo) {
        throw new Error('HuggingFace Token and Repo must be configured in Settings');
    }

    try {
        const files: HFFile[] = [];

        for await (const entry of hfListFiles({
            repo: { type: 'dataset', name: repo },
            path: path || undefined,
            credentials: { accessToken: token },
            revision: 'main',
            recursive: false,
        })) {
            files.push({
                name: entry.path.split('/').pop() || entry.path,
                path: entry.path,
                type: entry.type === 'directory' ? 'directory' : 'file',
                size: entry.size,
                oid: entry.oid,
                lfs: entry.lfs ? {
                    size: entry.lfs.size,
                    sha256: entry.lfs.oid || '',
                    pointer_size: entry.lfs.pointerSize || 0,
                } : undefined,
            });
        }

        // Filter to only show items at the requested path level
        const filteredFiles = path
            ? files.filter(f => {
                const relativePath = f.path.replace(path + '/', '');
                return !relativePath.includes('/') && f.path.startsWith(path + '/');
            })
            : files.filter(f => !f.path.includes('/'));

        return filteredFiles.length > 0 ? filteredFiles : files.filter(f => {
            const depth = f.path.split('/').length;
            const targetDepth = path ? path.split('/').length + 1 : 1;
            return depth === targetDepth && (path ? f.path.startsWith(path + '/') : true);
        });
    } catch (error: any) {
        console.error('HF List Files Error:', error);
        if (error.message?.includes('404')) {
            return [];
        }
        throw new Error(error.message || 'Failed to list files');
    }
};

/**
 * Upload a file to HuggingFace repository
 * @param file - File to upload
 * @param path - Destination path in repository
 * @param onProgress - Optional progress callback
 */
export const uploadFile = async (
    file: File,
    path: string,
    onProgress?: (progress: HFUploadProgress) => void
): Promise<boolean> => {
    const { token, repo } = getCredentials();

    if (!token || !repo) {
        throw new Error('HuggingFace Token and Repo must be configured in Settings');
    }

    const filePath = path ? `${path}/${file.name}` : file.name;

    try {
        if (onProgress) {
            onProgress({ loaded: 0, total: file.size, percent: 0 });
        }

        await hfUploadFile({
            repo: { type: 'dataset', name: repo },
            credentials: { accessToken: token },
            file: {
                path: filePath,
                content: file,
            },
            commitTitle: `Upload ${file.name}`,
            commitDescription: `Uploaded via FBA File Manager`,
        });

        if (onProgress) {
            onProgress({ loaded: file.size, total: file.size, percent: 100 });
        }

        return true;
    } catch (error: any) {
        console.error('HF Upload Error:', error);
        throw new Error(error.message || 'Failed to upload file');
    }
};

/**
 * Delete a file from HuggingFace repository
 * @param path - Path of file to delete
 */
export const deleteFile = async (path: string): Promise<boolean> => {
    const { token, repo } = getCredentials();

    if (!token || !repo) {
        throw new Error('HuggingFace Token and Repo must be configured in Settings');
    }

    try {
        await hfDeleteFile({
            repo: { type: 'dataset', name: repo },
            credentials: { accessToken: token },
            path: path,
            commitTitle: `Delete ${path.split('/').pop()}`,
            commitDescription: `Deleted via FBA File Manager`,
        });

        return true;
    } catch (error: any) {
        console.error('HF Delete Error:', error);
        throw new Error(error.message || 'Failed to delete file');
    }
};

/**
 * Download a file from HuggingFace repository
 * @param path - Path of file to download
 */
export const downloadFile = async (path: string): Promise<Blob> => {
    const { token, repo } = getCredentials();

    if (!token || !repo) {
        throw new Error('HuggingFace Token and Repo must be configured in Settings');
    }

    const url = `https://huggingface.co/datasets/${repo}/resolve/main/${path}`;

    try {
        const response = await fetch(url, {
            headers: {
                'Authorization': `Bearer ${token}`,
            },
        });

        if (!response.ok) {
            throw new Error(`Download failed: ${response.statusText}`);
        }

        return await response.blob();
    } catch (error: any) {
        console.error('HF Download Error:', error);
        throw new Error(error.message || 'Failed to download file');
    }
};

/**
 * Get direct URL for a file (for streaming/embedding)
 * @param path - Path of file
 */
export const getFileUrl = (path: string): string => {
    const { repo } = getCredentials();

    if (!repo) return '';

    return `https://huggingface.co/datasets/${repo}/resolve/main/${path}`;
};

/**
 * Create a folder by uploading a .gitkeep file
 * @param path - Path for new folder
 */
export const createFolder = async (path: string): Promise<boolean> => {
    const { token, repo } = getCredentials();

    if (!token || !repo) {
        throw new Error('HuggingFace Token and Repo must be configured in Settings');
    }

    try {
        // Create a minimal file to create the folder
        const content = new Blob([''], { type: 'text/plain' });
        const file = new File([content], '.gitkeep', { type: 'text/plain' });

        await hfUploadFile({
            repo: { type: 'dataset', name: repo },
            credentials: { accessToken: token },
            file: {
                path: `${path}/.gitkeep`,
                content: file,
            },
            commitTitle: `Create folder ${path}`,
            commitDescription: `Created via FBA File Manager`,
        });

        return true;
    } catch (error: any) {
        console.error('HF Create Folder Error:', error);
        throw new Error(error.message || 'Failed to create folder');
    }
};

/**
 * Check if HuggingFace credentials are configured
 */
export const isConfigured = (): boolean => {
    const { token, repo } = getCredentials();
    return !!(token && repo);
};

/**
 * Get repository info
 */
export const getRepoInfo = async (): Promise<{ id: string; private: boolean; lastModified: string } | null> => {
    const { token, repo } = getCredentials();

    if (!token || !repo) return null;

    const url = `https://huggingface.co/api/datasets/${repo}`;

    try {
        const response = await fetch(url, {
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json',
            },
        });

        if (!response.ok) return null;

        const data = await response.json();
        return {
            id: data.id,
            private: data.private || false,
            lastModified: data.lastModified || '',
        };
    } catch {
        return null;
    }
};

export const hfStorageService = {
    listFiles,
    uploadFile,
    deleteFile,
    downloadFile,
    getFileUrl,
    createFolder,
    isConfigured,
    getRepoInfo,
};
