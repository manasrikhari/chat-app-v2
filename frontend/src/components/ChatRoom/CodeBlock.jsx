import { Check, Copy } from 'lucide-react';
import { useState } from 'react';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { oneDark, oneLight } from 'react-syntax-highlighter/dist/esm/styles/prism';

// ✅ Alternative CodeBlock without SyntaxHighlighter borders
const CodeBlock = ({ language, children, isDarkMode }) => {
    const [copied, setCopied] = useState(false);

    const copyCode = () => {
        navigator.clipboard.writeText(children);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    return (
        <div className="bg-gray-50 dark:bg-gray-900 my-3 rounded-lg overflow-hidden">
            {/* Header */}
            <div className="flex justify-between items-center bg-gray-600 dark:bg-gray-800 px-4 py-2">
                <span className="font-mono font-medium text-gray-300 dark:text-gray-400 text-xs">
                    {language}
                </span>
                <button
                    onClick={copyCode}
                    className="flex items-center space-x-1 text-gray-300 hover:text-gray-900 dark:hover:text-gray-200 dark:text-gray-400 text-xs transition-colors"
                >
                    {copied ? (
                        <>
                            <Check size={12} />
                            <span>Copied!</span>
                        </>
                    ) : (
                        <>
                            <Copy size={12} />
                            <span>Copy</span>
                        </>
                    )}
                </button>
            </div>

            {/* Code content wrapper with border override */}
            <div style={{ border: 'none', outline: 'none', boxShadow: 'none' }}>
                <SyntaxHighlighter
                    style={isDarkMode ? oneDark : oneLight}
                    language={language}
                    PreTag="div"
                    className="text-sm"
                    customStyle={{
                        margin: 0,
                        padding: '1rem',
                        background: 'transparent',
                        border: 'none !important',
                        outline: 'none !important',
                        boxShadow: 'none !important',
                        borderRadius: 0,
                    }}
                    wrapLongLines={true}
                    showLineNumbers={false}
                    codeTagProps={{
                        style: {
                            border: 'none !important',
                            outline: 'none !important',
                            boxShadow: 'none !important',
                            background: 'transparent',
                        }
                    }}
                    preTagProps={{
                        style: {
                            border: 'none !important',
                            outline: 'none !important',
                            boxShadow: 'none !important',
                            background: 'transparent',
                        }
                    }}
                >
                    {children}
                </SyntaxHighlighter>
            </div>
        </div>
    );
};

export default CodeBlock;