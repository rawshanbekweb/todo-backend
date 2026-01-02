import { Request, Response } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import crypto from "crypto";
import User from "../models/User.js";
import { generateAccessToken, generateRefreshToken } from "../utils/token.js";
import { sendVerificationEmail } from "../utils/mailer.js";
import {sendPasswordResetEmail} from "../utils/mailer.js";

export const register = async (req: Request, res: Response) => {
  try {
    const { email, password, name } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: "Email va parol majburiy" });
    }

    const exist = await User.findOne({ email });
    if (exist) {
      return res.status(400).json({ message: "Bu email band" });
    }

    const hashed = await bcrypt.hash(password, 10);

    const verifyToken = crypto.randomBytes(32).toString("hex");

    const user = await User.create({
      email,
      password: hashed,
      name,
      isVerified: false,
      verifyToken,
      verifyTokenExpires: new Date(Date.now() + 60 * 60 * 1000), // 1 soat
    });

    await sendVerificationEmail(email, verifyToken);

    res.status(201).json({
      message: "Ro'yxatdan o'tdingiz. Emailingizni tasdiqlang.",
    });
  } catch (err) {
    console.error("register xato:", err);
    res.status(500).json({ message: "Server xatosi" });
  }
};

export const verifyEmail = async (req: Request, res: Response) => {
  try {
    const token = req.query.token as string | undefined;
    if (!token) {
      return res.status(400).json({ message: "Token topilmadi" });
    }

    const user = await User.findOne({
      verifyToken: token,
      verifyTokenExpires: { $gt: new Date() },
    });

    if (!user) {
      return res
        .status(400)
        .json({ message: "Token noto'g'ri yoki muddati o'tgan" });
    }

    user.isVerified = true;
    user.verifyToken = undefined;
    user.verifyTokenExpires = undefined;
    await user.save();

    res.json({ message: "Email muvaffaqiyatli tasdiqlandi!" });
  } catch (err) {
    console.error("verifyEmail xato:", err);
    res.status(500).json({ message: "Server xatosi" });
  }
};

export const login = async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email });
    if (!user) return res.status(400).json({ message: "Email yoki parol noto‘g‘ri" });

    const match = await bcrypt.compare(password, user.password);
    if (!match) return res.status(400).json({ message: "Email yoki parol noto‘g‘ri" });

    if (!user.isVerified) {
      return res.status(403).json({ message: "Avval emailingizni tasdiqlang." });
    }

    const accessToken = generateAccessToken(user._id.toString());
    const refreshToken = generateRefreshToken(user._id.toString());

    user.refreshToken = refreshToken;
    await user.save();

    // 🔥 REFRESH TOKEN COOKIE GA YOZILADI
    res.cookie("refreshToken", refreshToken, {
      httpOnly: true,
      sameSite: "lax",
      secure: false,       // deployda true
      maxAge: 30 * 24 * 60 * 60 * 1000,
    });

    return res.json({
      accessToken,
      user: {
        _id: user._id,
        email: user.email,
        name: user.name,
      },
    });

  } catch (err) {
    console.error("login xato:", err);
    res.status(500).json({ message: "Server xatosi" });
  }
};

export const forgotPassword = async (req: Request, res: Response) => {
  const { email } = req.body;

  const user = await User.findOne({ email });

  // maxfiylik uchun baribir "yuborildi" deymiz
  if (!user) {
    return res.json({ message: "Agar foydalanuvchi mavjud bo‘lsa email yuborildi" });
  }

  const token = crypto.randomBytes(32).toString("hex");

  user.resetPasswordToken = token;
  user.resetPasswordExpires = new Date(Date.now() + 10 * 60 * 1000); // 10 daqiqa
  await user.save();

  await sendPasswordResetEmail(email, token);

  res.json({ message: "Reset link emailingizga yuborildi" });
};

export const resetPassword = async (req: Request, res: Response) => {
  const { token, newPassword } = req.body;

  const user = await User.findOne({
    resetPasswordToken: token,
    resetPasswordExpires: { $gt: new Date() },
  });

  if (!user) {
    return res.status(400).json({ message: "Token noto'g'ri yoki eskirgan" });
  }

  const hashed = await bcrypt.hash(newPassword, 10);

  user.password = hashed;
  user.resetPasswordToken = undefined;
  user.resetPasswordExpires = undefined;

  await user.save();

  res.json({ message: "Parol muvaffaqiyatli yangilandi" });
};
// refresh, logout funksiyalaring avvalgidek qolishi mumkin

export const refresh = async (req: Request, res: Response) => {
  const token = req.cookies.refreshToken;

  if (!token)
    return res.status(401).json({ message: "Refresh token yo‘q" });

  const user = await User.findOne({ refreshToken: token });

  if (!user)
    return res.status(403).json({ message: "Refresh token noto‘g‘ri" });

  try {
    jwt.verify(token, process.env.REFRESH_TOKEN_SECRET as string);

    const newAccess = generateAccessToken(user._id.toString());
    const newRefresh = generateRefreshToken(user._id.toString());

    user.refreshToken = newRefresh;
    await user.save();

    res.cookie("refreshToken", newRefresh, {
      httpOnly: true,
      secure: false,
      sameSite: "lax",
      maxAge: 30 * 24 * 60 * 60 * 1000,
    });

    res.json({ accessToken: newAccess });

  } catch (e) {
    return res.status(403).json({ message: "Refresh token muddati tugagan" });
  }
};

export const logout = async (req: Request, res: Response) => {
  const refreshToken = req.cookies.refreshToken;

  if (refreshToken) {
    await User.findOneAndUpdate(
      { refreshToken },
      { refreshToken: null }
    );
  }

  res.clearCookie("refreshToken", {
    httpOnly: true,
    sameSite: "lax",
    secure: false,
  });

  res.json({ message: "Logged out" });
};