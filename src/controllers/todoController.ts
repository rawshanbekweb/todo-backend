import { Response } from "express";
import Todo from "../models/Todo.js";
import { AuthRequest } from "../middleware/authMiddleware.js";

// Faqat shu userning todo'lari
export const getTodos = async (req: AuthRequest, res: Response) => {
  const todos = await Todo.find({ userId: req.userId }).sort({ createdAt: -1 });
  res.json(todos);
};

// Yangi todo yaratish
export const createTodo = async (req: AuthRequest, res: Response) => {
  const { title, deadline, description } = req.body;

  if (!title || !title.trim()) {
    return res.status(400).json({ message: "Title bo'sh bo'lmasligi kerak" });
  }

  const todo = await Todo.create({
  title: title.trim(),
  completed: false,
  deadline: deadline ? new Date(deadline) : undefined,
  description: description?.trim() || "",
  userId: req.userId!,
});

  res.status(201).json(todo);
};

// Todo yangilash (faqat egasi)
export const updateTodo = async (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const { title, completed, deadline, description } = req.body;

  const todo = await Todo.findOneAndUpdate(
    {
      _id: id,
      userId: req.userId!, // ❗️ bu yerda ! qo‘yish zarur
    },
    {
      ...(title !== undefined && { title }),
      ...(completed !== undefined && { completed }),

      // deadline bo‘sh bo‘lsa null qilamiz – undefined emas
      ...(deadline !== undefined && {
        deadline: deadline ? new Date(deadline) : null,
      }),

      ...(description !== undefined && {
        description: description?.trim() || "",
      }),
    },
    { new: true }
  );

  if (!todo) {
    return res.status(404).json({ message: "Topilmadi" });
  }

  res.json(todo);
};

// Todo o‘chirish (faqat egasi)
export const deleteTodo = async (req: AuthRequest, res: Response) => {
  const { id } = req.params;

  const todo = await Todo.findOneAndDelete({
    _id: id,
    userId: req.userId, // 🔐 faqat o‘zining todo'sini o‘chira oladi
  });

  if (!todo) return res.status(404).json({ message: "Topilmadi" });

  res.json({ message: "O‘chirildi" });
};