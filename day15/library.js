import express from "express";

const START = [
  { id: 1, title: "Clean Code", pages: 464, lentTo: null, due: null },
  { id: 2, title: "Eloquent JavaScript", pages: 472, lentTo: null, due: null },
];

export function createLibrary({ today = () => new Date() } = {}) {
  const books = structuredClone(START);
  let nextId = books.reduce((max, b) => Math.max(max, b.id), 0) + 1;
  const app = express();

  async function findBook(id) {
    return books.find((b) => b.id === id);
  }

  app.get("/books", (req, res) => {
    const sorted = [...books].sort((a, b) => b.pages - a.pages);
    res.json(req.query.sort === "pages" ? sorted : books);
  });

  app.get("/books/free", (req, res) => {
    res.json(books.filter((b) => b.lentTo === null));
  });

  app.get("/books/:id", async (req, res) => {
    const book = await findBook(Number(req.params.id));
    if (!book) return res.status(404).json({ error: "Book not found" });
    return res.json(book);
  });

  app.use(express.json());

  app.post("/books", (req, res) => {
    const { title, pages } = req.body ?? {};
    if (
      typeof title !== "string" ||
      !title.trim() ||
      typeof pages !== "number" ||
      !Number.isFinite(pages) ||
      pages <= 0
    ) {
      return res.status(400).json({ error: "title and pages are needed" });
    }
    const book = { id: nextId++, title, pages, lentTo: null, due: null };
    books.push(book);
    return res.status(201).json(book);
  });

  app.post("/books/:id/lend", async (req, res) => {
    const book = await findBook(Number(req.params.id));
    if (!book) return res.status(404).json({ error: "Book not found" });
    if (book.lentTo !== null) {
      return res.status(409).json({ error: "Book is already lent out" });
    }
    const due = today();
    due.setDate(due.getDate() + 14);
    const yyyy = due.getFullYear();
    const mm = String(due.getMonth() + 1).padStart(2, "0");
    const dd = String(due.getDate()).padStart(2, "0");
    book.lentTo = req.body?.name ?? null;
    book.due = `${yyyy}-${mm}-${dd}`;
    return res.json(book);
  });

  app.delete("/books/:id", (req, res) => {
    const i = books.findIndex((b) => b.id === Number(req.params.id));
    if (i === -1) return res.status(404).json({ error: "Book not found" });
    books.splice(i, 1);
    return res.status(204).end();
  });

  app.use((err, req, res, next) => {
    res.status(500).json({ error: "Something went wrong" });
  });

  return app;
}