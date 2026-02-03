import React, { useState, useCallback, useMemo, useEffect, useRef } from 'react';
import { EditorPane } from './EditorPane';
import { Button } from './Button';
import { fixMarkdownBold } from '../services/geminiService';
import { ArrowRight, Wand2, AlertCircle, Copy, FileText, Check, Edit, Eye, Trash2 } from 'lucide-react';
import { LoadingState } from '../types';
import { marked } from 'marked';
import DOMPurify from 'dompurify';

// Declare KaTeX on window
declare global {
  interface Window {
    katex: any;
    renderMathInElement: (element: HTMLElement, options?: any) => void;
  }
}

// Helper to detect and wrap common LaTeX commands if delimiters are missing
const autoWrapLatex = (text: string): string => {
  const latexKeywords = ['\\\\frac', '\\\\sqrt', '\\\\pm', '\\\\sum', '\\\\int', '\\\\prod', '\\\\neq', '\\\\leq', '\\\\geq', '\\\\infty', '\\\\cdot', '\\\\times'];
  const regex = new RegExp(`(${latexKeywords.join('|')})`);
  
  return text.split('\n').map(line => {
    if (line.includes('$') || line.includes('\\(') || line.includes('\\[')) return line;
    if (/^\s*([-*+]|\d+\.|#|>)\s/.test(line)) return line;
    if (line.includes('`')) return line;
    
    let content = line;
    const boldMatch = line.match(/^\s*\*\*(.*)\*\*\s*$/);
    if (boldMatch) {
        content = boldMatch[1];
    }

    if (regex.test(content)) {
       return `$$ ${content} $$`;
    }
    return line;
  }).join('\n');
};

const processTextWithMathProtection = (text: string) => {
  const mathStore: string[] = [];
  
  // Protect block math $$...$$
  let protectedText = text.replace(/\$\$([\s\S]*?)\$\$/g, (match) => {
      mathStore.push(match);
      return `%%%MATH${mathStore.length - 1}%%%`;
  });

  // Protect inline math $...$
  protectedText = protectedText.replace(/\$([^$\n]+?)\$/g, (match) => {
      mathStore.push(match);
      return `%%%MATH${mathStore.length - 1}%%%`;
  });
  
  // Protect \[...\]
  protectedText = protectedText.replace(/\\\[([\s\S]*?)\\\]/g, (match) => {
      mathStore.push(match);
      return `%%%MATH${mathStore.length - 1}%%%`;
  });

  // Protect \(...\)
  protectedText = protectedText.replace(/\\\(([\s\S]*?)\\\)/g, (match) => {
      mathStore.push(match);
      return `%%%MATH${mathStore.length - 1}%%%`;
  });

  return { protectedText, mathStore };
};

const restoreMath = (html: string, mathStore: string[], katexOptions: any = {}) => {
  return html.replace(/%%%MATH(\d+)%%%/g, (match, index) => {
      const original = mathStore[parseInt(index, 10)];
      
      // If KaTeX is available, render it immediately to HTML string
      if (typeof window !== 'undefined' && window.katex) {
        try {
          let content = original;
          let displayMode = false;

          if (original.startsWith('$$')) {
            content = original.slice(2, -2);
            displayMode = true;
          } else if (original.startsWith('\\[')) {
             content = original.slice(2, -2);
             displayMode = true;
          } else if (original.startsWith('$')) {
            content = original.slice(1, -1);
            displayMode = false;
          } else if (original.startsWith('\\(')) {
             content = original.slice(2, -2);
             displayMode = false;
          }

          return window.katex.renderToString(content, {
            displayMode: displayMode,
            throwOnError: false,
            ...katexOptions
          });
        } catch (e) {
          console.error("KaTeX render error", e);
          return original;
        }
      }

      return original;
  });
};

export const MarkdownFixer: React.FC = () => {
  const [input, setInput] = useState('');
  const [output, setOutput] = useState('');
  const [status, setStatus] = useState<LoadingState>(LoadingState.IDLE);
  const [copyStatus, setCopyStatus] = useState<'markdown' | 'text' | null>(null);
  const [viewMode, setViewMode] = useState<'preview' | 'edit'>('preview');
  const [katexReady, setKatexReady] = useState(false);
  
  const previewContainerRef = useRef<HTMLDivElement>(null);

  // Check for KaTeX availability
  useEffect(() => {
    if (typeof window !== 'undefined' && window.katex) {
      setKatexReady(true);
    } else {
      const interval = setInterval(() => {
        if (typeof window !== 'undefined' && window.katex) {
          setKatexReady(true);
          clearInterval(interval);
        }
      }, 500);
      return () => clearInterval(interval);
    }
  }, []);

  const handleFix = useCallback(async () => {
    if (!input.trim()) return;

    setStatus(LoadingState.LOADING);
    setOutput(''); 
    setViewMode('preview');
    try {
      const wrapped = autoWrapLatex(input);
      const { protectedText, mathStore } = processTextWithMathProtection(wrapped);
      const fixedProtected = await fixMarkdownBold(protectedText);
      
      // Output state stores the Markdown text (with $$) for copying
      const rawRestored = fixedProtected.replace(/%%%MATH(\d+)%%%/g, (match, index) => {
          return mathStore[parseInt(index, 10)];
      });

      setOutput(rawRestored);
      setStatus(LoadingState.SUCCESS);
    } catch (error) {
      console.error(error);
      setStatus(LoadingState.ERROR);
    }
  }, [input]);

  // Convert output markdown to HTML for preview
  const previewHtml = useMemo(() => {
    if (!output) return '';
    try {
      // 1. Protect Math
      const { protectedText, mathStore } = processTextWithMathProtection(output);
      
      // 2. Parse Markdown
      const rawHtml = marked.parse(protectedText, { breaks: true }) as string;
      
      // 3. Sanitize (DOMPurify first)
      const sanitizedHtml = DOMPurify.sanitize(rawHtml);
      
      // 4. Restore Math (Rendering to HTML if KaTeX is ready)
      return restoreMath(sanitizedHtml, mathStore);
      
    } catch (e) {
      return '<p class="text-red-500">Error rendering preview.</p>';
    }
  }, [output, katexReady]); // Depend on katexReady to trigger re-render when script loads

  const copyToClipboardRaw = useCallback((text: string, type: 'markdown' | 'text') => {
    if (!text) return;
    navigator.clipboard.writeText(text);
    setCopyStatus(type);
    setTimeout(() => setCopyStatus(null), 2000);
  }, []);

  const handleCopyRichText = useCallback(async () => {
    if (!output) return;

    try {
      // 1. Re-generate HTML specifically for clipboard with MathML output
      // This ensures that when pasted into Word/Notion, the math is treated as MathML or Text
      // rather than broken HTML/CSS structures.
      const { protectedText, mathStore } = processTextWithMathProtection(output);
      const rawHtml = marked.parse(protectedText, { breaks: true }) as string;
      const sanitizedHtml = DOMPurify.sanitize(rawHtml);
      
      // Use 'mathml' output for portability
      const clipboardHtml = restoreMath(sanitizedHtml, mathStore, { output: 'mathml' });

      const tempDiv = document.createElement('div');
      tempDiv.innerHTML = clipboardHtml;
      
      const plainText = tempDiv.innerText;
      const htmlBlob = new Blob([clipboardHtml], { type: 'text/html' });
      const textBlob = new Blob([plainText], { type: 'text/plain' });

      await navigator.clipboard.write([
        new ClipboardItem({
          'text/html': htmlBlob,
          'text/plain': textBlob,
        }),
      ]);

      setCopyStatus('text');
      setTimeout(() => setCopyStatus(null), 2000);
    } catch (err) {
      console.error('Rich text copy failed:', err);
    }
  }, [output, copyToClipboardRaw]);

  // UI Helper for Action Buttons
  const ActionButton = ({ onClick, disabled, isActive, icon, labelTop, labelBottom, activeClass = 'bg-gray-100 text-gray-900 ring-1 ring-gray-200' }: any) => (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`flex items-center px-2 py-1 rounded-lg transition-all border border-transparent ${
        isActive 
          ? activeClass 
          : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900 disabled:opacity-40 disabled:hover:bg-transparent'
      }`}
    >
      <div className="mr-1.5 p-1 rounded-md bg-white shadow-sm border border-gray-100">
        {icon}
      </div>
      <div className="flex flex-col items-start leading-none">
        <span className="text-[11px] font-bold text-gray-800 mb-[2px]">{labelTop}</span>
        <span className="text-[10px] text-gray-500 font-medium">{labelBottom}</span>
      </div>
    </button>
  );

  return (
    <div className="flex flex-col h-[calc(100vh-8rem)] min-h-[500px] w-full max-w-7xl mx-auto p-4 gap-4">
      <div className="md:hidden flex justify-end">
        <Button onClick={handleFix} isLoading={status === LoadingState.LOADING} disabled={!input.trim()} icon={<Wand2 className="w-4 h-4" />}>
          수정 실행
        </Button>
      </div>

      <div className="flex-1 flex flex-col md:flex-row gap-4 h-full relative">
        <div className="flex-1 h-1/2 md:h-full min-h-[200px]">
          <EditorPane
            label={<div className="flex flex-col"><span className="text-xs text-gray-500 font-medium">Original</span><span className="font-bold">입력 (Markdown)</span></div>}
            value={input}
            onChange={setInput}
            onClear={() => setInput('')}
            mode="edit"
            placeholder=""
          />
        </div>

        <div className="hidden md:flex flex-col justify-center items-center z-10">
          <div className="bg-white p-1 rounded-full shadow-sm border border-gray-100">
            <Button
              variant="primary"
              className="rounded-full w-12 h-12 !px-0 flex items-center justify-center hover:scale-110 transition-transform"
              onClick={handleFix}
              disabled={!input.trim()}
              isLoading={status === LoadingState.LOADING}
              title="Fix Formatting"
            >
              {!status.match(LoadingState.LOADING) && <ArrowRight className="w-5 h-5" />}
            </Button>
          </div>
        </div>

        <div className="flex-1 h-1/2 md:h-full min-h-[200px]">
           <div className="flex flex-col h-full bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
             <div className="flex items-center justify-between px-3 py-2 border-b border-gray-100 bg-gray-50/50 min-h-[52px]">
               <div className="text-sm font-semibold text-gray-700 leading-tight">
                 <div className="flex flex-col">
                   <span className="text-xs text-gray-500 font-medium">Result</span>
                   <span className="font-bold">
                     {viewMode === 'preview' ? "결과 (미리보기)" : "결과 (수정 모드)"}
                   </span>
                 </div>
               </div>
               <div className="flex items-center space-x-2">
                 <div className="flex items-center gap-1">
                   <ActionButton onClick={() => setViewMode(prev => prev === 'preview' ? 'edit' : 'preview')} icon={viewMode === 'preview' ? <Edit className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />} labelTop="직접" labelBottom="수정" />
                   <div className="w-px h-6 bg-gray-200 mx-1 self-center" />
                   <ActionButton onClick={handleCopyRichText} disabled={!output} isActive={copyStatus === 'text'} activeClass="bg-blue-50 text-blue-700 ring-1 ring-blue-200" icon={copyStatus === 'text' ? <Check className="w-3.5 h-3.5 text-blue-600"/> : <FileText className="w-3.5 h-3.5"/>} labelTop="텍스트" labelBottom="복사" />
                   <ActionButton onClick={() => copyToClipboardRaw(output, 'markdown')} disabled={!output} isActive={copyStatus === 'markdown'} activeClass="bg-green-50 text-green-700 ring-1 ring-green-200" icon={copyStatus === 'markdown' ? <Check className="w-3.5 h-3.5 text-green-600"/> : <Copy className="w-3.5 h-3.5"/>} labelTop="마크다운" labelBottom="복사" />
                 </div>
                 <div className="w-px h-6 bg-gray-200 mx-1 self-center" />
                 <button
                    onClick={() => setOutput('')}
                    disabled={!output}
                    className="p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-md transition-colors disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-gray-400"
                    title="Clear content"
                    style={{display: output ? 'block' : 'none'}}
                 >
                    <Trash2 className="w-4 h-4" />
                 </button>
               </div>
             </div>
             <div className="flex-1 relative min-h-0">
               {viewMode === 'preview' ? (
                 <div 
                   ref={previewContainerRef}
                   /* 
                      Aggressive spacing reset:
                      prose-p:my-0 : remove paragraph margins
                      prose-ul:my-0 / prose-ol:my-0 : remove list container margins
                      prose-li:my-0 : remove list item margins
                      [&_ul]:my-0 : enforce zero margin on nested lists via arbitrary selector
                   */
                   className="w-full h-full p-4 pb-32 overflow-auto prose prose-sm max-w-none prose-headings:my-2 prose-p:my-0 prose-ul:my-0 prose-ol:my-0 prose-li:my-0 [&_li>p]:my-0 [&_ul]:my-0 [&_ol]:my-0 bg-white"
                   dangerouslySetInnerHTML={{ __html: previewHtml }}
                 />
               ) : (
                 <textarea
                   className="w-full h-full p-4 pb-32 resize-none focus:outline-none font-mono text-sm leading-relaxed bg-white text-gray-900"
                   value={output}
                   onChange={(e) => setOutput(e.target.value)}
                   spellCheck={false}
                 />
               )}
             </div>
           </div>
        </div>
      </div>
      
      {status === LoadingState.ERROR && (
        <div className="absolute bottom-6 left-1/2 transform -translate-x-1/2 bg-red-50 text-red-600 px-4 py-2 rounded-lg shadow-lg border border-red-100 flex items-center text-sm animate-fade-in-up">
          <AlertCircle className="w-4 h-4 mr-2" />
          오류가 발생했습니다. 다시 시도해주세요.
        </div>
      )}
    </div>
  );
};