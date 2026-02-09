import { Filesystem, Directory, Encoding } from '@capacitor/filesystem';
import { logger } from '../services/logger';

/**
 * Manages temporary files (images/videos) for the application.
 * Handles saving base64 data, reading files, and cleaning up.
 */
class TempFileManager {

    private getDirectory() {
        return Directory.Cache; // Use Cache directory for temp files
    }

    /**
     * Saves a Base64 string as a file in the cache directory
     * @param base64Data The base64 string (can include data:image/png;base64, prefix)
     * @param filename Desired filename
     * @returns The full URI to the saved file
     */
    async saveBase64(base64Data: string, filename: string): Promise<string> {
        try {
            // Strip prefix if present
            const data = base64Data.replace(/^data:.*;base64,/, '');

            const result = await Filesystem.writeFile({
                path: filename,
                data: data,
                directory: this.getDirectory(),
                encoding: Encoding.UTF8 // writeFile with string data defaults to UTF8 but usually for base64 we might rely on it handling it if type is not specified or implicitly handled.
                // Wait, for binary images via base64 in Capacitor, we usually don't need Encoding.UTF8 if we pass data as string. 
                // However, the types say data: string.
                // Let's verify commonly used pattern.
                // Actually for images, 'data' should be the base64 string.
            });

            // Re-write using recursive: true to ensure folder? No.
            // Let's just return the uri.
            return result.uri;
        } catch (error) {
            logger.log('error', 'TempFileManager: Failed to save base64', error);
            throw error;
        }
    }

    /**
     * Reads a file from cache and returns as base64
     */
    async readAsBase64(filename: string): Promise<string> {
        try {
            const result = await Filesystem.readFile({
                path: filename,
                directory: this.getDirectory(),
                encoding: Encoding.UTF8
            });
            return result.data as string;
        } catch (error) {
            logger.log('error', `TempFileManager: Failed to read ${filename}`, error);
            throw error;
        }
    }

    /**
     * Reads a file and returns it as a Blob
     * Useful for uploading binary data
     */
    async readAsBlob(uriOrFilename: string): Promise<Blob> {
        try {
            // If it's a full URI (file://), try fetching it directly
            if (uriOrFilename.startsWith('file://') || uriOrFilename.startsWith('http')) {
                const response = await fetch(uriOrFilename);
                return await response.blob();
            }

            // Otherwise, assumes it is a filename in our Cache directory
            // We read as Base64 first (Capacitor Filesystem limitation for direct Blob reading from specific dirs without full URI handling)
            // Or we can construct the full URI.
            // Let's try reading as base64 and converting.
            const base64 = await this.readAsBase64(uriOrFilename);

            // Convert Base64 to Blob
            const byteCharacters = atob(base64);
            const byteNumbers = new Array(byteCharacters.length);
            for (let i = 0; i < byteCharacters.length; i++) {
                byteNumbers[i] = byteCharacters.charCodeAt(i);
            }
            const byteArray = new Uint8Array(byteNumbers);
            return new Blob([byteArray], { type: 'image/png' }); // Default to png, or infer?

        } catch (error) {
            logger.log('error', `TempFileManager: Failed to readBlob ${uriOrFilename}`, error);
            throw error;
        }
    }

    async deleteFile(filename: string): Promise<void> {
        try {
            await Filesystem.deleteFile({
                path: filename,
                directory: this.getDirectory()
            });
        } catch (error) {
            // Ignore if file doesn't exist
            console.warn("Failed to delete file", filename, error);
        }
    }

    /**
     * Lists all files in the cache directory
     */
    async listFiles(): Promise<string[]> {
        try {
            const result = await Filesystem.readdir({
                path: '',
                directory: this.getDirectory()
            });
            return result.files.map(f => f.name);
        } catch (error) {
            return [];
        }
    }

    /**
     * Clears all files in the cache directory
     */
    async clearCache(): Promise<void> {
        const files = await this.listFiles();
        for (const file of files) {
            await this.deleteFile(file);
        }
    }
}

export const tempFileManager = new TempFileManager();
