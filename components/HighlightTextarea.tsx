import React, { useState, useRef, useEffect } from 'react';

interface HighlightTextareaProps {
    value: string;
    onChange: (value: string) => void;
    placeholder?: string;
    className?: string; // Additional classes for wrapper
    validKeywords?: string[]; // ['niche', 'nicheDetails']
    height?: string; // 'h-32'
}

const HighlightTextarea: React.FC<HighlightTextareaProps> = ({
    value,
    onChange,
    placeholder,
    className = "",
    validKeywords = ['niche', 'nicheDetails', 'topic', 'memoryContext'],
    height = "h-32"
}) => {
    const [scrollTop, setScrollTop] = useState(0);
    const textareaRef = useRef<HTMLTextAreaElement>(null);
    const backdropRef = useRef<HTMLDivElement>(null);

    // Sync scrolling
    const handleScroll = () => {
        if (textareaRef.current) {
            setScrollTop(textareaRef.current.scrollTop);
            if (backdropRef.current) {
                backdropRef.current.scrollTop = textareaRef.current.scrollTop;
            }
        }
    };

    // Highlighting Logic
    const getHighlightedText = (text: string) => {
        if (!text) return <span className="text-gray-400 opacity-50">{placeholder}</span>;

        // Split by regex that captures exact {{keyword}} matches
        const parts = text.split(/(\{\{[a-zA-Z0-9_]+\}\})/g);

        return parts.map((part, index) => {
            // Check if this part is a valid placeholder
            const match = part.match(/^\{\{([a-zA-Z0-9_]+)\}\}$/);
            if (match) {
                const keyword = match[1];
                if (validKeywords.includes(keyword)) {
                    return (
                        <span key={index} className="text-green-500 font-bold bg-green-500/10 rounded px-1">
                            {part}
                        </span>
                    );
                }
            }
            return <span key={index}>{part}</span>;
        });
    };

    return (
        <div className={`relative w-full ${height} ${className} font-mono text-xs md:text-sm`}>
            {/* Backdrop (Highlighter) */}
            <div
                ref={backdropRef}
                className="absolute inset-0 pointer-events-none p-3 whitespace-pre-wrap rounded-lg border border-transparent text-transparent bg-white dark:bg-gray-800 overflow-hidden"
                style={{ color: 'transparent', zIndex: 1 }}
                aria-hidden="true"
            >
                {/* We render the text with highlights, but text itself is transparent so textarea shows through? 
            Actually, standard trick is:
            Backdrop has: color: transparent (for non-highlighted), but spans have color.
            Textarea has: color: transparent, caret-color: black.
            
            Let's try standard approach:
            Backdrop: Visible text and colors.
            Textarea: Fully Transparent text, opaque caret.
        */}
                <div className="text-gray-900 dark:text-white" style={{ wordBreak: 'break-word' }}>
                    {getHighlightedText(value)}
                    {/* Trailing newline support */}
                    {value.endsWith('\n') && <br />}
                </div>
            </div>

            {/* Editor (Textarea) */}
            <textarea
                ref={textareaRef}
                value={value}
                onChange={(e) => onChange(e.target.value)}
                onScroll={handleScroll}
                className="absolute inset-0 w-full h-full p-3 bg-transparent border border-gray-200 dark:border-gray-700 rounded-lg outline-none resize-none focus:border-blue-500 transition-colors leading-normal"
                style={{
                    color: 'transparent',
                    caretColor: 'var(--caret-color, gray)', // We need dynamic caret color for dark/light
                    zIndex: 2,
                    wordBreak: 'break-word'
                }}
                spellCheck={false}
            />

            {/* Style Helper for Caret */}
            <style>{`
        .dark textarea { --caret-color: white; }
        textarea { --caret-color: black; }
      `}</style>
        </div>
    );
};

export default HighlightTextarea;
