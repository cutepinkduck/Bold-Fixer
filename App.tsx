import React from 'react';
import { MarkdownFixer } from './components/MarkdownFixer';
import { Bold, Zap } from 'lucide-react';

const App: React.FC = () => {
  return (
    <div className="min-h-screen bg-gray-50 text-gray-900 flex flex-col">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="bg-blue-600 p-2 rounded-lg">
              <Bold className="w-5 h-5 text-white" strokeWidth={3} />
            </div>
            <div>
              <h1 className="text-xl font-bold text-gray-900 tracking-tight">Bold Fixer</h1>
              <p className="text-xs text-gray-500 font-medium">마크다운 굵은 글씨 오류 해결 도구</p>
            </div>
          </div>
          
          <div className="flex items-center space-x-4">
             <div className="hidden sm:flex items-center px-3 py-1 bg-green-50 text-green-700 rounded-full text-xs font-semibold">
                <Zap className="w-3 h-3 mr-1.5" />
                Local Mode
             </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full flex flex-col items-center p-2 sm:p-6">
        <div className="w-full max-w-screen-2xl">
           <MarkdownFixer />
        </div>
      </main>
      
      {/* Footer */}
      <footer className="py-4 text-center text-xs text-gray-400">
        <p>&copy; {new Date().getFullYear()} Bold Fixer. Running locally.</p>
      </footer>
    </div>
  );
};

export default App;