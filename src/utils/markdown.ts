import showdown from 'showdown';
import TurndownService from 'turndown';
import sanitizeHtml from 'sanitize-html';

const markdownConverter = new showdown.Converter();
const turndownService = new TurndownService();

const headings = ['h1', 'h2', 'h3', 'h4', 'h5', 'h6'];

// What Showdown produces for ordinary Markdown, and nothing that can run
// script: no raw <script>/<iframe>/<style>, no event handlers, no style
// attributes beyond table cell alignment, and only http(s)/mailto links.
const sanitizeOptions: sanitizeHtml.IOptions = {
  allowedTags: [
    ...headings,
    'p', 'br', 'hr',
    'ul', 'ol', 'li',
    'a', 'img',
    'code', 'pre', 'blockquote',
    'table', 'thead', 'tbody', 'tr', 'th', 'td',
    'em', 'strong', 'del',
  ],
  allowedAttributes: {
    ...Object.fromEntries(headings.map((tag) => [tag, ['id']])),
    a: ['href', 'title'],
    img: ['src', 'alt', 'title', 'width', 'height'],
    code: ['class'],
    th: ['style'],
    td: ['style'],
  },
  // Showdown tags fenced code as class="js language-js".
  allowedClasses: {
    code: [/^[\w-]+$/],
  },
  allowedStyles: {
    th: { 'text-align': [/^(left|right|center)$/] },
    td: { 'text-align': [/^(left|right|center)$/] },
  },
  allowedSchemes: ['http', 'https', 'mailto'],
  allowedSchemesByTag: { img: ['http', 'https'] },
  allowProtocolRelative: false,
};

export const mdToHtml = (markdown: string) => {
  return sanitizeHtml(markdownConverter.makeHtml(markdown), sanitizeOptions);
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