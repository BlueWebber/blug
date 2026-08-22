import showdown from 'showdown';
import TurndownService from 'turndown';

const markdownConverter = new showdown.Converter();
const turndownService = new TurndownService();

export const mdToHtml = (markdown: string) => {
  return markdownConverter.makeHtml(markdown)
};

export const htmlToMd = (html: string) => {
  return turndownService.turndown(html);
}

export const mdToPlaintext = (markdown: string) => {
  if (!markdown) return '';

  let output = markdown;

  // 1. Remove HTML tags
  output = output.replace(/<[^>]*>/g, '');

  // 2. Remove code blocks (```lang ... ```)
  output = output.replace(/```[\s\S]*?```/g, '');

  // 3. Remove inline code blocks (`code`)
  output = output.replace(/`([^`]+)`/g, '$1');

  // 4. Remove images (![alt](url))
  output = output.replace(/!\[(.*?)\]\(.*?\)/g, '$1');

  // 5. Remove links keeping only the text ([text](url))
  output = output.replace(/\[(.*?)\]\(.*?\)/g, '$1');

  // 6. Remove headers (# Header)
  output = output.replace(/^#{1,6}\s+(.*)$/gm, '$1');

  // 7. Remove bold, italics, and strikethroughs (**, _, *, ~~)
  output = output.replace(/([\*_~]{1,3})(\S.*?\S)?\1/g, '$2');

  // 8. Remove blockquotes (> Quote)
  output = output.replace(/^\s*>\s+(.*)$/gm, '$1');

  // 9. Clean up horizontal rules (---, ***, ___)
  output = output.replace(/^[-*_]{3,}\s*$/gm, '');

  // 10. Clean up list markers (- item, * item, 1. item)
  output = output.replace(/^\s*[\*+-]\s+/gm, '');
  output = output.replace(/^\s*\d+\.\s+/gm, '');

  return output.trim();
};