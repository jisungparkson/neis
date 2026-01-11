/**
 * Calculates byte count according to common NEIS standards.
 * - Hangul (Korean): 3 bytes per character
 * - Line break (\n): 2 bytes
 * - Others (English, Numbers, Spaces, Symbols): 1 byte
 */
export const calculateNeisBytes = (text: string): number => {
  if (!text) return 0;

  let byteCount = 0;
  for (let i = 0; i < text.length; i++) {
    const char = text.charAt(i);
    
    // Line break check
    if (char === '\n') {
      byteCount += 2;
      continue;
    }

    // Hangul check (Unicode range for Hangul Syllables and Hangul Jamo)
    // Common range: AC00-D7A3 (Syllables), 1100-11FF (Jamo), 3130-318F (Compat Jamo), A960-A97F (Jamo Ext A), D7B0-D7FF (Jamo Ext B)
    if (escape(char).length > 4) {
      byteCount += 3;
    } else {
      byteCount += 1;
    }
  }
  return byteCount;
};