
export interface LogEntry {
    timestamp: string;
    level: 'info' | 'warn' | 'error' | 'debug';
    message: string;
    data?: any;
}

const MAX_LOGS = 500;
const STORAGE_KEY = 'nexus_app_logs';

class LoggerService {
    private logs: LogEntry[] = [];
    private isSaving = false;
    private originalConsole = {
        log: console.log,
        warn: console.warn,
        error: console.error,
        debug: console.debug
    };

    constructor() {
        this.loadLogs();
    }

    // Hook into console methods to capture logs globally
    public init() {
        console.log = (...args) => {
            this.addLog('info', args);
            this.originalConsole.log(...args);
        };

        console.warn = (...args) => {
            this.addLog('warn', args);
            this.originalConsole.warn(...args);
        };

        console.error = (...args) => {
            this.addLog('error', args);
            this.originalConsole.error(...args);
        };

        console.debug = (...args) => {
            this.addLog('debug', args);
            this.originalConsole.debug(...args);
        };

        // Capture unhandled errors
        window.addEventListener('error', (event) => {
            this.addLog('error', [`[Uncaught Exception] ${event.message}`, event.error]);
        });

        window.addEventListener('unhandledrejection', (event) => {
            this.addLog('error', [`[Unhandled Promise Rejection]`, event.reason]);
        });

        this.log('info', 'Logger Service Initialized 🚀');
    }

    private addLog(level: LogEntry['level'], args: any[]) {
        // Convert args to string or keep as objects for viewer
        // Use a safe stringify for complex objects to avoid circular deps
        const message = args.map(arg => {
            if (typeof arg === 'object') {
                try {
                    return JSON.stringify(arg);
                } catch (e) {
                    return '[Circular/Unserializable Object]';
                }
            }
            return String(arg);
        }).join(' ');

        // Truncate massively long logs to prevent UI freeze
        const finalMessage = message.length > 2000 ? message.substring(0, 2000) + '...[TRUNCATED_BY_LOGGER]' : message;

        const entry: LogEntry = {
            timestamp: new Date().toISOString(),
            level,
            message: finalMessage
        };

        this.logs.unshift(entry); // Add to top
        if (this.logs.length > MAX_LOGS) {
            this.logs.pop();
        }

        // Persist to localStorage periodically or on critical error?
        // For now, let's persist every log but debounced could be better.
        // Given the importance of "seeing errors", simple persist is fine for MVP.
        // Optimization: Saving just the last 100 on every write
        this.saveLogs();
    }

    private saveLogs() {
        if (this.isSaving) return;
        this.isSaving = true;
        // Debounce save to 1s
        setTimeout(() => {
            try {
                localStorage.setItem(STORAGE_KEY, JSON.stringify(this.logs.slice(0, 100)));
            } catch (e) {
                // Storage full?
                this.originalConsole.error('Failed to save logs to storage', e);
            }
            this.isSaving = false;
        }, 1000);
    }

    private loadLogs() {
        try {
            const saved = localStorage.getItem(STORAGE_KEY);
            if (saved) {
                this.logs = JSON.parse(saved);
            }
        } catch (e) {
            this.logs = [];
        }
    }

    public getLogs(): LogEntry[] {
        return this.logs;
    }

    public clearLogs() {
        this.logs = [];
        localStorage.removeItem(STORAGE_KEY);
        this.originalConsole.log('Logs Cleared');
    }

    // Manual log method if needed
    public log(level: LogEntry['level'], ...args: any[]) {
        this.addLog(level, args);
        // Also print to original console to ensure devs see it
        if (level === 'info') this.originalConsole.log(...args);
        if (level === 'warn') this.originalConsole.warn(...args);
        if (level === 'error') this.originalConsole.error(...args);
        if (level === 'debug') this.originalConsole.debug(...args);
    }
}

export const logger = new LoggerService();
