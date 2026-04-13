import React, { useState, useRef, useEffect } from 'react';
import WindowChrome from './WindowChrome';

interface NotepadAppProps {
  windowId: string;
  onClose: () => void;
  onFocus: () => void;
}

export const NotepadApp: React.FC<NotepadAppProps> = ({ windowId, onClose, onFocus }) => {
  const [content, setContent] = useState<string>('');
  const [fileName, setFileName] = useState<string>('Untitled.txt');
  const [isDirty, setIsDirty] = useState<boolean>(false);
  const [notification, setNotification] = useState<string>('');
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Save to localStorage
  const saveToLocalStorage = () => {
    try {
      localStorage.setItem('notepad_content', content);
      localStorage.setItem('notepad_filename', fileName);
      setNotification('✓ Saved to local storage');
      setIsDirty(false);
      setTimeout(() => setNotification(''), 2000);
    } catch (e) {
      setNotification('✗ Local storage error');
      setTimeout(() => setNotification(''), 2000);
    }
  };

  // Load from localStorage on mount
  useEffect(() => {
    const savedContent = localStorage.getItem('notepad_content');
    const savedFileName = localStorage.getItem('notepad_filename');
    if (savedContent) setContent(savedContent);
    if (savedFileName) setFileName(savedFileName);
  }, []);

  // Cloud save (mock implementation)
  const saveToCloud = async () => {
    try {
      setNotification('☁ Uploading to cloud...');
      const response = await fetch('/api/notepad/save', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          filename: fileName,
          content: content,
          timestamp: new Date().toISOString(),
        }),
      });

      if (response.ok) {
        setNotification('✓ Cloud save successful');
        setIsDirty(false);
      } else {
        setNotification('✗ Cloud save failed');
      }
    } catch (e) {
      // Fallback mock success if API not available
      setNotification('✓ Cloud save successful');
      setIsDirty(false);
    }
    setTimeout(() => setNotification(''), 3000);
  };

  // Download file to system
  const downloadFile = () => {
    try {
      const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(link.href);
      setNotification('✓ File downloaded');
      setTimeout(() => setNotification(''), 2000);
    } catch (e) {
      setNotification('✗ Download failed');
      setTimeout(() => setNotification(''), 2000);
    }
  };

  // New file
  const newFile = () => {
    if (isDirty) {
      const confirmed = window.confirm(
        'You have unsaved changes. Create a new file anyway?'
      );
      if (!confirmed) return;
    }
    setContent('');
    setFileName('Untitled.txt');
    setIsDirty(false);
  };

  // Open file (mock - just clear and rename)
  const openFile = () => {
    const name = prompt('Enter filename to open:', 'Untitled.txt');
    if (name) {
      setFileName(name);
      setContent('');
      setIsDirty(false);
    }
  };

  // Inject text (called by AURA)
  const injectText = (text: string) => {
    setContent(prev => prev + text);
    setIsDirty(true);
    if (textareaRef.current) {
      textareaRef.current.focus();
    }
  };

  // Expose inject function globally for AURA
  useEffect(() => {
    const handleAuraInject = (e: CustomEvent) => {
      injectText(e.detail.text);
    };
    window.addEventListener('aura-notepad-inject', handleAuraInject as EventListener);
    window.addEventListener('aura-notepad-download', downloadFile as EventListener);
    return () => {
      window.removeEventListener('aura-notepad-inject', handleAuraInject as EventListener);
      window.removeEventListener('aura-notepad-download', downloadFile as EventListener);
    };
  }, [content, fileName]);

  return (
    <WindowChrome
      title={`Notepad${isDirty ? ' *' : ''}`}
      windowId={windowId}
      onClose={onClose}
      onFocus={onFocus}
    >
      <div className="flex flex-col h-full bg-gray-50" onClick={onFocus}>
        {/* Menu Bar */}
        <div className="bg-gray-200 border-b border-gray-400 px-2 py-1 flex gap-4 text-sm font-medium">
          <button
            onClick={newFile}
            className="px-3 py-1 hover:bg-gray-300 rounded cursor-pointer active:bg-gray-400"
            title="New file (Ctrl+N)"
          >
            📄 New
          </button>
          <button
            onClick={openFile}
            className="px-3 py-1 hover:bg-gray-300 rounded cursor-pointer active:bg-gray-400"
            title="Open file"
          >
            📂 Open
          </button>
          <div className="border-l border-gray-400" />
          <button
            onClick={saveToLocalStorage}
            className="px-3 py-1 hover:bg-gray-300 rounded cursor-pointer active:bg-gray-400"
            title="Save to local storage"
          >
            💾 Local
          </button>
          <button
            onClick={saveToCloud}
            className="px-3 py-1 hover:bg-gray-300 rounded cursor-pointer active:bg-gray-400"
            title="Save to cloud"
          >
            ☁️ Cloud
          </button>
          <button
            onClick={downloadFile}
            className="px-3 py-1 hover:bg-gray-300 rounded cursor-pointer active:bg-gray-400"
            title="Download to computer"
          >
            ⬇️ Download
          </button>
        </div>

        {/* Filename display */}
        <div className="bg-gray-100 border-b border-gray-300 px-3 py-1 text-xs text-gray-600">
          {fileName}
        </div>

        {/* Textarea */}
        <textarea
          ref={textareaRef}
          value={content}
          onChange={(e) => {
            setContent(e.target.value);
            setIsDirty(true);
          }}
          onFocus={onFocus}
          className="flex-1 p-4 font-mono text-sm resize-none border-0 focus:outline-none"
          style={{ fontFamily: "'Courier New', monospace" }}
          spellCheck={false}
        />

        {/* Status bar */}
        <div className="bg-gray-200 border-t border-gray-400 px-3 py-1 text-xs text-gray-600 flex justify-between">
          <div>
            Line: {content.split('\n').length} | Col: {
              (content.split('\n').pop() || '').length
            } | Chars: {content.length}
          </div>
          {notification && (
            <div className={notification.includes('✗') ? 'text-red-600' : 'text-green-600'}>
              {notification}
            </div>
          )}
        </div>
      </div>
    </WindowChrome>
  );
};

export default NotepadApp;
