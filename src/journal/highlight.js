// Light syntax colouring for the journal's code blocks: a few regex rules per language, no package.
// One pass with one combined pattern, so a keyword inside a string or comment is never coloured.
// Classes: t-c comment, t-s string, t-n number, t-k keyword, t-f function name.

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const words = (s) => s.trim().split(/\s+/).join('|');

const PY_KW = words(`False None True and as assert async await break class continue def del elif else except finally for
    from global if import in is lambda nonlocal not or pass raise return try while with yield match case self print len range`);
const JS_KW = words(`async await break case catch class const continue default delete do else export extends false finally for
    from function if import in instanceof let new null of return static super switch this throw true try typeof undefined var
    void while yield`);
const SQL_KW = words(`select from where and or not in is null as on join left right inner outer full cross group by order having
    limit offset union all distinct case when then else end with insert into values update set delete create table view index
    drop alter primary key references count sum avg min max over partition rows between asc desc coalesce cast true false
    interval date filter exists like ilike lateral window`);

const NUM = String.raw`\b(?:0x[\da-f]+|\d[\d_]*(?:\.\d+)?(?:e[+-]?\d+)?)\b`;
const FN = String.raw`\b[A-Za-z_$][\w$]*(?=\s*\()`;

const LANGS = {
    python: {
        comment: String.raw`#[^\n]*`,
        string: String.raw`[rbfuRBFU]{0,2}(?:"""[\s\S]*?"""|'''[\s\S]*?'''|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*')`,
        kw: PY_KW, flags: 'g'
    },
    js: {
        comment: String.raw`\/\/[^\n]*|\/\*[\s\S]*?\*\/`,
        string: String.raw`\x60(?:\\[\s\S]|[^\x60\\])*\x60|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'`,
        kw: JS_KW, flags: 'g'
    },
    sql: {
        comment: String.raw`--[^\n]*|\/\*[\s\S]*?\*\/`,
        string: String.raw`'(?:''|[^'])*'`,
        kw: SQL_KW, flags: 'gi'
    }
};

const ALIAS = { py: 'python', python3: 'python', javascript: 'js', jsx: 'js', ts: 'js', typescript: 'js', tsx: 'js', mjs: 'js', json: 'js',
    postgres: 'sql', postgresql: 'sql', sqlite: 'sql', mysql: 'sql', bigquery: 'sql' };
const LABEL = { python: 'Python', js: 'JavaScript', ts: 'TypeScript', typescript: 'TypeScript', json: 'JSON', sql: 'SQL', text: 'Text', bash: 'Shell', sh: 'Shell', shell: 'Shell' };

const resolve = (lang) => {
    const l = String(lang || '').toLowerCase();
    return LANGS[l] ? l : ALIAS[l] || null;
};

export const langLabel = (lang) => {
    const l = String(lang || '').toLowerCase();
    return LABEL[l] || (l ? l.toUpperCase() : 'Code');
};

const cache = {};
function pattern(name) {
    if (cache[name]) return cache[name];
    const L = LANGS[name];
    const src = `(${L.comment})|(${L.string})|(${NUM})|(\\b(?:${L.kw})\\b)|(${FN})`;
    return (cache[name] = new RegExp(src, L.flags));
}

const CLASS = [null, 't-c', 't-s', 't-n', 't-k', 't-f'];

/** The code as HTML: escaped, with spans around the tokens worth colouring. */
export function highlight(code, lang) {
    const name = resolve(lang);
    if (!name) return esc(code);
    const re = pattern(name);
    re.lastIndex = 0;
    let out = '';
    let last = 0;
    let m;
    while ((m = re.exec(code))) {
        if (m[0] === '') { re.lastIndex++; continue; }
        const g = m.findIndex((v, i) => i > 0 && v !== undefined);
        out += esc(code.slice(last, m.index)) + `<span class="${CLASS[g]}">${esc(m[0])}</span>`;
        last = m.index + m[0].length;
    }
    return out + esc(code.slice(last));
}
