// This service now uses local Regex logic instead of Gemini API.
// It instantly converts markdown bold syntax to HTML bold tags.

export const fixMarkdownBold = async (inputText: string): Promise<string> => {
  if (!inputText.trim()) return "";

  // Regex explanation:
  // \*\*  : Matches literal **
  // (.*?) : Captures any character non-greedily (group 1)
  // \*\*  : Matches literal **
  // g     : Global flag to replace all occurrences
  
  return inputText.replace(/\*\*(.*?)\*\*/g, '<b>$1</b>');
};