
import React, { useState } from 'react';

interface KanjiInputProps {
  onSearch: (kanji: string) => void;
  isLoading: boolean;
}

const KanjiInput: React.FC<KanjiInputProps> = ({ onSearch, isLoading }) => {
  const [input, setInput] = useState('');
  const [error, setError] = useState('');

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    // Allow only a single character
    if (value.length > 1) {
      setInput(value.charAt(value.length - 1));
    } else {
      setInput(value);
    }
    if (error) setError('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    // Use a regex to check if it's a CJK Unified Ideograph (a Kanji character)
    const kanjiRegex = /[\u4e00-\u9faf]/;
    if (!input) {
      setError('Please enter a Kanji character.');
    } else if (!kanjiRegex.test(input)) {
      setError('Please enter a valid Kanji character.');
    } else {
      onSearch(input);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="w-full max-w-lg mx-auto">
      <div className="flex items-center bg-white dark:bg-slate-800 border-2 border-slate-300 dark:border-slate-600 rounded-full shadow-lg overflow-hidden">
        <input
          type="text"
          value={input}
          onChange={handleInputChange}
          placeholder="Enter a single Kanji character, e.g., 愛"
          className="text-lg appearance-none bg-transparent border-none w-full text-slate-700 dark:text-slate-200 mr-3 py-3 px-6 leading-tight focus:outline-none placeholder-slate-400"
          disabled={isLoading}
        />
        <button
          type="submit"
          className="flex-shrink-0 bg-sky-500 hover:bg-sky-600 border-sky-500 hover:border-sky-600 text-sm border-4 text-white py-3 px-6 rounded-full transition-colors duration-300 disabled:bg-slate-400 disabled:border-slate-400 disabled:cursor-not-allowed"
          disabled={isLoading}
        >
          {isLoading ? 'Searching...' : 'Search'}
        </button>
      </div>
      {error && <p className="text-red-500 text-sm mt-2 text-center">{error}</p>}
    </form>
  );
};

export default KanjiInput;
