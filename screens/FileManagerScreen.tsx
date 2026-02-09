import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
    Folder,
    FileText,
    Upload,
    Download,
    Trash2,
    FolderPlus,
    ChevronRight,
    ArrowLeft,
    MoreVertical,
    Grid,
    List,
    RefreshCw,
    Search,
    X,
    Image,
    Video,
    Music,
    File,
    AlertCircle,
    CheckCircle,
    Loader2,
    Home,
    HardDrive,
} from 'lucide-react';
import { hfStorageService, HFFile } from '../services/hfStorageService';
import { Filesystem, Directory, Encoding } from '@capacitor/filesystem';
import { Capacitor } from '@capacitor/core';

interface FileManagerScreenProps {
    setActiveTab: (tab: string) => void;
}

const FileManagerScreen: React.FC<FileManagerScreenProps> = ({ setActiveTab }) => {
    const [files, setFiles] = useState<HFFile[]>([]);
    const [currentPath, setCurrentPath] = useState<string>('');
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string>('');
    const [viewMode, setViewMode] = useState<'grid' | 'list'>('list');
    const [selectedFiles, setSelectedFiles] = useState<Set<string>>(new Set());
    const [searchQuery, setSearchQuery] = useState('');
    const [contextMenu, setContextMenu] = useState<{ file: HFFile; x: number; y: number } | null>(null);
    const [isUploading, setIsUploading] = useState(false);
    const [uploadProgress, setUploadProgress] = useState(0);
    const [showNewFolderModal, setShowNewFolderModal] = useState(false);
    const [newFolderName, setNewFolderName] = useState('');
    const [isConfigured, setIsConfigured] = useState(false);
    const [previewFile, setPreviewFile] = useState<HFFile | null>(null);

    const fileInputRef = useRef<HTMLInputElement>(null);

    // Check configuration and load files
    useEffect(() => {
        const configured = hfStorageService.isConfigured();
        setIsConfigured(configured);
        if (configured) {
            loadFiles();
        } else {
            setIsLoading(false);
        }
    }, [currentPath]);

    const loadFiles = useCallback(async () => {
        setIsLoading(true);
        setError('');
        try {
            const fileList = await hfStorageService.listFiles(currentPath);
            setFiles(fileList);
        } catch (err: any) {
            setError(err.message || 'Failed to load files');
            setFiles([]);
        } finally {
            setIsLoading(false);
        }
    }, [currentPath]);

    // Breadcrumb navigation
    const pathParts = currentPath.split('/').filter(Boolean);

    const navigateTo = (path: string) => {
        setCurrentPath(path);
        setSelectedFiles(new Set());
    };

    const navigateUp = () => {
        const parts = currentPath.split('/').filter(Boolean);
        parts.pop();
        navigateTo(parts.join('/'));
    };

    const handleFileClick = (file: HFFile) => {
        if (file.type === 'directory') {
            navigateTo(file.path);
        } else {
            // Toggle selection for files
            const newSelection = new Set(selectedFiles);
            if (newSelection.has(file.path)) {
                newSelection.delete(file.path);
            } else {
                newSelection.add(file.path);
            }
            setSelectedFiles(newSelection);
        }
    };

    const handleUploadClick = () => {
        fileInputRef.current?.click();
    };

    const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const uploadedFiles = e.target.files;
        if (!uploadedFiles || uploadedFiles.length === 0) return;

        setIsUploading(true);
        setUploadProgress(0);

        try {
            for (let i = 0; i < uploadedFiles.length; i++) {
                const file = uploadedFiles[i];
                await hfStorageService.uploadFile(file, currentPath, (progress) => {
                    setUploadProgress(progress.percent);
                });
            }
            await loadFiles();
        } catch (err: any) {
            setError(err.message || 'Upload failed');
        } finally {
            setIsUploading(false);
            setUploadProgress(0);
            if (fileInputRef.current) {
                fileInputRef.current.value = '';
            }
        }
    };

    const handleDelete = async (path: string) => {
        if (!confirm(`Delete "${path.split('/').pop()}"?`)) return;

        try {
            await hfStorageService.deleteFile(path);
            await loadFiles();
        } catch (err: any) {
            setError(err.message || 'Delete failed');
        }
    };

    const handleDownload = async (file: HFFile) => {
        try {
            const blob = await hfStorageService.downloadFile(file.path);

            if (Capacitor.isNativePlatform()) {
                // NATIVE DOWNLOAD: Save to Documents
                const reader = new FileReader();
                reader.readAsDataURL(blob);
                reader.onloadend = async () => {
                    const base64data = reader.result as string;
                    // Remove "data:application/octet-stream;base64," prefix
                    const base64Content = base64data.split(',')[1];

                    try {
                        await Filesystem.writeFile({
                            path: file.name,
                            data: base64Content,
                            directory: Directory.Documents,
                            // binary files usually don't need encoding specified if passing base64, 
                            // but Filesystem expects string data to be base64 if no encoding provided? 
                            // actually simpler: assume base64 string
                        });
                        alert(`Download Complete!\nSaved to Documents folder:\n${file.name}`);
                    } catch (writeErr: any) {
                        alert(`File Write Failed: ${writeErr.message}`);
                    }
                };
            } else {
                // WEB DOWNLOAD
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = file.name;
                document.body.appendChild(a);
                a.click();
                document.body.removeChild(a);
                URL.revokeObjectURL(url);
            }
        } catch (err: any) {
            setError(err.message || 'Download failed');
        }
    };

    const handleCreateFolder = async () => {
        if (!newFolderName.trim()) return;

        try {
            const folderPath = currentPath
                ? `${currentPath}/${newFolderName.trim()}`
                : newFolderName.trim();
            await hfStorageService.createFolder(folderPath);
            setShowNewFolderModal(false);
            setNewFolderName('');
            await loadFiles();
        } catch (err: any) {
            setError(err.message || 'Failed to create folder');
        }
    };

    const getFileIcon = (file: HFFile) => {
        if (file.type === 'directory') {
            return <Folder size={24} className="text-yellow-500" />;
        }

        const ext = file.name.split('.').pop()?.toLowerCase() || '';
        if (['jpg', 'jpeg', 'png', 'gif', 'webp', 'svg'].includes(ext)) {
            return <Image size={24} className="text-green-500" />;
        }
        if (['mp4', 'webm', 'mov', 'avi'].includes(ext)) {
            return <Video size={24} className="text-purple-500" />;
        }
        if (['mp3', 'wav', 'ogg', 'flac'].includes(ext)) {
            return <Music size={24} className="text-pink-500" />;
        }
        if (['txt', 'md', 'json', 'yaml', 'yml'].includes(ext)) {
            return <FileText size={24} className="text-blue-500" />;
        }
        return <File size={24} className="text-gray-500" />;
    };

    // Check if file is previewable (video or image)
    const isPreviewable = (file: HFFile): 'video' | 'image' | false => {
        if (file.type === 'directory') return false;
        const ext = file.name.split('.').pop()?.toLowerCase() || '';
        if (['jpg', 'jpeg', 'png', 'gif', 'webp', 'svg'].includes(ext)) {
            return 'image';
        }
        if (['mp4', 'webm', 'mov'].includes(ext)) {
            return 'video';
        }
        return false;
    };

    // Get preview URL for a file
    const getPreviewUrl = (file: HFFile): string => {
        return hfStorageService.getFileUrl(file.path);
    };

    // Handle preview click
    const handlePreviewClick = (e: React.MouseEvent, file: HFFile) => {
        e.stopPropagation();
        if (isPreviewable(file)) {
            setPreviewFile(file);
        }
    };

    const formatSize = (bytes?: number) => {
        if (!bytes) return '-';
        if (bytes < 1024) return `${bytes} B`;
        if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
        if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
        return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
    };

    const filteredFiles = files.filter((file) =>
        file.name.toLowerCase().includes(searchQuery.toLowerCase())
    );

    // Not configured screen
    if (!isConfigured) {
        return (
            <div className="flex flex-col h-full bg-gray-50 dark:bg-background-dark">
                <div className="bg-white dark:bg-surface-dark px-4 py-4 flex items-center gap-3 shadow-sm border-b border-gray-100 dark:border-border-dark">
                    <button
                        onClick={() => setActiveTab('home')}
                        className="p-1.5 -ml-1 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-full transition-colors"
                    >
                        <ArrowLeft size={20} className="text-gray-600 dark:text-gray-300" />
                    </button>
                    <HardDrive size={22} className="text-purple-600" />
                    <h1 className="text-xl font-bold text-gray-900 dark:text-white">File Manager</h1>
                </div>

                <div className="flex-1 flex items-center justify-center p-8">
                    <div className="text-center max-w-md">
                        <div className="w-20 h-20 bg-gray-100 dark:bg-gray-800 rounded-full flex items-center justify-center mx-auto mb-6">
                            <AlertCircle size={40} className="text-gray-400" />
                        </div>
                        <h2 className="text-xl font-bold text-gray-800 dark:text-white mb-2">
                            HuggingFace Storage Not Configured
                        </h2>
                        <p className="text-gray-500 dark:text-gray-400 mb-6">
                            Please configure your HuggingFace Token and Repository in Settings to use the File Manager.
                        </p>
                        <button
                            onClick={() => setActiveTab('settings')}
                            className="px-6 py-3 bg-blue-600 text-white rounded-xl font-medium hover:bg-blue-700 transition-colors"
                        >
                            Go to Settings
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="flex flex-col h-full bg-gray-50 dark:bg-background-dark">
            {/* Header */}
            <div className="bg-white dark:bg-surface-dark px-4 py-3 shadow-sm border-b border-gray-100 dark:border-border-dark">
                <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-3">
                        <button
                            onClick={() => setActiveTab('home')}
                            className="p-1.5 -ml-1 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-full transition-colors"
                        >
                            <ArrowLeft size={20} className="text-gray-600 dark:text-gray-300" />
                        </button>
                        <HardDrive size={22} className="text-purple-600" />
                        <h1 className="text-lg font-bold text-gray-900 dark:text-white">File Manager</h1>
                    </div>

                    <div className="flex items-center gap-2">
                        <button
                            onClick={() => setViewMode(viewMode === 'grid' ? 'list' : 'grid')}
                            className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700"
                        >
                            {viewMode === 'grid' ? (
                                <List size={20} className="text-gray-600 dark:text-gray-300" />
                            ) : (
                                <Grid size={20} className="text-gray-600 dark:text-gray-300" />
                            )}
                        </button>
                        <button
                            onClick={loadFiles}
                            disabled={isLoading}
                            className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700"
                        >
                            <RefreshCw
                                size={20}
                                className={`text-gray-600 dark:text-gray-300 ${isLoading ? 'animate-spin' : ''}`}
                            />
                        </button>
                    </div>
                </div>

                {/* Breadcrumb */}
                <div className="flex items-center gap-1 text-sm overflow-x-auto pb-2">
                    <button
                        onClick={() => navigateTo('')}
                        className="flex items-center gap-1 px-2 py-1 rounded hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-600 dark:text-gray-300"
                    >
                        <Home size={16} />
                    </button>
                    {pathParts.map((part, index) => (
                        <React.Fragment key={index}>
                            <ChevronRight size={16} className="text-gray-400 flex-shrink-0" />
                            <button
                                onClick={() => navigateTo(pathParts.slice(0, index + 1).join('/'))}
                                className="px-2 py-1 rounded hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-200 whitespace-nowrap"
                            >
                                {part}
                            </button>
                        </React.Fragment>
                    ))}
                </div>

                {/* Actions */}
                <div className="flex items-center gap-2">
                    <div className="flex-1 relative">
                        <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                        <input
                            type="text"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder="Search files..."
                            className="w-full pl-10 pr-4 py-2 bg-gray-100 dark:bg-gray-800 rounded-lg text-sm text-gray-800 dark:text-white placeholder-gray-400 focus:ring-2 focus:ring-blue-500 outline-none"
                        />
                    </div>
                    <button
                        onClick={() => setShowNewFolderModal(true)}
                        className="p-2 rounded-lg bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700"
                        title="New Folder"
                    >
                        <FolderPlus size={20} className="text-gray-600 dark:text-gray-300" />
                    </button>
                    <button
                        onClick={handleUploadClick}
                        disabled={isUploading}
                        className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 disabled:opacity-50"
                    >
                        <Upload size={18} />
                        <span className="hidden sm:inline">Upload</span>
                    </button>
                    <input
                        ref={fileInputRef}
                        type="file"
                        multiple
                        onChange={handleFileUpload}
                        className="hidden"
                    />
                </div>

                {/* Upload Progress */}
                {isUploading && (
                    <div className="mt-2">
                        <div className="h-2 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
                            <div
                                className="h-full bg-blue-600 transition-all duration-300"
                                style={{ width: `${uploadProgress}%` }}
                            />
                        </div>
                    </div>
                )}
            </div>

            {/* Error Message */}
            {error && (
                <div className="mx-4 mt-3 p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg flex items-center gap-2 text-red-700 dark:text-red-300">
                    <AlertCircle size={18} />
                    <span className="text-sm">{error}</span>
                    <button onClick={() => setError('')} className="ml-auto">
                        <X size={18} />
                    </button>
                </div>
            )}

            {/* File List */}
            <div className="flex-1 overflow-y-auto p-4">
                {isLoading ? (
                    <div className="flex items-center justify-center h-full">
                        <Loader2 size={32} className="animate-spin text-blue-600" />
                    </div>
                ) : filteredFiles.length === 0 ? (
                    <div className="flex flex-col items-center justify-center h-full text-gray-400">
                        <Folder size={48} className="mb-2" />
                        <p>No files found</p>
                    </div>
                ) : viewMode === 'list' ? (
                    <div className="space-y-1">
                        {/* Back button if in subfolder */}
                        {currentPath && (
                            <button
                                onClick={navigateUp}
                                className="w-full flex items-center gap-3 p-3 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 text-left"
                            >
                                <ArrowLeft size={20} className="text-gray-400" />
                                <span className="text-gray-600 dark:text-gray-300">..</span>
                            </button>
                        )}

                        {filteredFiles.map((file) => (
                            <div
                                key={file.path}
                                onClick={() => handleFileClick(file)}
                                className={`w-full flex items-center gap-3 p-3 rounded-lg cursor-pointer transition-colors ${selectedFiles.has(file.path)
                                    ? 'bg-blue-50 dark:bg-blue-900/30 border border-blue-200 dark:border-blue-700'
                                    : 'hover:bg-gray-100 dark:hover:bg-gray-800'
                                    }`}
                            >
                                {/* File Icon - clickable for preview */}
                                {isPreviewable(file) ? (
                                    <button
                                        onClick={(e) => handlePreviewClick(e, file)}
                                        className="p-1 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors cursor-pointer"
                                        title="Click to preview"
                                    >
                                        {getFileIcon(file)}
                                    </button>
                                ) : (
                                    getFileIcon(file)
                                )}
                                <div className="flex-1 min-w-0">
                                    <p className="font-medium text-gray-800 dark:text-white truncate">{file.name}</p>
                                    <p className="text-xs text-gray-400">{formatSize(file.lfs?.size || file.size)}</p>
                                </div>
                                {file.type === 'directory' ? (
                                    <ChevronRight size={20} className="text-gray-400" />
                                ) : (
                                    <div className="flex items-center gap-1">
                                        <button
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                handleDownload(file);
                                            }}
                                            className="p-2 rounded hover:bg-gray-200 dark:hover:bg-gray-700"
                                            title="Download"
                                        >
                                            <Download size={18} className="text-gray-500" />
                                        </button>
                                        <button
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                handleDelete(file.path);
                                            }}
                                            className="p-2 rounded hover:bg-red-100 dark:hover:bg-red-900/30"
                                            title="Delete"
                                        >
                                            <Trash2 size={18} className="text-red-500" />
                                        </button>
                                    </div>
                                )}
                            </div>
                        ))}
                    </div>
                ) : (
                    // Grid View
                    <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-3">
                        {currentPath && (
                            <button
                                onClick={navigateUp}
                                className="flex flex-col items-center justify-center p-4 rounded-xl hover:bg-gray-100 dark:hover:bg-gray-800"
                            >
                                <ArrowLeft size={32} className="text-gray-400 mb-2" />
                                <span className="text-xs text-gray-500">..</span>
                            </button>
                        )}

                        {filteredFiles.map((file) => (
                            <div
                                key={file.path}
                                onClick={() => handleFileClick(file)}
                                className={`flex flex-col items-center justify-center p-4 rounded-xl cursor-pointer transition-colors ${selectedFiles.has(file.path)
                                    ? 'bg-blue-50 dark:bg-blue-900/30 border border-blue-200 dark:border-blue-700'
                                    : 'hover:bg-gray-100 dark:hover:bg-gray-800'
                                    }`}
                            >
                                <div className="mb-2">{getFileIcon(file)}</div>
                                <p className="text-xs text-center text-gray-700 dark:text-gray-200 truncate w-full">
                                    {file.name}
                                </p>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {/* New Folder Modal */}
            {showNewFolderModal && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
                    <div className="bg-white dark:bg-surface-dark rounded-2xl p-6 w-full max-w-sm">
                        <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-4">New Folder</h3>
                        <input
                            type="text"
                            value={newFolderName}
                            onChange={(e) => setNewFolderName(e.target.value)}
                            placeholder="Folder name"
                            className="w-full p-3 border border-gray-200 dark:border-gray-700 rounded-xl bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-white mb-4 focus:ring-2 focus:ring-blue-500 outline-none"
                            autoFocus
                        />
                        <div className="flex gap-3">
                            <button
                                onClick={() => {
                                    setShowNewFolderModal(false);
                                    setNewFolderName('');
                                }}
                                className="flex-1 py-3 text-gray-600 dark:text-gray-300 font-medium rounded-xl hover:bg-gray-100 dark:hover:bg-gray-800"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={handleCreateFolder}
                                disabled={!newFolderName.trim()}
                                className="flex-1 py-3 bg-blue-600 text-white font-medium rounded-xl hover:bg-blue-700 disabled:opacity-50"
                            >
                                Create
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Preview Modal */}
            {previewFile && (
                <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4">
                    <div className="relative bg-white dark:bg-surface-dark rounded-2xl overflow-hidden max-h-[85vh]">
                        {/* Close Button */}
                        <button
                            onClick={() => setPreviewFile(null)}
                            className="absolute top-3 right-3 z-10 p-2 bg-black/50 hover:bg-black/70 rounded-full text-white transition-colors"
                        >
                            <X size={20} />
                        </button>

                        {/* Preview Content */}
                        <div className="flex items-center justify-center bg-gray-900">
                            {isPreviewable(previewFile) === 'video' ? (
                                <video
                                    src={getPreviewUrl(previewFile)}
                                    controls
                                    autoPlay
                                    className="max-h-[70vh] w-auto"
                                />
                            ) : (
                                <img
                                    src={getPreviewUrl(previewFile)}
                                    alt={previewFile.name}
                                    className="max-h-[70vh] w-auto"
                                />
                            )}
                        </div>

                        {/* File Name */}
                        <div className="p-4 border-t border-gray-200 dark:border-gray-700">
                            <p className="text-center text-gray-700 dark:text-gray-200 font-medium truncate">
                                {previewFile.name}
                            </p>
                            <p className="text-center text-xs text-gray-500 dark:text-gray-400 mt-1">
                                {formatSize(previewFile.lfs?.size || previewFile.size)}
                            </p>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default FileManagerScreen;
