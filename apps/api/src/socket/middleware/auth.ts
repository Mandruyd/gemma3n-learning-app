import { Socket } from 'socket.io';
import jwt from 'jsonwebtoken';
import { AuthPayload } from '../../types/battle.js';

// Get Supabase JWT secret from environment
const SUPABASE_JWT_SECRET = process.env.SUPABASE_JWT_SECRET || '';

export interface AuthenticatedSocket extends Socket {
  userId: string;
  username: string;
  auth: AuthPayload;
}

export const authenticateSocket = async (socket: Socket, next: (err?: Error) => void) => {
  try {
    const token = socket.handshake.auth.token;
    
    if (!token) {
      return next(new Error('No token provided'));
    }

    if (!SUPABASE_JWT_SECRET) {
      console.error('SUPABASE_JWT_SECRET not configured');
      return next(new Error('Server configuration error'));
    }

    // Verify the JWT token
    const decoded = jwt.verify(token, SUPABASE_JWT_SECRET) as any;
    
    // Extract user info from the token
    const authPayload: AuthPayload = {
      userId: decoded.sub,
      username: decoded.user_metadata?.username || 'Anonymous',
      email: decoded.email
    };

    // Attach auth info to socket
    (socket as AuthenticatedSocket).userId = authPayload.userId;
    (socket as AuthenticatedSocket).username = authPayload.username;
    (socket as AuthenticatedSocket).auth = authPayload;

    next();
  } catch (error) {
    console.error('Socket authentication error:', error);
    next(new Error('Authentication failed'));
  }
};
