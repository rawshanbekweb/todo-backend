import { Router } from "express";
import { register, login, verifyEmail, refresh, logout, forgotPassword, resetPassword } from "../controllers/authController.js";
import {authMiddleware} from "../middleware/authMiddleware.js";
import User from "../models/User.js";
import { AuthRequest } from "../middleware/authMiddleware.js";

const router = Router();

router.post("/register", register);
router.post("/login", login);
router.get("/verify-email", verifyEmail);
router.post("/refresh", refresh);
router.post("/logout", logout);
router.post("/forgot-password", forgotPassword);
router.post("/reset-password", resetPassword);
router.get(
  "/profile",
  authMiddleware,
  async (req: AuthRequest, res) => {
    try {
      const user = await User.findById(req.userId).select("-password -refreshToken");

      if (!user) {
        return res.status(404).json({ message: "Foydalanuvchi topilmadi" });
      }

      res.json(user);
    } catch (e) {
      res.status(500).json({ message: "Server xatosi" });
    }
  }
);

export default router;