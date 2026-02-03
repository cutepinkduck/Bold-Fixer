import React from 'react';
import { Trash2 } from 'lucide-react';

interface EditorPaneProps {
  label: React.ReactNode;
  value: string;
  onChange?: (value: string) => void;
  readOnly?: boolean;
  placeholder?: string;
  onClear?: () => void;
  mode?: 'edit' | 'preview';
  actions?: React.ReactNode;
}

export const EditorPane: React.FC<EditorPaneProps> = ({
  label,
  value,
  onChange,
  readOnly = false,
  placeholder,
  onClear,
  mode = 'edit',
  actions,
}) => {
  return (
    <div className="flex flex-col h-full bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
      <div className="flex items-center justify-between px-3 py-2 border-b border-gray-100 bg-gray-50/50 min-h-[52px]">
        <div className="text-sm font-semibold text-gray-700 leading-tight">
          {label}
        </div>
        <div className="flex items-center space-x-2">
          {actions}
          {onClear && (
            <button
              onClick={onClear}
              className="p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-md transition-colors"
              title="Clear content"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
      {/* 
         Removed 'overflow-auto' from this wrapper to prevent double scrollbars.
         The textarea handles its own scroll, and the preview div below gets its own overflow-auto.
         min-h-0 is crucial for nested flex scrolling.
      */}
      <div className="flex-1 relative min-h-0">
        {mode === 'preview' ? (
          <div 
            className="w-full h-full p-4 pb-32 overflow-auto prose prose-sm max-w-none prose-p:my-1 prose-headings:my-2 prose-ul:my-1 bg-white"
            dangerouslySetInnerHTML={{ __html: value }}
          />
        ) : (
          <textarea
            className={`w-full h-full p-4 pb-32 resize-none focus:outline-none font-mono text-sm leading-relaxed ${
              readOnly ? 'bg-gray-50 text-gray-800' : 'bg-white text-gray-900'
            }`}
            value={value}
            onChange={(e) => onChange?.(e.target.value)}
            readOnly={readOnly}
            placeholder={placeholder}
            spellCheck={false}
          />
        )}
      </div>
    </div>
  );
};