import React, { useState, useCallback } from 'react';
import KanjiInput from './components/KanjiInput';
import KanjiDisplay from './components/KanjiDisplay';
import LoadingSpinner from './components/icons/LoadingSpinner';
import type { KanjiInfo } from './types';
import { fetchKanjiInfo, generateKanjiImage } from './services/geminiService';

const App: React.FC = () => {
  const [kanji, setKanji] = useState<string | null>(null);
  const [kanjiData, setKanjiData] = useState<KanjiInfo | null>(null);
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [exampleImageUrls, setExampleImageUrls] = useState<(string | null)[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isImageLoading, setIsImageLoading] = useState<boolean>(false);
  const [areExampleImagesLoading, setAreExampleImagesLoading] = useState<boolean[]>([]);
  const [error, setError] = useState<string | null>(null);

  const handleSearch = useCallback(async (searchKanji: string) => {
    setIsLoading(true);
    setIsImageLoading(true);
    setError(null);
    setKanjiData(null);
    setImageUrl(null);
    setExampleImageUrls([]);
    setKanji(searchKanji);

    try {
      // Fetch text data first
      const data = await fetchKanjiInfo(searchKanji);
      setKanjiData(data);
      setIsLoading(false); // Main content is loaded

      // Concurrently fetch the main image and example images
      const imagePromises: Promise<string | null>[] = [
        generateKanjiImage(data.image_prompt).catch(err => {
            console.error("Failed to generate main image:", err);
            setError(prev => prev ? `${prev} & Failed to load main image.` : "Failed to generate main image.");
            return null; // Don't fail all if one fails
        }),
        ...data.examples.map(ex => generateKanjiImage(ex.image_prompt).catch(err => {
            console.error(`Failed to generate image for "${ex.word}":`, err);
            return null; // Return null on individual failure
        }))
      ];
      
      setIsImageLoading(true);
      setAreExampleImagesLoading(Array(data.examples.length).fill(true));

      const [mainImageUrl, ...exampleUrls] = await Promise.all(imagePromises);

      setImageUrl(mainImageUrl);
      setExampleImageUrls(exampleUrls);

    } catch (err) {
      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError('An unknown error occurred.');
      }
      setIsLoading(false);
      setKanjiData(null);
    } finally {
        setIsImageLoading(false);
        setAreExampleImagesLoading(prev => prev.map(() => false));
    }
  }, []);
  

  return (
    <div className="min-h-screen container mx-auto p-4 sm:p-6 lg:p-8">
      <header className="text-center my-8">
        <h1 className="text-4xl sm:text-5xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-sky-500 to-indigo-600">
          Kanji Explorer
        </h1>
        <p className="mt-2 text-lg text-slate-600 dark:text-slate-400">
          Unlock the world of Japanese characters with AI.
        </p>
      </header>

      <main>
        <KanjiInput onSearch={handleSearch} isLoading={isLoading} />
        
        <div className="mt-8 flex justify-center">
            {isLoading && <LoadingSpinner />}
        </div>
        
        {error && !kanjiData && (
          <div className="mt-8 text-center p-6 bg-red-100 dark:bg-red-900/30 border border-red-400 text-red-700 dark:text-red-300 rounded-lg max-w-lg mx-auto">
            <p className="font-semibold">Oops! Something went wrong.</p>
            <p>{error}</p>
          </div>
        )}
        
        {kanjiData && kanji && (
          <KanjiDisplay 
            kanji={kanji}
            data={kanjiData} 
            imageUrl={imageUrl}
            isImageLoading={isImageLoading}
            exampleImageUrls={exampleImageUrls}
            areExampleImagesLoading={areExampleImagesLoading}
          />
        )}
      </main>

      <footer className="text-center mt-12 py-4">
        <p className="text-sm text-slate-500 dark:text-slate-400">
            Powered by Google Gemini API.
        </p>
      </footer>
    </div>
  );
};

export default App;
