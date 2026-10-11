import { useState } from 'react';

export default function TagInput({ tags = [], onChange, placeholder = '输入后按回车添加', suggestions = [] }) {
  const [input, setInput] = useState('');

  const addTag = (tag) => {
    const t = tag.trim();
    if (t && !tags.includes(t)) {
      onChange([...tags, t]);
    }
    setInput('');
  };

  const removeTag = (idx) => {
    onChange(tags.filter((_, i) => i !== idx));
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      addTag(input);
    } else if (e.key === 'Backspace' && !input && tags.length > 0) {
      removeTag(tags.length - 1);
    }
  };

  const filteredSuggestions = suggestions.filter(
    (s) => !tags.includes(s) && s.toLowerCase().includes(input.toLowerCase())
  );

  return (
    <div>
      <div className="flex flex-wrap gap-2 p-2 border border-gray-200 rounded-lg bg-white min-h-[42px] focus-within:border-jutu-400 focus-within:ring-2 focus-within:ring-jutu-100 transition-all">
        {tags.map((tag, idx) => (
          <span
            key={idx}
            className="inline-flex items-center gap-1 px-2.5 py-1 bg-jutu-50 text-jutu-700 rounded-md text-sm font-medium border border-jutu-200"
          >
            {tag}
            <button
              onClick={() => removeTag(idx)}
              className="text-jutu-400 hover:text-jutu-600"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M18 6L6 18M6 6l12 12" />
              </svg>
            </button>
          </span>
        ))}
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={tags.length === 0 ? placeholder : ''}
          className="flex-1 min-w-[120px] outline-none text-sm bg-transparent"
        />
      </div>
      {filteredSuggestions.length > 0 && input && (
        <div className="mt-1 flex flex-wrap gap-1">
          {filteredSuggestions.slice(0, 5).map((s) => (
            <button
              key={s}
              onClick={() => addTag(s)}
              className="px-2 py-0.5 text-xs bg-gray-50 text-gray-600 rounded border border-gray-200 hover:bg-jutu-50 hover:text-jutu-600 hover:border-jutu-200 transition-all"
            >
              + {s}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
