import mongoose, { Schema, Document } from "mongoose";
import { ref } from "node:process";

export interface ITodo extends Document {
  title: string;
  completed: boolean;
  deadline?: Date,
  description?: string,
  userId: string
}

const TodoSchema: Schema = new Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
    },
    completed: {
      type: Boolean,
      default: false,
    },
    deadline: {
      type: Date,
      required: false,
    },
    description: {
      type: String,
      default: "",
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },
  },
  {
    timestamps: true,
  }
);

export default mongoose.model<ITodo>("Todo", TodoSchema);