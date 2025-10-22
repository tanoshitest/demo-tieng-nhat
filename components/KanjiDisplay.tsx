import React, { useCallback, useEffect, useState } from 'react';
import type { KanjiInfo } from '../types';
import SpeakerIcon from './icons/SpeakerIcon';
import LoadingSpinner from './icons/LoadingSpinner';

interface KanjiDisplayProps {
  kanji: string;
  data: KanjiInfo;
  imageUrl: string | null;
  isImageLoading: boolean;
  exampleImageUrls: (string | null)[];
  areExampleImagesLoading: boolean[];
}

const ReadingPill: React.FC<{ reading: string; onSpeak: () => void }> = ({ reading, onSpeak }) => (
    <div className="flex items-center bg-slate-200 dark:bg-slate-700 rounded-full px-4 py-2 text-sm font-medium text-slate-800 dark:text-slate-200">
        <span>{reading}</span>
        <button onClick={onSpeak} className="ml-2 text-slate-500 hover:text-sky-500 transition-colors">
            <SpeakerIcon size={16} />
        </button>
    </div>
);

const KanjiDisplay: React.FC<KanjiDisplayProps> = ({ kanji, data, imageUrl, isImageLoading, exampleImageUrls, areExampleImagesLoading }) => {
    
    const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
    const [currentlyPlayingSentence, setCurrentlyPlayingSentence] = useState<string | null>(null);
    const [highlightRange, setHighlightRange] = useState<{ start: number; end: number } | null>(null);

    useEffect(() => {
        const loadVoices = () => {
            const allVoices = window.speechSynthesis.getVoices();
            setVoices(allVoices);
        };
        window.speechSynthesis.onvoiceschanged = loadVoices;
        loadVoices();

        // Cleanup function to cancel speech when component unmounts
        return () => {
            window.speechSynthesis.cancel();
            window.speechSynthesis.onvoiceschanged = null;
        }
    }, []);

    const handleSpeak = useCallback((text: string) => {
        if (!window.speechSynthesis) return;

        // If the same sentence is playing, cancel it (toggle off)
        if (currentlyPlayingSentence === text) {
            window.speechSynthesis.cancel();
            setCurrentlyPlayingSentence(null);
            setHighlightRange(null);
            return;
        }

        // Cancel any previous speech before starting a new one
        window.speechSynthesis.cancel();

        const utterance = new SpeechSynthesisUtterance(text);
        const japaneseVoice = voices.find(voice => voice.lang === 'ja-JP');
        utterance.voice = japaneseVoice || null;
        utterance.lang = 'ja-JP';

        utterance.onboundary = (event) => {
            setHighlightRange({
                start: event.charIndex,
                end: event.charIndex + (event.charLength || 1),
            });
        };

        utterance.onend = () => {
            setCurrentlyPlayingSentence(null);
            setHighlightRange(null);
        };
        
        utterance.onerror = () => {
            setCurrentlyPlayingSentence(null);
            setHighlightRange(null);
        };

        setCurrentlyPlayingSentence(text);
        setHighlightRange({ start: 0, end: 0 }); // Reset highlight initially
        window.speechSynthesis.speak(utterance);

    }, [voices, currentlyPlayingSentence]);
    
    const createHighlightedSentence = (sentence: string, word: string) => {
        const parts = sentence.split(word);
        return parts.map((part, index) => 
            index === parts.length - 1 
            ? part 
            : <React.Fragment key={index}>{part}<span className="text-sky-500 dark:text-sky-400 font-bold">{word}</span></React.Fragment>
        );
    };

    const KaraokeSentence: React.FC<{ sentence: string; range: { start: number; end: number } }> = ({ sentence, range }) => {
        if (range.start === -1) {
            return <>{sentence}</>;
        }
        const pre = sentence.substring(0, range.start);
        const highlighted = sentence.substring(range.start, range.end);
        const post = sentence.substring(range.end);
        
        return (
            <>
                {pre}
                <span className="bg-sky-200 dark:bg-sky-700/80 rounded px-1 py-0.5">{highlighted}</span>
                {post}
            </>
        );
    };

    return (
        <div className="mt-8 p-6 md:p-8 bg-white dark:bg-slate-800 rounded-2xl shadow-xl w-full max-w-4xl mx-auto animate-fade-in">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                {/* Left Column: Kanji and Image */}
                <div className="flex flex-col items-center md:col-span-1">
                    <div className="w-32 h-32 md:w-40 md:h-40 bg-slate-100 dark:bg-slate-700 rounded-lg flex items-center justify-center mb-6 shadow-inner">
                        <span className="text-7xl md:text-8xl font-serif text-slate-800 dark:text-slate-100">{kanji}</span>
                    </div>
                    <div className="w-full aspect-square bg-slate-200 dark:bg-slate-700 rounded-lg flex items-center justify-center overflow-hidden">
                        {isImageLoading && <LoadingSpinner />}
                        {imageUrl && !isImageLoading && <img src={imageUrl} alt={`Illustration for ${kanji}`} className="w-full h-full object-cover"/>}
                        {!imageUrl && !isImageLoading && <span className="text-slate-500">Image not available</span>}
                    </div>
                </div>

                {/* Right Column: Readings and Examples */}
                <div className="md:col-span-2">
                    {/* Readings Section */}
                    <div>
                        <h3 className="text-lg font-semibold text-slate-600 dark:text-slate-300 mb-2">On'yomi (音読み)</h3>
                        <div className="flex flex-wrap gap-2">
                            {data.onyomi.map(r => <ReadingPill key={r} reading={r} onSpeak={() => handleSpeak(r)} />)}
                        </div>
                    </div>
                    <div className="mt-4">
                        <h3 className="text-lg font-semibold text-slate-600 dark:text-slate-300 mb-2">Kun'yomi (訓読み)</h3>
                        <div className="flex flex-wrap gap-2">
                            {data.kunyomi.map(r => <ReadingPill key={r} reading={r} onSpeak={() => handleSpeak(r)} />)}
                        </div>
                    </div>

                    {/* Vocabulary Section */}
                    <div className="mt-8">
                        <h3 className="text-xl font-bold text-slate-800 dark:text-slate-100 mb-4 border-b-2 border-slate-200 dark:border-slate-600 pb-2">Vocabulary Examples</h3>
                        <ul className="space-y-6">
                            {data.examples.map((ex, index) => (
                                <li key={index} className="flex items-start space-x-4">
                                    <div className="flex-shrink-0 w-8 h-8 bg-sky-500 text-white rounded-full flex items-center justify-center font-bold text-sm mt-1">{index + 1}</div>
                                    <div className="flex-grow">
                                        <p className="font-semibold text-lg text-slate-900 dark:text-slate-50">
                                            {ex.word} <span className="text-base text-slate-500 dark:text-slate-400 ml-2">({ex.reading})</span>
                                        </p>
                                        <div className="flex items-start mt-1">
                                            <div className="flex-grow">
                                                <p className="text-slate-600 dark:text-slate-300 text-md">
                                                   {currentlyPlayingSentence === ex.sentence && highlightRange ? (
                                                       <KaraokeSentence sentence={ex.sentence} range={highlightRange} />
                                                   ) : (
                                                       createHighlightedSentence(ex.sentence, ex.word)
                                                   )}
                                                </p>
                                                <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 italic">
                                                    {ex.vietnamese_meaning}
                                                </p>
                                            </div>
                                            <button 
                                              onClick={() => handleSpeak(ex.sentence)} 
                                              className="ml-4 text-slate-500 hover:text-sky-500 transition-colors flex-shrink-0 pt-1"
                                              aria-label={`Play audio for sentence: ${ex.sentence}`}
                                            >
                                                <SpeakerIcon size={20} className={currentlyPlayingSentence === ex.sentence ? 'text-sky-500' : ''}/>
                                            </button>
                                        </div>
                                        <div className="mt-4 w-full aspect-video bg-slate-200 dark:bg-slate-700 rounded-lg flex items-center justify-center overflow-hidden">
                                            {areExampleImagesLoading[index] && <LoadingSpinner />}
                                            {exampleImageUrls[index] && !areExampleImagesLoading[index] && <img src={exampleImageUrls[index] as string} alt={`Illustration for '${ex.sentence}'`} className="w-full h-full object-cover"/>}
                                            {!exampleImageUrls[index] && !areExampleImagesLoading[index] && <span className="text-slate-500 text-sm">Image not available</span>}
                                        </div>
                                    </div>
                                </li>
                            ))}
                        </ul>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default KanjiDisplay;
