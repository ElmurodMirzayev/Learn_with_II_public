/* Books a regular user adds for themselves. They are kept only in this browser
   (IndexedDB); the server never stores them. Requires pdf-viewer.js for ElverPdf.ensure(). */
(() => {

const DB_NAME = "elver-local";
const STORE = "books";
const HEADING_RE = /(§|^\s*\d+\s*[-–.]?\s*(mavzu|dars|тема|урок|lesson|topic)\b|^\s*(mavzu|тема|урок|lesson|chapter|глава|bob)\s*\d+)/i;

let dbPromise = null;

function openDb() {
    if (!dbPromise) {
        dbPromise = new Promise((resolve, reject) => {
            const request = indexedDB.open(DB_NAME, 1);
            request.onupgradeneeded = () => request.result.createObjectStore(STORE, { keyPath: "id" });
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    }
    return dbPromise;
}

async function run(mode, action) {
    const db = await openDb();
    return new Promise((resolve, reject) => {
        const tx = db.transaction(STORE, mode);
        const request = action(tx.objectStore(STORE));
        tx.oncomplete = () => resolve(request?.result);
        tx.onerror = () => reject(tx.error);
        tx.onabort = () => reject(tx.error);
    });
}

const list = async () => (await run("readonly", (s) => s.getAll()) || []).sort((a, b) => b.createdAt - a.createdAt);
const get = (id) => run("readonly", (s) => s.get(id));
const put = (book) => run("readwrite", (s) => s.put(book));
const remove = (id) => run("readwrite", (s) => s.delete(id));

function newId() {
    return window.crypto?.randomUUID?.() || `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
}

/** Page text and heading candidates, the same shape the server builds with PyMuPDF. */
async function extractPages(data, onProgress) {
    const pdfjs = await window.ElverPdf.ensure();
    const doc = await pdfjs.getDocument({ data }).promise;
    const raw = [];
    const sizes = [];

    for (let n = 1; n <= doc.numPages; n += 1) {
        const page = await doc.getPage(n);
        const content = await page.getTextContent();
        const lines = [];
        let current = null;

        content.items.forEach((item) => {
            if (typeof item.str !== "string") return;
            const y = item.transform[5];
            const size = Math.hypot(item.transform[2], item.transform[3]) || item.height || 0;
            if (!current || Math.abs(current.y - y) > Math.max(2, size * 0.5)) {
                if (current && current.text.trim()) lines.push(current);
                current = { y, text: "", size: 0 };
            }
            current.text += item.str;
            if (item.str.trim()) {
                current.size = Math.max(current.size, size);
                for (let k = 0; k < Math.max(1, Math.floor(item.str.length / 20)); k += 1) sizes.push(size);
            }
            if (item.hasEOL) {
                if (current.text.trim()) lines.push(current);
                current = null;
            }
        });
        if (current && current.text.trim()) lines.push(current);
        raw.push(lines);
        page.cleanup();
        onProgress?.(n, doc.numPages);
    }

    sizes.sort((a, b) => a - b);
    const body = sizes.length ? sizes[Math.floor(sizes.length / 2)] : 11;

    const pages = raw.map((lines, index) => ({
        number: index + 1,
        text: lines.map((l) => l.text.trim()).join("\n").slice(0, 50000),
        headings: lines
            .map((l) => ({ text: l.text.trim(), size: l.size }))
            .filter((l) => l.text.length >= 3 && l.text.length <= 140 && l.size < body * 3 &&
                (l.size >= body * 1.1 || HEADING_RE.test(l.text)))
            .map((l) => l.text)
            .slice(0, 60),
    }));

    const outline = [];
    try {
        const items = (await doc.getOutline()) || [];
        const flat = items.flatMap((item) => [item, ...(item.items || [])]);
        for (const item of flat.slice(0, 1000)) {
            const dest = typeof item.dest === "string" ? await doc.getDestination(item.dest) : item.dest;
            if (Array.isArray(dest) && dest[0]) {
                const index = await doc.getPageIndex(dest[0]);
                if (item.title?.trim()) outline.push({ title: item.title.trim(), page: index + 1 });
            }
        }
    } catch (_) {
        // The outline is only a fallback.
    }

    const pageCount = doc.numPages;
    await doc.destroy();
    return { pages, outline, pageCount };
}

async function structureOnServer(pages, outline) {
    const response = await window.fetchWithAuthRedirect("/my-books/structure", {
        method: "POST",
        headers: { "Content-Type": "application/json", "Accept": "application/json" },
        body: JSON.stringify({ pages, outline }),
    });
    const data = await window.readJson(response);
    if (!response.ok) {
        throw new Error(window.apiErrorMessage(response, data, "Не удалось разбить книгу на темы."));
    }
    return data.topics || [];
}

/** Read the stored PDF, split it into topics and save the result. */
async function structure(book, onStep) {
    try {
        onStep?.("read", 0, 0);
        const data = await book.pdf.arrayBuffer();
        const { pages, outline, pageCount } = await extractPages(data, (n, total) => onStep?.("read", n, total));
        onStep?.("structure");
        const topics = await structureOnServer(pages, outline);
        book.topics = topics.map((topic, index) => ({ id: index + 1, ...topic }));
        book.pageCount = pageCount;
        book.status = "done";
        book.error = null;
        await put(book);
        onStep?.("done", book.topics.length);
        return book;
    } catch (error) {
        book.status = "failed";
        book.error = error.message;
        await put(book);
        throw error;
    }
}

async function add({ title, author, description, cover, pdf }, onStep) {
    const book = {
        id: newId(),
        title,
        author,
        description,
        cover: cover || null,
        pdf,
        topics: [],
        status: "processing",
        error: null,
        createdAt: Date.now(),
    };
    await put(book);
    onStep?.("saved", book.id);
    return structure(book, onStep);
}

async function getTopic(bookId, topicId) {
    const book = await get(bookId);
    const topic = book?.topics?.find((t) => String(t.id) === String(topicId));
    return { book, topic };
}

window.LocalBooks = { list, get, put, remove, add, structure, getTopic };

})();
