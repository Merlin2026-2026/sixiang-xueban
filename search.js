/* 思政学伴 · 检索内核（浏览器/Node 通用） */
(function (root) {
  const STOP = new Set('的了和是在有与就都而及或被把对从到为我你他她它们这那一个不'.split(''));

  function grams(text) {
    const clean = String(text).replace(/[\s，。；：、！？""''（）()《》\-—]/g, '');
    const out = [];
    for (let i = 0; i < clean.length - 1; i++) out.push(clean.slice(i, i + 2));
    return out.filter((g) => !STOP.has(g[0]) && !STOP.has(g[1]));
  }

  function buildIndex(corpus) {
    const DF = new Map();
    for (const c of corpus) for (const g of new Set(grams(c.title + c.body))) DF.set(g, (DF.get(g) || 0) + 1);
    const N = corpus.length || 1;
    const idf = (g) => Math.log(1 + N / (1 + (DF.get(g) || 0)));
    return { DF, N, idf };
  }

  function score(q, c, idx) {
    const qg = [...new Set(grams(q))];
    let s = 0;
    for (const g of qg) {
      if (c.title.includes(g)) s += idx.idf(g) * 2.6;
      else if (c.body.includes(g)) s += idx.idf(g);
    }
    return s;
  }

  function search(q, corpus, idx, k) {
    const qgAll = [...new Set(grams(q))];
    const qg = qgAll.filter((g) => (idx.DF.get(g) || 0) <= idx.N * 0.35);
    if (!qg.length) return [];
    const out = [];
    for (const c of corpus) {
      const titleHit = qg.filter((g) => c.title.includes(g)).length;
      const bodyHit = qg.filter((g) => c.body.includes(g)).length;
      const s = score(q, c, idx);
      if (s > 0.6 && (titleHit >= 1 || bodyHit >= 3)) out.push({ ...c, s, titleHit, bodyHit });
    }
    out.sort((a, b) => b.s - a.s);
    return out.slice(0, k || 5);
  }

  /** 把 query 的词高亮出来（html 转义后） */
  function highlight(text, q) {
    const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    let html = esc(text);
    const qg = [...new Set(grams(q))];
    for (const g of qg) {
      html = html.split(esc(g)).join('<mark>' + esc(g) + '</mark>');
    }
    return html.replace(/<mark><mark>/g, '<mark>').replace(/<\/mark><\/mark>/g, '</mark>');
  }

  root.SXSearch = { grams, buildIndex, search, highlight };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.SXSearch;
})(typeof window !== 'undefined' ? window : globalThis);
