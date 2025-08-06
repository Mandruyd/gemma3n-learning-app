import { io, Socket } from 'socket.io-client';
import { createClient } from '@/lib/supabase/client';

class SocketService {
  private socket: Socket | null = null;
  private battleSocket: Socket | null = null;

  async connect() {
    if (this.socket?.connected) {
      return this.socket;
    }

    const supabase = createClient();
    const { data: { session } } = await supabase.auth.getSession();
    
    if (!session?.access_token) {
      throw new Error('No authentication token available');
    }

    // Connect to main namespace
    this.socket = io(process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3003', {
      auth: {
        token: session.access_token
      },
      transports: ['websocket'],
      reconnection: true,
      reconnectionAttempts: 5,
      reconnectionDelay: 1000,
    });

    return new Promise<Socket>((resolve, reject) => {
      this.socket!.on('connect', () => {
        console.log('Socket connected:', this.socket!.id);
        resolve(this.socket!);
      });

      this.socket!.on('connect_error', (error) => {
        console.error('Socket connection error:', error);
        reject(error);
      });
    });
  }

  async connectBattleArena() {
    if (this.battleSocket?.connected) {
      return this.battleSocket;
    }

    const supabase = createClient();
    const { data: { session } } = await supabase.auth.getSession();
    
    if (!session?.access_token) {
      throw new Error('No authentication token available');
    }

    // Connect to battle arena namespace
    this.battleSocket = io(
      `${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3003'}/battle-arena`,
      {
        auth: {
          token: session.access_token
        },
        transports: ['websocket'],
        reconnection: true,
        reconnectionAttempts: 5,
        reconnectionDelay: 1000,
      }
    );

    return new Promise<Socket>((resolve, reject) => {
      this.battleSocket!.on('connect', () => {
        console.log('Battle socket connected:', this.battleSocket!.id);
        resolve(this.battleSocket!);
      });

      this.battleSocket!.on('connect_error', (error) => {
        console.error('Battle socket connection error:', error);
        reject(error);
      });
    });
  }

  disconnect() {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
    }
    if (this.battleSocket) {
      this.battleSocket.disconnect();
      this.battleSocket = null;
    }
  }

  getSocket(): Socket | null {
    return this.socket;
  }

  getBattleSocket(): Socket | null {
    return this.battleSocket;
  }
}

export const socketService = new SocketService();
