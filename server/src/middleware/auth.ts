import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { prisma } from '../lib/prisma.js';

const JWT_SECRET = process.env.JWT_SECRET || 'super-secret-key-change-me-in-production';
export interface AuthRequest extends Request {
  user?: {
    id: string;
    email: string;
    name: string;
  };
  teamId?: string; // Set by authorizeTeamRole: the team whose membership was checked
}

export const authenticate = async (req: AuthRequest, res: Response, next: NextFunction) => {
  const authHeader = req.headers.authorization;
  const token = authHeader && authHeader.split(' ')[1];
  if (!token) {
    return res.status(401).json({ error: 'Authentication token required' });
  }

  let decoded: { id: string };
  try {
    decoded = jwt.verify(token, JWT_SECRET) as { id: string };
  } catch (error) {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }

  // Not inside the try: a database error must not look like an expired session
  const user = await prisma.user.findUnique({
    where: { id: decoded.id },
    select: { id: true, email: true, name: true },
  });
  if (!user) {
    return res.status(401).json({ error: 'User not found' });
  }

  req.user = user;
  next();
};
