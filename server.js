// server.js
// A small Express backend that stores To-Do tasks in a JSON file.
// Endpoints:
//   GET    /api/tasks        -> list all tasks
//   POST   /api/tasks        -> create a new task
//   PUT    /api/tasks/:id    -> update a task (title and/or completed)
//   DELETE /api/tasks/:id    -> delete a task

const express = require("express");
const cors = require("cors");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const app = express();
const PORT = process.env.PORT || 5000;
const DATA_FILE = path.join(__dirname, "data", "tasks.json");

app.use(cors());
app.use(express.json());

// ---------- Helpers ----------

function readTasks() {
  try {
    const raw = fs.readFileSync(DATA_FILE, "utf-8");
    return JSON.parse(raw);
  } catch (err) {
    // If the file is missing or corrupted, start fresh instead of crashing.
    console.error("Could not read tasks.json, starting with an empty list:", err.message);
    return [];
  }
}

function writeTasks(tasks) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(tasks, null, 2));
}

// ---------- Routes ----------

// Health check
app.get("/api/health", (req, res) => {
  res.json({ status: "ok" });
});

// GET all tasks
app.get("/api/tasks", (req, res) => {
  const tasks = readTasks();
  res.json(tasks);
});

// POST a new task
app.post("/api/tasks", (req, res) => {
  const { title } = req.body;

  if (!title || !title.trim()) {
    return res.status(400).json({ error: "Task title is required." });
  }

  const tasks = readTasks();
  const newTask = {
    id: crypto.randomUUID(),
    title: title.trim(),
    completed: false,
    createdAt: new Date().toISOString(),
  };

  tasks.unshift(newTask);
  writeTasks(tasks);

  res.status(201).json(newTask);
});

// PUT (update) a task by id — supports updating title and/or completed
app.put("/api/tasks/:id", (req, res) => {
  const { id } = req.params;
  const { title, completed } = req.body;

  const tasks = readTasks();
  const task = tasks.find((t) => t.id === id);

  if (!task) {
    return res.status(404).json({ error: "Task not found." });
  }

  if (typeof title === "string") {
    if (!title.trim()) {
      return res.status(400).json({ error: "Task title cannot be empty." });
    }
    task.title = title.trim();
  }

  if (typeof completed === "boolean") {
    task.completed = completed;
  }

  writeTasks(tasks);
  res.json(task);
});

// DELETE a task by id
app.delete("/api/tasks/:id", (req, res) => {
  const { id } = req.params;
  const tasks = readTasks();
  const filtered = tasks.filter((t) => t.id !== id);

  if (filtered.length === tasks.length) {
    return res.status(404).json({ error: "Task not found." });
  }

  writeTasks(filtered);
  res.status(204).send();
});

app.listen(PORT, () => {
  console.log(`To-Do API running at http://localhost:${PORT}`);
});
