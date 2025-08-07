import { Injectable } from '@angular/core';
import Echo from 'laravel-echo';
import Pusher from 'pusher-js';
import { environment } from '../environments/environment';

// Đảm bảo Pusher gán vào window (Echo yêu cầu)
(window as any).Pusher = Pusher;

@Injectable({
  providedIn: 'root'
})
export class EchoService {
  public echo!: Echo<any>;

  constructor() {
    this.initializeEcho();
  }

  private initializeEcho(): void {
    const echoConfig: any = {
      broadcaster: environment.echo.broadcaster,
      key: environment.echo.key,
      wsHost: environment.echo.wsHost,
      wsPort: environment.echo.wsPort,
      forceTLS: environment.echo.forceTLS,
      encrypted: environment.echo.encrypted,
      disableStats: environment.echo.disableStats,
      cluster: environment.echo.cluster,
    };

    this.echo = new Echo<any>(echoConfig);

    // Bind sự kiện kết nối (debug)
    this.echo.connector.pusher.connection.bind('connected', () => {
      console.log('✅ Echo connected!');
    });
    this.echo.connector.pusher.connection.bind('disconnected', () => {
      console.log('❌ Echo disconnected!');
    });
    this.echo.connector.pusher.connection.bind('error', (err: any) => {
      console.error('❌ Echo connection error:', err);
    });
  }

  listenPublic(channelName: string): any {
    return this.echo.channel(channelName);
  }

  listenPrivate(channelName: string): any {
    return this.echo.private(channelName);
  }

  listenPresence(channelName: string): any {
    return this.echo.join(channelName);
  }

  /**
   * Lắng nghe kênh seat-updates cho realtime seat status
   */
  listenSeatUpdates(): any {
    return this.echo.channel('seat-updates');
  }

  /**
   * Gửi whisper event đến kênh
   */
  whisper(channelName: string, eventName: string, data: any): void {
    try {
      const channel = this.echo.channel(channelName);
      if (channel && channel.whisper) {
        channel.whisper(eventName, data);
        console.log(`📡 Whisper sent: ${eventName}`, data);
      }
    } catch (error) {
      console.error('❌ Error sending whisper:', error);
    }
  }

  /**
   * Gửi whisper event đến kênh private
   */
  whisperPrivate(channelName: string, eventName: string, data: any): void {
    try {
      const channel = this.echo.private(channelName);
      if (channel && channel.whisper) {
        channel.whisper(eventName, data);
        console.log(`📡 Private whisper sent: ${eventName}`, data);
      }
    } catch (error) {
      console.error('❌ Error sending private whisper:', error);
    }
  }

  /**
   * Kiểm tra kết nối Echo
   */
  isConnected(): boolean {
    return this.echo && this.echo.connector && this.echo.connector.pusher &&
           this.echo.connector.pusher.connection.state === 'connected';
  }

  disconnect(): void {
    if (this.echo) {
      this.echo.disconnect();
      console.log('🔌 Echo disconnected');
    }
  }
}
