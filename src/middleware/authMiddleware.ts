import type { Request, Response, NextFunction } from "express";
import jwt, { JwtPayload } from "jsonwebtoken";

export interface AuthRequest extends Request {
  userId?: string;
}

export const authMiddleware = (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  const authHeader = req.headers.authorization;

  // 1) Header borligini va Bearer ekanini tekshiramiz
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({ message: "Token yo‘q" });
  }

  // 2) Tokenni ajratib olamiz
  const parts = authHeader.split(" ");
  const token = parts[1];

  if (!token) {
    return res.status(401).json({ message: "Token yo‘q" });
  }

  try {
    const decoded = jwt.verify(
      token,
      process.env.ACCESS_TOKEN_SECRET as string
    );

    if (typeof decoded !== "object" || decoded === null) {
      return res.status(401).json({ message: "Yaroqsiz token" });
    }

    const payload = decoded as JwtPayload & { userId?: string };

    if (!payload.userId) {
      return res.status(401).json({ message: "Yaroqsiz token" });
    }

    // 4) userId ni requestga yozib qo‘yamiz
    req.userId = payload.userId;

    console.log("Auth middleware ishladi, userId:", req.userId);

    next();
  } catch (err) {
    return res
      .status(401)
      .json({ message: "Access token noto‘g‘ri yoki muddati o‘tgan" });
  }
};