/* ==========================================================================
   Java Academy — Éditeur de code (Monaco Editor + fallback textarea synchro)
   ========================================================================== */
(function (JA) {
  'use strict';


  function languageForFile(filePath) {
    const lower = String(filePath || '').toLowerCase();
    if (lower.endsWith('.java')) return 'java';
    if (lower.endsWith('.json')) return 'json';
    if (lower.endsWith('.xml')) return 'xml';
    if (lower.endsWith('.md')) return 'markdown';
    if (lower.endsWith('.sql')) return 'sql';
    if (lower.endsWith('.properties') || lower.endsWith('.ini')) return 'ini';
    return 'plaintext';
  }

  function applySiteTheme(monaco) {
    JA.applyMonacoTheme(monaco, 'java-academy-site', function (p) {
      return [
        { token: 'type.identifier', foreground: p.type },
        { token: 'string.escape', foreground: p.num },
        { token: 'number.float', foreground: p.num },
        { token: 'annotation', foreground: p.anno },
        { token: 'metatag', foreground: p.anno }
      ];
    });
  }


  function transformLines(value, selStart, selEnd, mode) {
    const startLineStart = value.lastIndexOf('\n', selStart - 1) + 1;
    let endIdx = selEnd;
    if (endIdx > selStart && value.charAt(endIdx - 1) === '\n') endIdx--;
    let endLineEnd = value.indexOf('\n', endIdx);
    if (endLineEnd === -1) endLineEnd = value.length;

    const block = value.slice(startLineStart, endLineEnd);
    const lines = block.split('\n');
    let deltaFirst = 0;
    const newLines = lines.map(function (line, i) {
      if (mode === 'indent') {
        if (i === 0) deltaFirst += 4;
        return '    ' + line;
      }
      const m = (line.match(/^ {1,4}/) || [''])[0].length;
      if (i === 0) deltaFirst -= m;
      return line.slice(m);
    });
    const newBlock = newLines.join('\n');
    const newValue = value.slice(0, startLineStart) + newBlock + value.slice(endLineEnd);
    const newStart = selStart === selEnd ? Math.max(startLineStart, selStart + deltaFirst) : startLineStart;
    const newEnd = selStart === selEnd ? newStart : startLineStart + newBlock.length;
    return { value: newValue, selStart: newStart, selEnd: newEnd };
  }


  let monacoLspRegistered = false;

  /* ---------------------- Snippets & Formateur Java ------------------------ */
  const JAVA_SNIPPETS = [
    { label: 'psvm', detail: 'public static void main(String[] args)', body: 'public static void main(String[] args) {\n    ${1:// code}\n}' },
    { label: 'sout', detail: 'System.out.println(…)', body: 'System.out.println(${1:""});' },
    { label: 'souf', detail: 'System.out.printf(…)', body: 'System.out.printf("${1:%s}%n", ${2:val});' },
    { label: 'serr', detail: 'System.err.println(…)', body: 'System.err.println(${1:""});' },
    { label: 'fori', detail: 'Boucle for indexée', body: 'for (int ${1:i} = 0; ${1:i} < ${2:n}; ${1:i}++) {\n    ${3}\n}' },
    { label: 'fore', detail: 'Boucle for-each', body: 'for (${1:var} ${2:item} : ${3:collection}) {\n    ${4}\n}' },
    { label: 'tryc', detail: 'Bloc try / catch', body: 'try {\n    ${1}\n} catch (${2:Exception} e) {\n    System.err.println(e.getMessage());\n}' },
    { label: 'tryres', detail: 'try-with-resources', body: 'try (${1:var res = ...}) {\n    ${2}\n} catch (${3:Exception} e) {\n    e.printStackTrace();\n}' },
    { label: 'cls', detail: 'Déclaration de classe', body: 'public class ${1:MaClasse} {\n    private ${2:String} ${3:nom};\n\n    public ${1:MaClasse}(${2:String} ${3:nom}) {\n        this.${3:nom} = ${3:nom};\n    }\n}' },
    { label: 'rec', detail: 'Java Record (JDK 16+)', body: 'public record ${1:Point}(${2:int x}, ${3:int y}) {}' },
    { label: 'iface', detail: 'Interface Java', body: 'public interface ${1:MonInterface} {\n    ${2:void executer();}\n}' },
    { label: 'stream', detail: 'Pipeline Stream API', body: '${1:liste}.stream()\n    .filter(${2:x -> x != null})\n    .map(${3:Object::toString})\n    .toList();' },
    { label: 'scan', detail: 'Scanner(System.in)', body: 'Scanner ${1:sc} = new Scanner(System.in);\nString ${2:ligne} = ${1:sc}.nextLine();' },
    { label: 'list', detail: 'List<T> = new ArrayList<>()', body: 'List<${1:String}> ${2:liste} = new ArrayList<>();' },
    { label: 'map', detail: 'Map<K, V> = new HashMap<>()', body: 'Map<${1:String}, ${2:Integer}> ${3:map} = new HashMap<>();' },
    { label: 'thread', detail: 'Runnable / Thread', body: 'Thread ${1:t} = new Thread(() -> {\n    ${2:System.out.println(Thread.currentThread().getName());}\n});\n${1:t}.start();' },
    { label: 'jdbc', detail: 'Connexion JDBC try-with-resources', body: 'try (Connection conn = DriverManager.getConnection(${1:url}, ${2:user}, ${3:pass});\n     PreparedStatement ps = conn.prepareStatement(${4:"SELECT * FROM ..."})) {\n    ResultSet rs = ps.executeQuery();\n    while (rs.next()) {\n        ${5}\n    }\n}' }
  ];

  const JAVA_CORE_TYPES = [
    'String', 'System', 'Scanner', 'List', 'ArrayList', 'LinkedList', 'Map', 'HashMap',
    'Set', 'HashSet', 'Optional', 'Stream', 'Collectors', 'Comparator', 'Collections',
    'Arrays', 'Path', 'Files', 'Thread', 'Runnable', 'ExecutorService', 'Executors',
    'CompletableFuture', 'RuntimeException', 'IllegalArgumentException', 'IOException',
    'LocalDate', 'LocalDateTime', 'Duration', 'BigDecimal', 'StringBuilder'
  ];

  /** Formateur Java complet (espacement, accolades, instructions, indentation 4 espaces, chaînes & commentaires préservés). */
  function formatJavaCode(source) {
    const raw = String(source || '').replace(/\r\n?/g, '\n');
    if (!raw.trim()) return '';

    // 1. Protéger text blocks, chaînes, caractères et commentaires
    const stash = [];
    function putToken(kind, text) {
      const idx = stash.length;
      stash.push({ kind: kind, text: text });
      return '\u0001' + kind + idx + '\u0001';
    }

    let masked = '';
    for (let i = 0; i < raw.length; i++) {
      const ch = raw[i];
      const next = raw[i + 1];
      if (ch === '/' && next === '/') {
        let j = i + 2;
        while (j < raw.length && raw[j] !== '\n') j++;
        masked += putToken('LC', raw.slice(i, j));
        i = j - 1;
        continue;
      }
      if (ch === '/' && next === '*') {
        let j = i + 2;
        while (j < raw.length && !(raw[j] === '*' && raw[j + 1] === '/')) j++;
        j = Math.min(raw.length, j + 2);
        masked += putToken('BC', raw.slice(i, j));
        i = j - 1;
        continue;
      }
      if (ch === '"' && next === '"' && raw[i + 2] === '"') {
        let j = i + 3;
        while (j < raw.length && !(raw[j] === '"' && raw[j + 1] === '"' && raw[j + 2] === '"')) {
          if (raw[j] === '\\') j += 2;
          else j++;
        }
        j = Math.min(raw.length, j + 3);
        masked += putToken('STR', raw.slice(i, j));
        i = j - 1;
        continue;
      }
      if (ch === '"' || ch === "'") {
        let j = i + 1;
        while (j < raw.length && raw[j] !== ch && raw[j] !== '\n') {
          if (raw[j] === '\\') j += 2;
          else j++;
        }
        if (j < raw.length && raw[j] === ch) j++;
        masked += putToken('STR', raw.slice(i, j));
        i = j - 1;
        continue;
      }
      masked += ch;
    }

    // 2. Découper proprement accolades et points-virgules hors parenthèses / initialiseurs tableaux
    let expanded = '';
    let parenDepth = 0;
    let initBraceDepth = 0;
    for (let i = 0; i < masked.length; i++) {
      const ch = masked[i];
      if (ch === '(') { parenDepth++; expanded += ch; continue; }
      if (ch === ')') { if (parenDepth > 0) parenDepth--; expanded += ch; continue; }

      if (ch === '{') {
        const before = expanded.replace(/[ \t]+$/, '');
        const afterRest = masked.slice(i + 1);
        const isEmptyBlock = /^[ \t\n]*\}/.test(afterRest);
        const isArrayInit = /(?:=|\[\s*\]|return|,|\()\s*$/.test(before) || initBraceDepth > 0;
        if (isArrayInit) {
          initBraceDepth++;
          expanded += '{';
          continue;
        }
        if (isEmptyBlock) {
          const closeOffset = afterRest.indexOf('}');
          expanded = before + ' {}';
          i = i + 1 + closeOffset;
          continue;
        }
        expanded = before + ' {\n';
        continue;
      }

      if (ch === '}') {
        if (initBraceDepth > 0) {
          initBraceDepth--;
          expanded += '}';
          continue;
        }
        const before = expanded.replace(/[ \t]+$/, '');
        if (before.length && !before.endsWith('\n')) expanded = before + '\n}\n';
        else expanded = before + '}\n';
        continue;
      }

      if (ch === ';' && parenDepth === 0 && initBraceDepth === 0) {
        expanded = expanded.replace(/[ \t]+$/, '') + ';\n';
        continue;
      }

      expanded += ch;
    }

    // Recoller les clauses "} else", "} catch", "} finally", "} while" et les commentaires de fin de ligne
    expanded = expanded
      .replace(/\}\s*\n+\s*(else\b|catch\b|finally\b|while\b)/g, '} $1')
      .replace(/(@[A-Za-z_][A-Za-z0-9_.]*(?:\([^)]*\))?)[ \t]+(?=(?:public|protected|private|static|final|abstract|default|synchronized|class|interface|record|enum|void|[A-Z]))/g, '$1\n')
      .replace(/;\s*\n[ \t]*(\u0001LC\d+\u0001)/g, '; $1\n')
      .replace(/\{\s*\n[ \t]*(\u0001LC\d+\u0001)/g, '{ $1\n')
      .replace(/\n[ \t]*\n([ \t]*\n)+/g, '\n\n');

    function normalizeLineSpacing(line) {
      let s = line.replace(/[ \t]+/g, ' ').trim();
      if (!s || /^\u0001(?:LC|BC)\d+\u0001$/.test(s)) return s;

      // Mots-clés de contrôle suivis d'une parenthèse : "if(" -> "if ("
      s = s.replace(/\b(if|for|while|switch|catch|synchronized)\s*\(/g, '$1 (');
      // Virgules et points-virgules (dans for)
      s = s.replace(/\s*,\s*/g, ', ');
      s = s.replace(/\s*;\s*(?=\S)/g, '; ');
      s = s.replace(/\s+;/g, ';');
      // Nettoyer espaces autour de ( et ) et [ ] et . et ::
      s = s.replace(/\(\s+/g, '(').replace(/\s+\)/g, ')');
      s = s.replace(/\[\s+/g, '[').replace(/\s+\]/g, ']');
      s = s.replace(/\s*\.\s*/g, '.');
      s = s.replace(/\s*::\s*/g, '::');
      // Opérateurs composés & flèche lambda
      s = s.replace(/\s*(===|!==|==|!=|<=|>=|&&|\|\||\+=|-=|\*=|\/=|%=|->)\s*/g, ' $1 ');
      // Affectation simple "=" (hors opérateurs composés)
      s = s.replace(/([^=!<>+\-*/%&|^:])\s*=\s*([^=])/g, '$1 = $2');
      // Comparaisons < et > (préserve génériques List<T>, Map<K, V>, <> et ->)
      s = s.replace(/\b([a-z][A-Za-z0-9_]*|[0-9]+)\s*([<>])\s*(?=[a-z0-9_(])/g, '$1 $2 ');
      // Opérateurs arithmétiques binaires + * / % (préserve ++, --, -x unaire, 1e-5)
      s = s.replace(/([A-Za-z0-9_)\]])\s*([+*/%])\s*(?=[A-Za-z0-9_(\u0001])/g, '$1 $2 ');
      s = s.replace(/([A-Za-z0-9_)\]])\s*-\s*(?=[A-Za-z0-9_(\u0001])/g, '$1 - ');
      // Remettre ++ et -- collés
      s = s.replace(/\+\s+\+/g, '++').replace(/-\s+-/g, '--');
      // Espace avant {
      s = s.replace(/([^\s({])\s*\{/g, '$1 {');
      // Pas d'espace entre @Annotation et son nom
      s = s.replace(/@\s+([A-Za-z_])/g, '@$1');
      // Nettoyer doubles espaces éventuels
      return s.replace(/[ \t]{2,}/g, ' ').trim();
    }

    // 3. Indentation 4 espaces + aération package/imports
    const rawLines = expanded.split('\n');
    const out = [];
    let depth = 0;
    let prevKind = '';

    for (let i = 0; i < rawLines.length; i++) {
      const trimmed = normalizeLineSpacing(rawLines[i]);
      if (!trimmed) {
        if (out.length && out[out.length - 1] !== '') out.push('');
        continue;
      }

      const isPkg = /^package\s+/.test(trimmed);
      const isImp = /^import\s+/.test(trimmed);
      if (prevKind === 'pkg' && !isPkg && out.length && out[out.length - 1] !== '') out.push('');
      if (prevKind === 'imp' && !isImp && out.length && out[out.length - 1] !== '') out.push('');

      const leadClose = (trimmed.match(/^\}+/) || [''])[0].length;
      const isCase = /^(case\b.*:|default\s*:)/.test(trimmed);
      const isChain = trimmed.startsWith('.') && depth > 0;
      const lineDepth = Math.max(0, depth - leadClose - (isCase ? 1 : 0) + (isChain ? 1 : 0));
      out.push('    '.repeat(lineDepth) + trimmed);

      // Compter accolades réelles sur la ligne normalisée
      let open = 0;
      let close = 0;
      for (let c = 0; c < trimmed.length; c++) {
        if (trimmed[c] === '{') open++;
        else if (trimmed[c] === '}') close++;
      }
      depth = Math.max(0, depth + open - close);
      prevKind = isPkg ? 'pkg' : (isImp ? 'imp' : 'code');
    }

    while (out.length && out[out.length - 1] === '') out.pop();
    const joined = out.join('\n') + '\n';

    // 4. Restaurer chaînes & commentaires (en ré-indentant les blocs /* ... */ proprement)
    return joined.replace(/^([ ]*)([^\n]*)/gm, function (_m, indent, rest) {
      return indent + rest.replace(/\u0001(LC|BC|STR)(\d+)\u0001/g, function (_t, kind, idxStr) {
        const tok = stash[Number(idxStr)];
        if (!tok) return '';
        if (kind === 'BC' && tok.text.indexOf('\n') !== -1) {
          return tok.text.split('\n').map(function (ln, li) {
            if (li === 0) return ln.trim();
            const t = ln.trim();
            return indent + (t.startsWith('*') ? ' ' + t : t);
          }).join('\n');
        }
        return tok.text;
      });
    });
  }
  JA.formatJavaCode = formatJavaCode;

  function collectProjectJavaSymbols() {
    const types = new Set();
    const methods = new Set();
    const map = (JA.state && JA.state.codeByFile) || {};
    Object.keys(map).forEach(function (p) {
      if (!p.endsWith('.java')) return;
      const src = String(map[p] || '');
      let m;
      const typeRe = /\b(?:class|interface|record|enum)\s+([A-Z][A-Za-z0-9_$]*)/g;
      while ((m = typeRe.exec(src)) !== null) types.add(m[1]);
      const methRe = /\b(?:public|protected|private)?\s*(?:static\s+)?(?:final\s+)?(?:[\w<>\[\]?,\s]+)\s+([a-z][A-Za-z0-9_$]*)\s*\([^)]*\)\s*(?:throws\s+[\w,\s]+)?\{/g;
      while ((m = methRe.exec(src)) !== null) {
        if (!/^(if|for|while|switch|catch|synchronized)$/.test(m[1])) methods.add(m[1]);
      }
    });
    return { types: Array.from(types), methods: Array.from(methods) };
  }

  function lspMarkdown(contents) {
    if (contents == null) return '';
    if (typeof contents === 'string') return contents;
    if (Array.isArray(contents)) {
      return contents.map(function (part) {
        if (typeof part === 'string') return part;
        if (part && typeof part.value === 'string') {
          if (part.language) return '```' + part.language + '\n' + part.value + '\n```';
          return part.value;
        }
        return '';
      }).filter(Boolean).join('\n\n');
    }
    if (typeof contents === 'object' && typeof contents.value === 'string') return contents.value;
    return String(contents);
  }

  function lspHoverContents(contents) {
    if (contents == null) return [];
    if (typeof contents === 'string') return [{ value: contents }];
    if (Array.isArray(contents)) {
      return contents.map(function (part) {
        if (typeof part === 'string') return { value: part };
        if (part && typeof part.value === 'string') {
          if (part.language) return { value: '```' + part.language + '\n' + part.value + '\n```' };
          return { value: part.value };
        }
        return null;
      }).filter(Boolean);
    }
    if (typeof contents === 'object' && typeof contents.value === 'string') {
      return [{ value: contents.value }];
    }
    return [];
  }

  function lspDocumentation(doc) {
    if (doc == null) return undefined;
    if (typeof doc === 'string') return { value: doc };
    if (typeof doc === 'object' && typeof doc.value === 'string') {
      return doc.kind === 'plaintext' ? doc.value : { value: doc.value };
    }
    return undefined;
  }

  function toMonacoRange(monaco, range) {
    return new monaco.Range(
      range.start.line + 1,
      range.start.character + 1,
      range.end.line + 1,
      range.end.character + 1
    );
  }

  function registerLspProviders(monaco, getCurrentFile) {
    if (monacoLspRegistered) return;
    monacoLspRegistered = true;
    const K = monaco.languages.CompletionItemKind;
    const kindMap = {
      1: 'Text', 2: 'Method', 3: 'Function', 4: 'Constructor', 5: 'Field',
      6: 'Variable', 7: 'Class', 8: 'Interface', 9: 'Module', 10: 'Property',
      11: 'Unit', 12: 'Value', 13: 'Enum', 14: 'Keyword', 15: 'Snippet',
      16: 'Color', 17: 'File', 18: 'Reference', 19: 'Folder', 20: 'EnumMember',
      21: 'Constant', 22: 'Struct', 23: 'Event', 24: 'Operator', 25: 'TypeParameter'
    };

    monaco.languages.registerCompletionItemProvider('java', {
      triggerCharacters: ['.', '@', '(', '<', ':'],
      provideCompletionItems: async function (model, position, _context, token) {
        const word = model.getWordUntilPosition(position);
        const defaultRange = new monaco.Range(position.lineNumber, word.startColumn, position.lineNumber, word.endColumn);
        const lineUntil = model.getLineContent(position.lineNumber).slice(0, position.column - 1);
        const isDot = /\.\w*$/.test(lineUntil);

        // 1. Snippets + symboles locaux disponibles instantanément (même sans jdtls)
        const localSuggestions = [];
        if (!isDot) {
          JAVA_SNIPPETS.forEach(function (sn) {
            localSuggestions.push({
              label: sn.label,
              kind: K.Snippet,
              detail: sn.detail,
              documentation: { value: '```java\n' + sn.body.replace(/\$\{\d+:?([^}]*)\}/g, '$1') + '\n```' },
              insertText: sn.body,
              insertTextRules: monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet,
              sortText: '01_' + sn.label,
              range: defaultRange
            });
          });
        }

        // 2. Si le serveur LSP jdtls est prêt, prioriser ses complétions sémantiques
        if (JA.LSP && JA.LSP.isReady()) {
          let result;
          try {
            result = await JA.LSP.complete(getCurrentFile(), position.lineNumber - 1, position.column - 1, token);
          } catch (_e) {
            result = null;
          }
          if (token && token.isCancellationRequested) return { suggestions: [] };
          if (result) {
            const items = Array.isArray(result) ? result : (result.items || []);
            const suggestions = localSuggestions.slice();
            for (let i = 0; i < items.length; i++) {
              const item = items[i];
              if (!item || typeof item.label !== 'string') continue;
              let insertText = item.insertText != null ? item.insertText : item.label;
              let range = defaultRange;
              if (item.textEdit && typeof item.textEdit.newText === 'string') {
                insertText = item.textEdit.newText;
                const r = item.textEdit.range || item.textEdit.insert || item.textEdit.replace;
                if (r && r.start && r.end) range = toMonacoRange(monaco, r);
              }
              const snippet = item.insertTextFormat === 2;
              const suggestion = {
                label: item.label,
                kind: K[kindMap[item.kind] || 'Text'] || K.Text,
                insertText: insertText,
                range: range,
                detail: item.detail,
                documentation: lspDocumentation(item.documentation),
                filterText: item.filterText || item.label,
                sortText: item.sortText || ('10_' + String(i).padStart(4, '0')),
                insertTextRules: snippet ? monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet : undefined,
                _lsp: item
              };
              if (item.preselect) suggestion.preselect = true;
              if (Array.isArray(item.commitCharacters)) suggestion.commitCharacters = item.commitCharacters;
              suggestions.push(suggestion);
            }
            return { suggestions: suggestions, incomplete: !!(result && result.isIncomplete) };
          }
        }

        // 3. Repli hors-ligne : types du projet + API Java standard
        const syms = collectProjectJavaSymbols();
        syms.types.forEach(function (t) {
          localSuggestions.push({ label: t, kind: K.Class, detail: 'Classe du projet', insertText: t, sortText: '05_' + t, range: defaultRange });
        });
        syms.methods.forEach(function (m) {
          localSuggestions.push({ label: m, kind: K.Method, detail: 'Méthode du projet', insertText: m + '($1)', insertTextRules: monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet, sortText: '08_' + m, range: defaultRange });
        });
        if (!isDot) {
          JAVA_CORE_TYPES.forEach(function (t) {
            localSuggestions.push({ label: t, kind: K.Class, detail: 'JDK', insertText: t, sortText: '15_' + t, range: defaultRange });
          });
        }
        return { suggestions: localSuggestions };
      },
      resolveCompletionItem: async function (item) {
        if (!JA.LSP || !JA.LSP.isReady() || !item || !item._lsp || !item._lsp.data) return item;
        const resolved = await JA.LSP.resolveCompletion(item._lsp);
        if (resolved) {
          if (resolved.detail) item.detail = resolved.detail;
          const doc = lspDocumentation(resolved.documentation);
          if (doc) item.documentation = doc;
        }
        return item;
      }
    });

    monaco.languages.registerHoverProvider('java', {
      provideHover: async function (model, position, token) {
        if (!JA.LSP || !JA.LSP.isReady()) return null;
        let result;
        try {
          result = await JA.LSP.hover(getCurrentFile(), position.lineNumber - 1, position.column - 1, token);
        } catch (_e) {
          return null;
        }
        if (token && token.isCancellationRequested) return null;
        if (!result || result.contents == null) return null;
        const contents = lspHoverContents(result.contents);
        if (!contents.length) return null;
        const hover = { contents: contents };
        if (result.range && result.range.start && result.range.end) {
          hover.range = toMonacoRange(monaco, result.range);
        }
        return hover;
      }
    });
  }

  function stripSnippet(text) {
    return String(text == null ? '' : text)
      .replace(/\$\{\d+:([^{}]*)\}/g, '$1')
      .replace(/\$\{\d+\}/g, '')
      .replace(/\$\d+/g, '')
      .replace(/\\([\\$}])/g, '$1');
  }

  function offsetForPosition(text, line, character) {
    const lines = String(text).split('\n');
    const clampedLine = Math.max(0, Math.min(lines.length - 1, line || 0));
    let offset = 0;
    for (let i = 0; i < clampedLine; i++) offset += lines[i].length + 1;
    return offset + Math.max(0, Math.min(lines[clampedLine].length, character || 0));
  }

  function positionForOffset(text, offset) {
    const before = String(text).slice(0, Math.max(0, offset || 0));
    const lines = before.split('\n');
    return { line: lines.length - 1, character: lines[lines.length - 1].length };
  }

  JA.initCodeEditor = function (opts) {
    const container = opts.container;
    const fallbackWrap = opts.fallbackWrap;
    const textarea = opts.textarea;
    const gutter = opts.gutter;
    const onChange = opts.onChange || function () {};
    const onCursor = opts.onCursor || function () {};
    const onRun = opts.onRun || function () {};
    const shell = container && container.parentNode ? container.parentNode : null;

    let monacoApi = null;
    let monacoEditor = null;
    let suppressChange = false;
    let currentFile = opts.initialFile || (JA.state && JA.state.activeTab) || 'src/Main.java';
    const diagnosticsByFile = new Map();
    const compileDiagsByFile = new Map();
    let fallbackSuggest = null;
    let fallbackSuggestEl = null;
    let fallbackHoverEl = null;
    let fallbackDiagEl = null;
    let suggestTimer = null;
    let suggestSeq = 0;
    let fallbackKeydownHandler = null;

    function isMonacoActive() {
      return !!(monacoEditor && monacoApi);
    }

    function hideFallbackPopups() {
      if (fallbackSuggestEl) fallbackSuggestEl.hidden = true;
      fallbackSuggest = null;
      if (fallbackHoverEl) fallbackHoverEl.hidden = true;
      clearTimeout(suggestTimer);
    }

    function severityLabel(severity) {
      return severity === 1 ? 'Erreur' : severity === 2 ? 'Avertissement' : severity === 3 ? 'Info' : 'Info';
    }

    function markerSeverity(monaco, severity) {
      const S = monaco.MarkerSeverity;
      if (severity === 1) return S.Error;
      if (severity === 2) return S.Warning;
      if (severity === 3) return S.Info;
      return S.Hint;
    }

    function toMarker(monaco, diag) {
      const r = diag.range || { start: { line: 0, character: 0 }, end: { line: 0, character: 0 } };
      let endLine = r.end.line + 1;
      let endColumn = r.end.character + 1;
      const startLine = r.start.line + 1;
      const startColumn = r.start.character + 1;
      if (endLine === startLine && endColumn <= startColumn) endColumn = startColumn + 1;
      return {
        severity: markerSeverity(monaco, diag.severity),
        startLineNumber: startLine,
        startColumn: startColumn,
        endLineNumber: endLine,
        endColumn: endColumn,
        message: String(diag.message || ''),
        source: diag.source || 'jdtls',
        code: diag.code != null ? String(typeof diag.code === 'object' ? (diag.code.value != null ? diag.code.value : '') : diag.code) : undefined
      };
    }

    function ensureFallbackDiagEl() {
      if (fallbackDiagEl) return fallbackDiagEl;
      fallbackDiagEl = document.createElement('div');
      fallbackDiagEl.id = 'lsp-diagnostics';
      fallbackDiagEl.className = 'lsp-diagnostics';
      fallbackDiagEl.hidden = true;
      (shell || document.body).appendChild(fallbackDiagEl);
      fallbackDiagEl.addEventListener('click', function (event) {
        const btn = event.target.closest('[data-lsp-diag-index]');
        if (!btn || !textarea) return;
        const list = diagnosticsByFile.get(currentFile) || [];
        const diag = list[Number(btn.dataset.lspDiagIndex)];
        if (!diag || !diag.range) return;
        const off = offsetForPosition(textarea.value, diag.range.start.line, diag.range.start.character);
        const end = offsetForPosition(textarea.value, diag.range.end.line, diag.range.end.character);
        textarea.focus();
        textarea.selectionStart = off;
        textarea.selectionEnd = Math.max(off, end);
        const cs = getComputedStyle(textarea);
        const lh = parseFloat(cs.lineHeight) || (parseFloat(cs.fontSize) * 1.65);
        textarea.scrollTop = Math.max(0, diag.range.start.line * lh - textarea.clientHeight / 2);
        if (gutter) gutter.scrollTop = textarea.scrollTop;
        updateCursorFromTextarea();
      });
      return fallbackDiagEl;
    }

    function renderDiagnostics() {
      const lspList = diagnosticsByFile.get(currentFile) || [];
      const javacList = compileDiagsByFile.get(currentFile) || [];
      if (isMonacoActive()) {
        hideFallbackDiag();
        const model = monacoEditor.getModel();
        if (model && monacoApi) {
          monacoApi.editor.setModelMarkers(model, 'java-lsp', lspList.map(function (d) { return toMarker(monacoApi, d); }));
          monacoApi.editor.setModelMarkers(model, 'java-javac', javacList.map(function (d) {
            const ln = Math.max(1, Math.min(model.getLineCount(), d.line || 1));
            const col = Math.max(1, d.column || 1);
            return {
              severity: markerSeverity(monacoApi, d.severity || 1),
              startLineNumber: ln,
              startColumn: col,
              endLineNumber: ln,
              endColumn: Math.max(col + 1, model.getLineMaxColumn(ln)),
              message: String(d.message || ''),
              source: 'javac'
            };
          }));
        }
        return;
      }
      const list = lspList.concat(javacList.map(function (d) {
        return {
          range: { start: { line: Math.max(0, (d.line || 1) - 1), character: Math.max(0, (d.column || 1) - 1) }, end: { line: Math.max(0, (d.line || 1) - 1), character: Math.max(1, d.column || 1) } },
          severity: d.severity || 1,
          message: d.message,
          source: 'javac'
        };
      }));
      if (!list.length) {
        hideFallbackDiag();
        return;
      }
      const el = ensureFallbackDiagEl();
      const esc = JA.escapeHtml;
      el.innerHTML = '<div class="lsp-diag-head">' + list.length + ' diagnostic' + (list.length > 1 ? 's' : '') + '</div>' +
        list.slice(0, 30).map(function (d, idx) {
          const line = d.range && d.range.start ? d.range.start.line + 1 : 1;
          const col = d.range && d.range.start ? d.range.start.character + 1 : 1;
          const sev = d.severity || 1;
          return '<button type="button" class="lsp-diag-item lsp-diag-sev-' + sev + '" data-lsp-diag-index="' + idx + '">' +
            '<span class="lsp-diag-pos">L' + line + ':' + col + '</span>' +
            '<span class="lsp-diag-msg">' + esc(severityLabel(sev) + ' — ' + (d.message || '')) + '</span></button>';
        }).join('');
      el.hidden = false;
    }

    function hideFallbackDiag() {
      if (fallbackDiagEl) fallbackDiagEl.hidden = true;
    }

    function updateGutter() {
      if (!textarea || !gutter) return;
      const lineCount = Math.min(textarea.value.split('\n').length, 5000);
      let nums = '';
      for (let i = 1; i <= lineCount; i++) nums += i + (i < lineCount ? '\n' : '');
      gutter.textContent = nums;
      gutter.scrollTop = textarea.scrollTop;
    }

    function updateCursorFromTextarea() {
      if (!textarea) return;
      const pos = textarea.selectionStart || 0;
      const before = textarea.value.slice(0, pos);
      const lines = before.split('\n');
      onCursor(lines.length, lines[lines.length - 1].length + 1);
    }

    function textareaCaretMetrics() {
      const cs = getComputedStyle(textarea);
      const rect = textarea.getBoundingClientRect();
      const fontSize = parseFloat(cs.fontSize) || 13;
      const lineHeight = parseFloat(cs.lineHeight) || fontSize * 1.65;
      const padLeft = parseFloat(cs.paddingLeft) || 0;
      const padTop = parseFloat(cs.paddingTop) || 0;
      const measure = textareaCaretMetrics._canvas || (textareaCaretMetrics._canvas = document.createElement('canvas'));
      const ctx = measure.getContext('2d');
      ctx.font = (cs.fontWeight || '400') + ' ' + fontSize + 'px ' + (cs.fontFamily || 'monospace');
      const charWidth = ctx.measureText('MMMMMMMMMM').width / 10 || fontSize * 0.6;
      const before = textarea.value.slice(0, textarea.selectionStart || 0);
      const lines = before.split('\n');
      const line = lines.length - 1;
      const col = lines[lines.length - 1].length;
      return {
        x: rect.left + padLeft + col * charWidth - textarea.scrollLeft,
        y: rect.top + padTop + line * lineHeight - textarea.scrollTop,
        lineHeight: lineHeight,
        charWidth: charWidth,
        rect: rect
      };
    }

    function ensureFallbackSuggestEl() {
      if (fallbackSuggestEl) return fallbackSuggestEl;
      fallbackSuggestEl = document.createElement('div');
      fallbackSuggestEl.className = 'lsp-suggest';
      fallbackSuggestEl.setAttribute('role', 'listbox');
      fallbackSuggestEl.setAttribute('aria-label', 'Suggestions LSP');
      fallbackSuggestEl.hidden = true;
      document.body.appendChild(fallbackSuggestEl);
      fallbackSuggestEl.addEventListener('mousedown', function (event) {
        event.preventDefault();
      });
      fallbackSuggestEl.addEventListener('click', function (event) {
        const row = event.target.closest('[data-suggest-index]');
        if (!row) return;
        acceptFallbackSuggestion(Number(row.dataset.suggestIndex));
      });
      return fallbackSuggestEl;
    }

    function renderFallbackSuggest() {
      if (!fallbackSuggest) return;
      ensureFallbackSuggestEl();
      const esc = JA.escapeHtml;
      const items = fallbackSuggest.items;
      const active = fallbackSuggest.index;
      let html = '';
      const max = Math.min(items.length, 60);
      for (let i = 0; i < max; i++) {
        const it = items[i];
        const label = it.label != null ? String(it.label) : '';
        const detail = it.detail ? String(it.detail) : '';
        html += '<button type="button" role="option" aria-selected="' + (i === active) + '" class="lsp-suggest-item' + (i === active ? ' is-active' : '') + '" data-suggest-index="' + i + '">' +
          '<span class="lsp-suggest-label">' + esc(label) + '</span>' +
          (detail ? '<span class="lsp-suggest-detail">' + esc(detail) + '</span>' : '') +
          '</button>';
      }
      fallbackSuggestEl.innerHTML = html;
      fallbackSuggestEl.hidden = false;
      const m = textareaCaretMetrics();
      const width = Math.min(360, Math.max(220, m.rect.width - 20));
      fallbackSuggestEl.style.width = width + 'px';
      const height = Math.min(240, fallbackSuggestEl.scrollHeight || (max * 30 + 8));
      const left = Math.max(8, Math.min(window.innerWidth - width - 8, m.x));
      let top = m.y + m.lineHeight + 2;
      if (top + height > window.innerHeight - 8) top = Math.max(8, m.y - height - 2);
      fallbackSuggestEl.style.left = left + 'px';
      fallbackSuggestEl.style.top = top + 'px';
      const activeEl = fallbackSuggestEl.querySelector('.is-active');
      if (activeEl && activeEl.scrollIntoView) activeEl.scrollIntoView({ block: 'nearest' });
    }

    async function requestFallbackSuggest(manual) {
      if (isMonacoActive() || !textarea) return;
      if (!JA.LSP || !JA.LSP.isReady()) {
        if (manual) JA.toast('LSP Java en cours de démarrage…', 1500);
        return;
      }
      const seq = ++suggestSeq;
      const at = textarea.selectionStart || 0;
      const pos = positionForOffset(textarea.value, at);
      let result;
      try {
        result = await JA.LSP.complete(currentFile, pos.line, pos.character);
      } catch (_e) {
        result = null;
      }
      if (seq !== suggestSeq || isMonacoActive()) return;
      if ((textarea.selectionStart || 0) !== at) return;
      const items = result ? (Array.isArray(result) ? result : (result.items || [])) : [];
      if (!items.length) {
        if (fallbackSuggestEl) fallbackSuggestEl.hidden = true;
        fallbackSuggest = null;
        return;
      }
      fallbackSuggest = { items: items, index: 0, file: currentFile, at: at };
      renderFallbackSuggest();
    }

    function acceptFallbackSuggestion(index) {
      if (!fallbackSuggest || !textarea) return;
      const item = fallbackSuggest.items[index];
      if (!item) return;
      const text = textarea.value;
      let start = textarea.selectionStart || 0;
      let end = textarea.selectionEnd || 0;
      let insert = item.insertText != null ? item.insertText : (item.label || '');
      if (item.textEdit && typeof item.textEdit.newText === 'string') {
        insert = item.textEdit.newText;
        const r = item.textEdit.range || item.textEdit.insert || item.textEdit.replace;
        if (r && r.start && r.end) {
          start = offsetForPosition(text, r.start.line, r.start.character);
          end = offsetForPosition(text, r.end.line, r.end.character);
        }
      } else {
        let s = start;
        while (s > 0 && /[A-Za-z0-9_$]/.test(text.charAt(s - 1))) s--;
        start = s;
        end = Math.max(start, end);
      }
      if (item.insertTextFormat === 2 || /\$\{?\d+/.test(String(insert))) insert = stripSnippet(insert);
      textarea.setRangeText(String(insert), start, end, 'end');
      hideFallbackPopups();
      updateGutter();
      updateCursorFromTextarea();
      onChange(textarea.value);
      if (JA.LSP) JA.LSP.didChange(currentFile, textarea.value);
      textarea.focus();
    }

    function scheduleFallbackSuggest() {
      clearTimeout(suggestTimer);
      if (isMonacoActive() || !textarea || document.activeElement !== textarea) return;
      if (!JA.LSP || !JA.LSP.isReady()) return;
      const pos = textarea.selectionStart || 0;
      const ch = textarea.value.charAt(pos - 1);
      if (!ch || !/[A-Za-z0-9_$.@]/.test(ch)) return;
      suggestTimer = setTimeout(function () { requestFallbackSuggest(false); }, 260);
    }

    async function showFallbackHover() {
      if (isMonacoActive() || !textarea) return;
      if (!JA.LSP || !JA.LSP.isReady()) {
        JA.toast('LSP Java en cours de démarrage…', 1500);
        return;
      }
      const at = textarea.selectionStart || 0;
      const pos = positionForOffset(textarea.value, at);
      let result;
      try {
        result = await JA.LSP.hover(currentFile, pos.line, pos.character);
      } catch (_e) {
        result = null;
      }
      if (!fallbackHoverEl) {
        fallbackHoverEl = document.createElement('div');
        fallbackHoverEl.className = 'lsp-hover';
        fallbackHoverEl.hidden = true;
        document.body.appendChild(fallbackHoverEl);
      }
      const text = result && result.contents != null ? lspMarkdown(result.contents) : '';
      if (!text) {
        fallbackHoverEl.hidden = true;
        return;
      }
      fallbackHoverEl.innerHTML = JA.md && JA.md.render ? JA.md.render(text) : JA.escapeHtml(text);
      fallbackHoverEl.hidden = false;
      const m = textareaCaretMetrics();
      const width = Math.min(420, Math.max(240, m.rect.width - 20));
      fallbackHoverEl.style.width = width + 'px';
      const height = Math.min(260, fallbackHoverEl.scrollHeight || 80);
      const left = Math.max(8, Math.min(window.innerWidth - width - 8, m.x));
      let top = m.y + m.lineHeight + 4;
      if (top + height > window.innerHeight - 8) top = Math.max(8, m.y - height - 4);
      fallbackHoverEl.style.left = left + 'px';
      fallbackHoverEl.style.top = top + 'px';
    }

    function handleFallbackKeydown(event) {
      if (!textarea) return false;
      const suggestOpen = fallbackSuggest && fallbackSuggestEl && !fallbackSuggestEl.hidden;
      if (suggestOpen) {
        if (event.key === 'ArrowDown') {
          event.preventDefault();
          fallbackSuggest.index = Math.min(fallbackSuggest.items.length - 1, fallbackSuggest.index + 1);
          renderFallbackSuggest();
          return true;
        }
        if (event.key === 'ArrowUp') {
          event.preventDefault();
          fallbackSuggest.index = Math.max(0, fallbackSuggest.index - 1);
          renderFallbackSuggest();
          return true;
        }
        if (event.key === 'Enter' || event.key === 'Tab') {
          event.preventDefault();
          acceptFallbackSuggestion(fallbackSuggest.index);
          return true;
        }
        if (event.key === 'Escape') {
          event.preventDefault();
          hideFallbackPopups();
          return true;
        }
      }
      if ((event.ctrlKey || event.metaKey) && !event.altKey && (event.code === 'Space' || event.key === ' ')) {
        event.preventDefault();
        clearTimeout(suggestTimer);
        requestFallbackSuggest(true);
        return true;
      }
      if (event.key === 'F1' || (event.ctrlKey && event.shiftKey && (event.code === 'Space' || event.key === ' '))) {
        event.preventDefault();
        showFallbackHover();
        return true;
      }
      if (event.key === 'Escape' && fallbackHoverEl && !fallbackHoverEl.hidden) {
        fallbackHoverEl.hidden = true;
        return true;
      }
      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight' || event.key === 'Home' || event.key === 'End') {
        hideFallbackPopups();
      }
      return false;
    }

    // Fallback textarea listeners (also active if a script modifies #code-editor)
    if (textarea) {
      fallbackKeydownHandler = handleFallbackKeydown;
      textarea.addEventListener('input', function () {
        updateGutter();
        updateCursorFromTextarea();
        if (monacoEditor && !suppressChange && monacoEditor.getValue() !== textarea.value) {
          suppressChange = true;
          monacoEditor.setValue(textarea.value);
          suppressChange = false;
        }
        onChange(textarea.value);
        if (JA.LSP) JA.LSP.didChange(currentFile, textarea.value);
        scheduleFallbackSuggest();
      });

      textarea.addEventListener('scroll', function () {
        if (gutter) gutter.scrollTop = textarea.scrollTop;
        hideFallbackPopups();
      }, { passive: true });

      textarea.addEventListener('keydown', function (event) {
        if (fallbackKeydownHandler && fallbackKeydownHandler(event)) return;
        if (event.key === 'Tab' && !event.ctrlKey && !event.metaKey && !event.altKey) {
          event.preventDefault();
          const res = transformLines(textarea.value, textarea.selectionStart, textarea.selectionEnd, event.shiftKey ? 'unindent' : 'indent');
          textarea.value = res.value;
          textarea.selectionStart = res.selStart;
          textarea.selectionEnd = res.selEnd;
          updateGutter();
          onChange(textarea.value);
          if (JA.LSP) JA.LSP.didChange(currentFile, textarea.value);
          return;
        }
        if (event.key === 'Enter' && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey) {
          const start = textarea.selectionStart;
          const end = textarea.selectionEnd;
          if (start !== end) return;
          const before = textarea.value.slice(0, start);
          const lineStart = before.lastIndexOf('\n') + 1;
          const line = before.slice(lineStart);
          const indent = (line.match(/^[ \t]*/) || [''])[0];
          let ins = '\n' + indent;
          if (/[{(]\s*$/.test(line)) ins += '    ';
          event.preventDefault();
          textarea.setRangeText(ins, start, end, 'end');
          updateGutter();
          onChange(textarea.value);
          if (JA.LSP) JA.LSP.didChange(currentFile, textarea.value);
        }
      });

      ['keyup', 'click', 'select', 'focus'].forEach(function (evt) {
        textarea.addEventListener(evt, updateCursorFromTextarea);
      });
      textarea.addEventListener('click', function () { hideFallbackPopups(); });
      textarea.addEventListener('blur', function () {
        clearTimeout(suggestTimer);
        if (fallbackSuggestEl) fallbackSuggestEl.hidden = true;
        if (fallbackHoverEl) fallbackHoverEl.hidden = true;
        fallbackSuggest = null;
      });
    }

    if (JA.LSP && JA.LSP.onDiagnostics) {
      JA.LSP.onDiagnostics(function (info) {
        diagnosticsByFile.set(info.filePath, info.diagnostics || []);
        if (info.filePath === currentFile) renderDiagnostics();
        if (JA.renderProblemsPanel) JA.renderProblemsPanel();
      });
    }

    const controller = {
      isMonaco: function () { return isMonacoActive(); },
      getFile: function () { return currentFile; },
      getValue: function () {
        if (monacoEditor) return monacoEditor.getValue();
        return textarea ? textarea.value : '';
      },
      setValue: function (val, filePath) {
        const text = val == null ? '' : String(val);
        currentFile = filePath || currentFile;
        suppressChange = true;
        hideFallbackPopups();
        if (textarea) {
          textarea.value = text;
          updateGutter();
        }
        if (monacoEditor && monacoApi) {
          const model = monacoEditor.getModel();
          if (model) {
            const lang = languageForFile(currentFile);
            if (model.getLanguageId() !== lang) {
              monacoApi.editor.setModelLanguage(model, lang);
            }
            if (model.getValue() !== text) {
              model.setValue(text);
            }
          } else {
            monacoEditor.setValue(text);
          }
          monacoEditor.setScrollTop(0);
        }
        suppressChange = false;
        if (JA.LSP && JA.LSP.setActiveFile) JA.LSP.setActiveFile(currentFile);
        renderDiagnostics();
      },
      focus: function () {
        if (monacoEditor) monacoEditor.focus();
        else if (textarea) textarea.focus();
      },
      revealPosition: function (line, col) {
        const ln = Math.max(1, Number(line) || 1);
        const cl = Math.max(1, Number(col) || 1);
        if (monacoEditor) {
          const model = monacoEditor.getModel();
          const safeLine = model ? Math.min(model.getLineCount(), ln) : ln;
          monacoEditor.revealLineInCenter(safeLine);
          monacoEditor.setPosition({ lineNumber: safeLine, column: cl });
          monacoEditor.focus();
          return;
        }
        if (textarea) {
          const off = offsetForPosition(textarea.value, ln - 1, cl - 1);
          textarea.focus();
          textarea.selectionStart = off;
          textarea.selectionEnd = off;
          const cs = getComputedStyle(textarea);
          const lh = parseFloat(cs.lineHeight) || (parseFloat(cs.fontSize) * 1.65);
          textarea.scrollTop = Math.max(0, (ln - 1) * lh - textarea.clientHeight / 2);
          if (gutter) gutter.scrollTop = textarea.scrollTop;
          updateCursorFromTextarea();
        }
      },
      setCompileDiagnostics: function (list) {
        compileDiagsByFile.clear();
        (list || []).forEach(function (d) {
          if (!d || !d.filePath) return;
          if (!compileDiagsByFile.has(d.filePath)) compileDiagsByFile.set(d.filePath, []);
          compileDiagsByFile.get(d.filePath).push(d);
        });
        renderDiagnostics();
      },
      getAllLspDiagnostics: function () {
        const out = [];
        diagnosticsByFile.forEach(function (list, fp) {
          (list || []).forEach(function (d) {
            out.push({
              filePath: fp,
              line: d.range && d.range.start ? d.range.start.line + 1 : 1,
              column: d.range && d.range.start ? d.range.start.character + 1 : 1,
              severity: d.severity || 1,
              message: String(d.message || ''),
              source: d.source || 'jdtls'
            });
          });
        });
        return out;
      },
      layout: function () {
        if (monacoEditor) monacoEditor.layout();
        updateGutter();
      },
      setTheme: function () {
        if (monacoApi) applySiteTheme(monacoApi);
      },
      setTypography: function () {
        if (!monacoEditor || !monacoApi) return;
        const spec = JA.getMonoFontSpec ? JA.getMonoFontSpec() : { stack: "'IBM Plex Mono', monospace", ligatures: false };
        const size = (JA.state && JA.state.editorFontSize) || 13;
        monacoEditor.updateOptions({
          fontFamily: spec.stack,
          fontWeight: '400',
          fontSize: size,
          lineHeight: Math.round(size * 1.65),
          fontLigatures: !!spec.ligatures
        });
        if (document.fonts && document.fonts.ready) {
          document.fonts.ready.then(function () {
            monacoApi.editor.remeasureFonts();
            monacoEditor.layout();
          });
        } else {
          monacoApi.editor.remeasureFonts();
        }
      },
      updateGutter: updateGutter
    };

    function showFallback() {
      if (container) container.classList.add('hidden');
      if (fallbackWrap) fallbackWrap.classList.remove('hidden');
      updateGutter();
    }

    // Commence en fallback immédiatement pour une réactivité instantanée
    showFallback();
    if (opts.initialValue != null) {
      controller.setValue(opts.initialValue, opts.initialFile);
    }
    if (JA.LSP && JA.LSP.setActiveFile) JA.LSP.setActiveFile(currentFile);

    if (typeof window.require === 'function' && container) {
      const timer = setTimeout(function () { /* garde fallback si CDN lent */ }, 4500);
      try {
        window.require.config({
          paths: { vs: 'https://cdn.jsdelivr.net/npm/monaco-editor@0.52.2/min/vs' }
        });
        window.require(['vs/editor/editor.main'], function (monaco) {
          clearTimeout(timer);
          monacoApi = monaco;
          applySiteTheme(monaco);
          registerLspProviders(monaco, function () { return currentFile; });

          hideFallbackPopups();
          if (fallbackWrap) fallbackWrap.classList.add('hidden');
          container.classList.remove('hidden');

          const currentText = textarea ? textarea.value : (opts.initialValue || '');
          const fontSpec = JA.getMonoFontSpec ? JA.getMonoFontSpec() : { stack: "'IBM Plex Mono', ui-monospace, SFMono-Regular, Menlo, monospace", ligatures: false };
          const fontSize = (JA.state && JA.state.editorFontSize) || 13;

          monacoEditor = monaco.editor.create(container, {
            value: currentText,
            language: languageForFile(currentFile),
            theme: 'java-academy-site',
            fontFamily: fontSpec.stack,
            fontWeight: '400',
            fontSize: fontSize,
            lineHeight: Math.round(fontSize * 1.65),
            fontLigatures: !!fontSpec.ligatures,
            tabSize: 4,
            insertSpaces: true,
            minimap: { enabled: false },
            scrollBeyondLastLine: false,
            smoothScrolling: true,
            cursorBlinking: 'smooth',
            cursorSmoothCaretAnimation: 'on',
            renderLineHighlight: 'line',
            overviewRulerLanes: 0,
            hideCursorInOverviewRuler: true,
            overviewRulerBorder: false,
            padding: { top: 14, bottom: 14 },
            lineNumbers: 'on',
            lineNumbersMinChars: 4,
            lineDecorationsWidth: 12,
            glyphMargin: false,
            folding: true,
            bracketPairColorization: { enabled: true },
            autoClosingBrackets: 'always',
            autoClosingQuotes: 'always',
            suggestOnTriggerCharacters: true,
            quickSuggestions: { other: true, comments: false, strings: false },
            wordBasedSuggestions: 'off',
            fixedOverflowWidgets: true,
            scrollbar: {
              verticalScrollbarSize: 6,
              horizontalScrollbarSize: 6
            }
          });

          monacoEditor.onDidChangeModelContent(function () {
            if (suppressChange) return;
            const val = monacoEditor.getValue();
            if (textarea) textarea.value = val;
            onChange(val);
            if (JA.LSP) JA.LSP.didChange(currentFile, val);
          });

          monacoEditor.onDidChangeCursorPosition(function (e) {
            if (e && e.position) {
              onCursor(e.position.lineNumber, e.position.column);
            }
          });

          monacoEditor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.Enter, function () {
            onRun();
          });
          monacoEditor.addCommand(monaco.KeyMod.Shift | monaco.KeyCode.Enter, function () {
            if (JA.compileCode) JA.compileCode();
          });
          monacoEditor.addCommand(monaco.KeyMod.Alt | monaco.KeyMod.Shift | monaco.KeyCode.KeyF, function () {
            if (JA.formatActiveJavaFile) JA.formatActiveJavaFile();
          });
          monacoEditor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.Backquote, function () {
            if (JA.toggleTerminal) JA.toggleTerminal();
          });
          monacoEditor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyMod.Shift | monaco.KeyCode.Backquote, function () {
            if (JA.toggleTerminal) JA.toggleTerminal();
          });
          monacoEditor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.Space, function () {
            monacoEditor.trigger('lsp', 'editor.action.triggerSuggest', {});
          });

          renderDiagnostics();

          if (document.fonts && document.fonts.ready) {
            document.fonts.ready.then(function () {
              monaco.editor.remeasureFonts();
              monacoEditor.layout();
            });
          }
        }, function () {
          clearTimeout(timer);
          showFallback();
        });
      } catch (_e) {
        clearTimeout(timer);
        showFallback();
      }
    }

    return controller;
  };
})(window.JA = window.JA || {});
