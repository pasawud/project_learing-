// src/library/codeHighlight.js
// Zero-dependency, XSS-safe single-pass tokenizer for Pseudocode and C++17.
// Pure string processing with zero DOM references.

import { escapeHtml } from '../core/mathRender.js';

const CPP_KEYWORDS = new Set([
  'const', 'constexpr', 'double', 'float', 'int', 'bool', 'void', 'char',
  'if', 'else', 'while', 'for', 'return', 'struct', 'using', 'namespace',
  'std', 'clamp', 'fabs', 'cos', 'sin', 'max', 'min', 'abs', 'true', 'false',
]);

const PSEUDO_KEYWORDS = new Set([
  'FUNCTION', 'ENDFUNCTION', 'IF', 'THEN', 'ELSE', 'ELIF', 'ENDIF',
  'WHILE', 'ENDWHILE', 'FOR', 'ENDFOR', 'TO', 'STEP', 'RETURN',
  'REPEAT', 'UNTIL', 'SET', 'CALL', 'AND', 'OR', 'NOT', 'TRUE', 'FALSE',
]);

// Single-pass token scanner on raw source so strings/comments are never re-tokenized.
const CPP_TOKEN_RE = /(\/\/[^\n]*|\/\*[\s\S]*?\*\/)|("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')|\b([A-Za-z_][A-Za-z0-9_]*)\b|\b(\d+(?:\.\d+)?)\b/g;
const PSEUDO_TOKEN_RE = /(#[^\n]*|\/\/[^\n]*)|("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')|\b([A-Za-z_][A-Za-z0-9_]*)\b|\b(\d+(?:\.\d+)?)\b/g;

export function highlightCode(source, language = 'cpp') {
  const text = String(source ?? '');
  const isPseudo = language === 'pseudocode';
  const keywords = isPseudo ? PSEUDO_KEYWORDS : CPP_KEYWORDS;
  const regex = isPseudo ? PSEUDO_TOKEN_RE : CPP_TOKEN_RE;
  regex.lastIndex = 0;

  let out = '';
  let lastIdx = 0;
  let match;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIdx) {
      out += escapeHtml(text.slice(lastIdx, match.index));
    }

    const [full, commentTok, stringTok, wordTok, numTok] = match;
    const safe = escapeHtml(full);

    if (commentTok !== undefined) {
      out += `<span class="tok-comment">${safe}</span>`;
    } else if (stringTok !== undefined) {
      out += `<span class="tok-string">${safe}</span>`;
    } else if (wordTok !== undefined) {
      out += keywords.has(wordTok) ? `<span class="tok-kw">${safe}</span>` : safe;
    } else if (numTok !== undefined) {
      out += `<span class="tok-num">${safe}</span>`;
    } else {
      out += safe;
    }

    lastIdx = regex.lastIndex;
  }

  if (lastIdx < text.length) {
    out += escapeHtml(text.slice(lastIdx));
  }

  return out;
}
