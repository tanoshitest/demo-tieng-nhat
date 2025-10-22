export interface KanjiExample {
  word: string;
  reading: string;
  sentence: string;
  vietnamese_meaning: string;
  image_prompt: string;
}

export interface KanjiInfo {
  onyomi: string[];
  kunyomi: string[];
  image_prompt: string;
  examples: KanjiExample[];
}
