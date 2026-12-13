/* Lazy PDF viewer with highlighter marks. Used by the reader and the proof panel.
   window.ElverPdf.ensure()      -> loads pdf.js once
   new window.ElverPdf.Viewer({ container, onPageChange })
       .open(urlOrArrayBuffer), .goToPage(n), .setZoom(z), .highlight(quote, pages) */
(() => {

const PDFJS_SRC = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js";
const PDFJS_WORKER = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
const WORD_RE = /[\p{L}\p{N}'‘’ʻʼ`´­]+/gu;

let loading = null;

function ensure() {
    if (window.pdfjsLib) return Promise.resolve(window.pdfjsLib);
    if (!loading) {
        loading = new Promise((resolve, reject) => {
            const script = document.createElement("script");
            script.src = PDFJS_SRC;
            script.onload = () => {
                window.pdfjsLib.GlobalWorkerOptions.workerSrc = PDFJS_WORKER;
                resolve(window.pdfjsLib);
            };
            script.onerror = () => {
                loading = null;
                reject(new Error("pdf.js failed to load"));
            };
            document.head.appendChild(script);
        });
    }
    return loading;
}

function normWord(word) {
    return word
        .replace(/­/g, "")
        .replace(/[‘’ʻʼ`´]/g, "'")
        .toLowerCase()
        .replace(/^'+|'+$/g, "");
}

function quoteWords(text) {
    return (String(text || "").match(WORD_RE) || []).map(normWord).filter(Boolean);
}

/** Words of a page with the text items (and character ranges) they came from. */
function pageWords(items) {
    const words = [];
    let joinNext = false;

    items.forEach((item, idx) => {
        const str = item.str || "";
        let first = true;
        for (const match of str.matchAll(WORD_RE)) {
            const text = normWord(match[0]);
            if (!text) continue;
            const part = { idx, start: match.index, end: match.index + match[0].length };
            if (joinNext && first && words.length) {
                const prev = words[words.length - 1];
                prev.text += text;
                prev.parts.push(part);
            } else {
                words.push({ text, parts: [part] });
            }
            first = false;
        }

        const trimmed = str.replace(/\s+$/, "");
        if (!trimmed) return;
        // A hyphen at the end of a line glues the word to the next line ("bar-" + "chasi").
        const next = items[idx + 1];
        const lineEnds = item.hasEOL || !next ||
            Math.abs((next.transform?.[5] ?? 0) - (item.transform?.[5] ?? 0)) > Math.max(2, (item.height || 10) * 0.5);
        joinNext = /[-­]$/.test(trimmed) && lineEnds;
    });

    return words;
}

/** Best window of page words matching the quote; tolerant to small differences. */
function findWindow(words, quote) {
    const q = quoteWords(quote);
    if (!q.length || !words.length) return null;

    const starters = new Map();
    q.slice(0, Math.min(4, q.length)).forEach((word, index) => {
        if (!starters.has(word)) starters.set(word, index);
    });

    let best = null;
    for (let i = 0; i < words.length; i += 1) {
        if (!starters.has(words[i].text)) continue;
        let j = starters.get(words[i].text);
        let p = i;
        let matched = 0;
        let last = i;
        let misses = 0;

        while (p < words.length && j < q.length && misses <= 6) {
            if (words[p].text === q[j]) {
                matched += 1; last = p; p += 1; j += 1; misses = 0;
            } else if (j + 1 < q.length && words[p].text === q[j + 1]) {
                matched += 1; last = p; p += 1; j += 2; misses = 0;
            } else if (p + 1 < words.length && words[p + 1].text === q[j]) {
                p += 1; misses += 1;
            } else {
                p += 1; j += 1; misses += 1;
            }
        }

        if (!best || matched > best.matched) best = { start: i, end: last, matched };
    }

    if (!best) return null;
    const needed = q.length <= 3 ? q.length : Math.max(3, Math.ceil(q.length * 0.5));
    return best.matched >= needed ? best : null;
}

class Viewer {
    constructor({ container, onPageChange = null, maxWidth = 920 }) {
        this.container = container;
        this.onPageChange = onPageChange;
        this.maxWidth = maxWidth;
        this.zoom = 1;
        this.doc = null;
        this.pages = new Map();
        this.currentPage = 0;
    }

    async open(source) {
        const pdfjs = await ensure();
        const params = typeof source === "string" ? { url: source } : { data: source };
        this.doc = await pdfjs.getDocument(params).promise;

        const first = await this.doc.getPage(1);
        const viewport = first.getViewport({ scale: 1 });
        const ratio = viewport.height / viewport.width;

        const list = document.createElement("div");
        list.className = "pdf-pages";
        for (let n = 1; n <= this.doc.numPages; n += 1) {
            const el = document.createElement("div");
            el.className = "pdf-page";
            el.dataset.page = String(n);
            el.style.aspectRatio = `1 / ${ratio}`;
            el.setAttribute("aria-label", `Страница ${n}`);
            const number = document.createElement("span");
            number.className = "pdf-page-num";
            number.textContent = String(n);
            number.setAttribute("aria-hidden", "true");
            const marks = document.createElement("div");
            marks.className = "pdf-marks";
            el.append(number, marks);
            list.appendChild(el);
            this.pages.set(n, { el, marks, canvas: null, renderedWidth: 0, task: null });
        }
        this.container.replaceChildren(list);
        this.applyWidths();

        this.renderObserver = new IntersectionObserver((entries) => {
            entries.forEach((entry) => {
                if (entry.isIntersecting) this.renderPage(Number(entry.target.dataset.page));
            });
        }, { rootMargin: "800px 0px" });

        const visibility = new Map();
        this.trackObserver = new IntersectionObserver((entries) => {
            entries.forEach((entry) => visibility.set(Number(entry.target.dataset.page), entry.intersectionRatio));
            let bestPage = this.currentPage;
            let bestRatio = 0;
            visibility.forEach((ratioValue, page) => {
                if (ratioValue > bestRatio) { bestRatio = ratioValue; bestPage = page; }
            });
            if (bestPage && bestPage !== this.currentPage) {
                this.currentPage = bestPage;
                this.onPageChange?.(bestPage);
            }
        }, { threshold: [0, 0.25, 0.5, 0.75, 1] });

        this.pages.forEach(({ el }) => {
            this.renderObserver.observe(el);
            this.trackObserver.observe(el);
        });

        this.resizeHandler = () => this.applyWidths();
        window.addEventListener("resize", this.resizeHandler);
        return this.doc.numPages;
    }

    get numPages() {
        return this.doc?.numPages || 0;
    }

    baseWidth() {
        const available = this.container.clientWidth || this.maxWidth;
        return Math.max(260, Math.min(available - 8, this.maxWidth));
    }

    applyWidths() {
        const width = Math.round(this.baseWidth() * this.zoom);
        this.pages.forEach((entry, n) => {
            entry.el.style.width = `${width}px`;
            if (entry.canvas && entry.renderedWidth < width * 0.9) this.renderPage(n, true);
        });
    }

    setZoom(zoom) {
        this.zoom = Math.min(2.5, Math.max(0.5, zoom));
        this.applyWidths();
        return this.zoom;
    }

    async renderPage(n, force = false) {
        const entry = this.pages.get(n);
        if (!entry || !this.doc) return;
        if (entry.task && !force) return entry.task;

        entry.task = (async () => {
            const page = await this.doc.getPage(n);
            const base = page.getViewport({ scale: 1 });
            entry.el.style.aspectRatio = `${base.width} / ${base.height}`;
            const cssWidth = entry.el.clientWidth || this.baseWidth();
            const dpr = Math.min(window.devicePixelRatio || 1, 2);
            const viewport = page.getViewport({ scale: (cssWidth * dpr) / base.width });

            const canvas = document.createElement("canvas");
            canvas.width = Math.ceil(viewport.width);
            canvas.height = Math.ceil(viewport.height);
            await page.render({ canvasContext: canvas.getContext("2d", { alpha: false }), viewport }).promise;

            entry.canvas?.remove();
            entry.el.insertBefore(canvas, entry.marks);
            entry.canvas = canvas;
            entry.renderedWidth = cssWidth;
        })();

        try {
            await entry.task;
        } finally {
            if (force) entry.task = null;
        }
        return entry.task;
    }

    goToPage(n, behavior = "smooth") {
        const entry = this.pages.get(Number(n));
        if (!entry) return false;
        entry.el.scrollIntoView({ behavior, block: "start" });
        this.renderPage(Number(n));
        return true;
    }

    clearHighlights() {
        this.pages.forEach(({ marks }) => marks.replaceChildren());
    }

    /** Mark the quote on the first page (of `pageNumbers`) where it is found. */
    async highlight(quote, pageNumbers) {
        this.clearHighlights();
        if (!this.doc) return null;
        const unique = [...new Set(pageNumbers.filter((n) => n >= 1 && n <= this.doc.numPages))];

        for (const n of unique) {
            const rects = await this.findQuoteRects(n, quote);
            if (!rects.length) continue;
            const entry = this.pages.get(n);
            rects.forEach((rect, index) => {
                const mark = document.createElement("div");
                mark.className = "pdf-mark is-new";
                mark.style.left = `${rect.left}%`;
                mark.style.top = `${rect.top}%`;
                mark.style.width = `${rect.width}%`;
                mark.style.height = `${rect.height}%`;
                mark.style.animationDelay = `${Math.min(index * 60, 600)}ms`;
                entry.marks.appendChild(mark);
            });
            await this.renderPage(n);
            entry.marks.firstElementChild?.scrollIntoView({ behavior: "smooth", block: "center" });
            return n;
        }
        return null;
    }

    async findQuoteRects(n, quote) {
        const page = await this.doc.getPage(n);
        const viewport = page.getViewport({ scale: 1 });
        const content = await page.getTextContent();
        const items = content.items.filter((item) => typeof item.str === "string");
        const words = pageWords(items);
        const found = findWindow(words, quote);
        if (!found) return [];

        const ranges = new Map();
        for (let w = found.start; w <= found.end; w += 1) {
            words[w].parts.forEach(({ idx, start, end }) => {
                const range = ranges.get(idx);
                if (range) {
                    range.start = Math.min(range.start, start);
                    range.end = Math.max(range.end, end);
                } else {
                    ranges.set(idx, { start, end });
                }
            });
        }

        const util = window.pdfjsLib.Util;
        const rects = [];
        [...ranges.entries()].sort((a, b) => a[0] - b[0]).forEach(([idx, { start, end }]) => {
            const item = items[idx];
            const length = item.str.length || 1;
            const tx = util.transform(viewport.transform, item.transform);
            const fontHeight = Math.hypot(tx[2], tx[3]) || item.height || 10;
            const width = item.width * viewport.scale;
            const left = tx[4] + width * (start / length);
            const top = tx[5] - fontHeight * 0.88;
            rects.push({ left, top, width: width * ((end - start) / length), height: fontHeight * 1.12 });
        });

        // Merge pieces that sit on the same line.
        const merged = [];
        rects.forEach((rect) => {
            const prev = merged[merged.length - 1];
            if (prev && Math.abs(prev.top - rect.top) < rect.height * 0.4 && rect.left - (prev.left + prev.width) < rect.height) {
                const right = Math.max(prev.left + prev.width, rect.left + rect.width);
                prev.left = Math.min(prev.left, rect.left);
                prev.width = right - prev.left;
            } else {
                merged.push({ ...rect });
            }
        });

        return merged.map((rect) => ({
            left: (rect.left / viewport.width) * 100,
            top: (rect.top / viewport.height) * 100,
            width: (rect.width / viewport.width) * 100,
            height: (rect.height / viewport.height) * 100,
        }));
    }

    destroy() {
        this.renderObserver?.disconnect();
        this.trackObserver?.disconnect();
        window.removeEventListener("resize", this.resizeHandler);
        this.doc?.destroy();
    }
}

window.ElverPdf = { ensure, Viewer, quoteWords };

})();
