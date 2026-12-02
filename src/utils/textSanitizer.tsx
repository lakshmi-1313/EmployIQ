/**
 * EmployIQ Text Sanitizer & Markdown Cleaner
 * Strips raw Markdown heading hashes, backticks, asterisks, and formatting artifacts.
 * Ensures questions, rubrics, assistant responses, and letters are clean, readable text.
 */

import React from 'react';

/**
 * Strips raw Markdown heading hashes (#, ##, ###, ####), backticks,
 * bold/italic asterisks (**), underscores, and format noise.
 */
export function cleanMarkdownText(text: unknown): string {
  if (typeof text !== 'string') return '';

  return text
    // 1. Remove code fence blocks ```lang ... ```
    .replace(/^```[a-zA-Z0-9_-]*\s*$/gm, '')
    .replace(/```/g, '')
    // 2. Remove inline code backticks `code` -> code
    .replace(/`([^`\n]+)`/g, '$1')
    .replace(/`/g, '')
    // 3. Strip Markdown heading hashes at line start: #### 2. Title -> 2. Title
    .replace(/^#{1,6}\s*(.+)$/gm, '$1')
    // 4. Strip bold / italic asterisks: **text** -> text, *text* -> text
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\*([^*\n]+)\*/g, '$1')
    .replace(/__([^_]+)__/g, '$1')
    .replace(/_([^_\n]+)_/g, '$1')
    // 5. Convert bullet points (* or - or + at start of line) to clean bullet symbol
    .replace(/^[\s]*[\*\-+]\s+/gm, '• ')
    // 6. Clean any remaining stray asterisks or hashes
    .replace(/\*{1,}/g, '')
    .replace(/#{1,}/g, '')
    // 7. Normalize multi-spaces & blank lines
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/**
 * Cleans single or multi-sentence question strings.
 */
export function cleanQuestionText(text: unknown): string {
  if (typeof text !== 'string') return '';
  return cleanMarkdownText(text)
    .replace(/^["']|["']$/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * React component for cleanly rendering AI text without raw Markdown syntax artifacts.
 */
export const CleanTextRenderer: React.FC<{ text: string; className?: string }> = ({
  text,
  className = ''
}) => {
  const sanitized = cleanMarkdownText(text);
  const lines = sanitized.split('\n');

  return (
    <div className={`space-y-1.5 leading-relaxed text-slate-800 ${className}`}>
      {lines.map((line, idx) => {
        const trimmed = line.trim();
        if (!trimmed) {
          return <div key={idx} className="h-1.5" />;
        }
        if (trimmed.startsWith('• ')) {
          return (
            <div key={idx} className="flex items-start gap-2 pl-1.5">
              <span className="text-purple-600 font-bold select-none shrink-0">•</span>
              <span className="text-slate-800">{trimmed.slice(2)}</span>
            </div>
          );
        }

        // Section headings or numbered points (e.g. "1. Technical Competencies" or "Immediate Priority Targets:")
        const isHeading =
          /^[0-9]+[\.\)]\s+[A-Z]/.test(trimmed) ||
          (/^[A-Z0-9\s/&-]+:$/.test(trimmed) && trimmed.length < 60);

        if (isHeading) {
          return (
            <div key={idx} className="font-bold text-slate-900 pt-2 text-xs uppercase tracking-wide">
              {trimmed}
            </div>
          );
        }

        return (
          <p key={idx} className="text-xs text-slate-800 leading-relaxed">
            {trimmed}
          </p>
        );
      })}
    </div>
  );
};
