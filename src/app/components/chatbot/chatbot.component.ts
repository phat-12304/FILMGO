import { Component, ViewChild, ElementRef, OnInit, AfterViewChecked, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { ChatbotService } from '../../services/chatbot.service';
import { AuthService } from '../../services/auth.service';
import { Subscription } from 'rxjs';

interface ChatMessage {
  from: 'bot' | 'user';
  text: string;
}

@Component({
  selector: 'app-chatbot',
  templateUrl: './chatbot.component.html',
  styleUrls: ['./chatbot.component.css'],
  standalone: true,
  imports: [CommonModule, FormsModule]
})
export class ChatbotComponent implements OnInit, AfterViewChecked, OnDestroy {
  isOpen = false;
  messages: ChatMessage[] = [];
  userInput = '';
  loading = false;
  showTodayButton = true;
  isLoggedIn = false;
  @ViewChild('messagesContainer') private messagesContainer!: ElementRef;
  private historyLoaded = false;
  private shouldScrollToBottom = false;
  private retryCount = 0;
  private maxRetries = 3;
  private authSubscription?: Subscription;

  constructor(
    private http: HttpClient,
    private chatbotService: ChatbotService,
    private authService: AuthService
  ) {}

  // Lifecycle hook: Khởi tạo component, kiểm tra đăng nhập
  ngOnInit(): void {
    this.checkAuthStatus();

    // Lắng nghe sự kiện thay đổi trạng thái đăng nhập
    this.authSubscription = this.authService.userDataChanged.subscribe(() => {
      console.log('Chatbot: Auth status changed, rechecking...');
      this.checkAuthStatus();
    });
  }

  // Kiểm tra trạng thái đăng nhập
  private checkAuthStatus(): void {
    this.authService.getMe().subscribe({
      next: (response) => {
        const wasLoggedIn = this.isLoggedIn;
        this.isLoggedIn = true;

        // Nếu vừa đăng nhập và chat đang mở, load lại lịch sử
        if (!wasLoggedIn && this.isOpen) {
          this.messages = [];
          this.historyLoaded = false;
          this.loadChatHistory();
        } else if (this.isOpen && !this.historyLoaded) {
          this.loadChatHistory();
        }
      },
      error: () => {
        this.isLoggedIn = false;
        this.messages = [];
        this.historyLoaded = false;
      }
    });
  }

  // Lifecycle hook: Sau mỗi lần view cập nhật, tự động scroll xuống cuối nếu cần
  ngAfterViewChecked(): void {
    if (this.isOpen && this.shouldScrollToBottom) {
      this.scrollToBottom();
      this.shouldScrollToBottom = false;
    }
  }

  // Lifecycle hook: Cleanup khi component bị destroy
  ngOnDestroy(): void {
    if (this.authSubscription) {
      this.authSubscription.unsubscribe();
    }
  }

  // Mở/tắt khung chat, load lại lịch sử nếu cần, hiển thị lời chào nếu chưa có tin nhắn
  toggleChat() {
    this.isOpen = !this.isOpen;
    if (this.isOpen) {
      if (!this.isLoggedIn) {
        this.messages = [{
          from: 'bot',
          text: 'Vui lòng đăng nhập để sử dụng tính năng chat!'
        }];
        return;
      }
      this.shouldScrollToBottom = true;
      if (!this.historyLoaded) {
        this.loadChatHistory();
      }
      if (this.messages.length === 0) {
        this.showGreeting();
      }
    }
  }

  // Đóng khung chat
  closeChat() {
    this.isOpen = false;
  }

  // Hiển thị lời chào mặc định khi chưa có tin nhắn nào
  showGreeting() {
    if (this.messages.length === 0) {
      this.messages = [
        { from: 'bot', text: 'Xin chào! Tôi là trợ lý ảo của FilmGo. Tôi có thể giúp bạn:' }
      ];
      this.showTodayButton = true;
    }
  }

  // Cuộn khung chat xuống cuối (dùng khi có tin nhắn mới)
  private scrollToBottom() {
    setTimeout(() => {
      if (this.messagesContainer) {
        this.messagesContainer.nativeElement.scrollTop = this.messagesContainer.nativeElement.scrollHeight;
      }
    }, 100);
  }

  // Xử lý khi người dùng bấm nút "Lịch chiếu hôm nay"
  handleTodayMovies() {
    this.showTodayButton = false;
    this.loading = true;
    this.chatbotService.sendMessage('Các phim trong hôm nay?').subscribe({
      next: (res) => {
        if (res?.data?.message) {
          this.handleBotResponse(this.parseHtmlBlock(res.data.message));
        }
        this.loading = false;
      },
      error: () => {
        this.messages.push({ from: 'bot', text: 'Xin lỗi, không lấy được danh sách phim hôm nay.' });
        this.scrollToBottom();
        this.loading = false;
      }
    });
  }

  // Gửi tin nhắn người dùng nhập lên server, nhận phản hồi và hiển thị
  sendMessage() {
    if (!this.isLoggedIn) {
      this.messages.push({
        from: 'bot',
        text: 'Vui lòng đăng nhập để sử dụng tính năng chat!'
      });
      return;
    }

    const msg = this.userInput.trim();
    if (!msg) return;
    this.messages.push({ from: 'user', text: msg });
    this.scrollToBottom();
    this.loading = true;
    this.chatbotService.sendMessage(msg).subscribe({
      next: (res) => {
        if (res?.data?.answer) {
          this.handleBotResponse(this.parseHtmlBlock(res.data.answer));
        } else if (res?.data?.message) {
          this.handleBotResponse(this.parseHtmlBlock(res.data.message));
        }
        this.loading = false;
        this.showTodayButton = false;
      },
      error: (error) => {
        this.messages.push({ from: 'bot', text: 'Xin lỗi, có lỗi xảy ra. Vui lòng thử lại sau.' });
        this.loading = false;
        this.scrollToBottom();
      }
    });
    this.userInput = '';
  }

  // Lấy lịch sử chat từ server, tách message bot thành nhiều ý nhỏ nếu cần
  private loadChatHistory() {
    this.loading = true;
    this.chatbotService.getChatHistory().subscribe({
      next: (res) => {
        this.retryCount = 0;
        this.historyLoaded = true;
        this.loading = false;
        this.messages = [];
        if (res?.data && Array.isArray(res.data)) {
          const chatHistory = [...res.data].reverse();
          chatHistory.forEach((msg: any) => {
            if (msg.role === 'user') {
              this.messages.push({ from: 'user', text: this.parseHtmlBlock(msg.content) });
            } else {
              this.splitBotMessage(this.parseHtmlBlock(msg.content)).forEach(text =>
                this.messages.push({ from: 'bot', text })
              );
            }
          });
          setTimeout(() => {
            this.shouldScrollToBottom = true;
          }, 100);
        } else {
          this.historyLoaded = true;
        }
      },
      error: (error) => {
        this.loading = false;
        this.historyLoaded = true;
        if (this.retryCount < this.maxRetries) {
          this.retryCount++;
          setTimeout(() => {
            this.loadChatHistory();
          }, 2000 * this.retryCount);
        } else {
          this.retryCount = 0;
        }
      }
    });
  }

  // Xử lý phản hồi bot: tách các đoạn <ul>/<li> hoặc <p> thành nhiều message nhỏ để hiển thị đẹp
  private handleBotResponse(html: string) {
    const ulMatch = html.match(/<ul>[\s\S]*?<\/ul>/);
    if (ulMatch) {
      const liMatches = ulMatch[0].match(/<li[\s\S]*?<\/li>/g);
      if (liMatches) {
        liMatches.forEach(li => {
          const text = li.replace(/<li>|<\/li>/g, '').trim();
          if (text) this.messages.push({ from: 'bot', text });
        });
        return;
      }
    }
    const pMatches = html.match(/<p[\s\S]*?<\/p>/g);
    if (pMatches && pMatches.length > 1) {
      const firstTwo = pMatches.slice(0, 2).map(p => p.replace(/<p>|<\/p>/g, '').trim()).filter(Boolean).join('<br>');
      if (firstTwo) this.messages.push({ from: 'bot', text: firstTwo });
      const restP = pMatches.slice(2).map(p => p.replace(/<p>|<\/p>/g, '').trim()).filter(Boolean).join('<br>');
      if (restP) this.messages.push({ from: 'bot', text: restP });
      this.scrollToBottom();
      return;
    }
    this.messages.push({ from: 'bot', text: html.replace(/<p>|<\/p>/g, '').trim() });
    this.scrollToBottom();
  }

  // Tách message bot thành nhiều ý nhỏ (nếu có <ul>/<li> hoặc nhiều <p>), trả về mảng string
  private splitBotMessage(html: string): string[] {
    const ulMatch = html.match(/<ul>[\s\S]*?<\/ul>/);
    if (ulMatch) {
      const liMatches = ulMatch[0].match(/<li[\s\S]*?<\/li>/g);
      if (liMatches) {
        return liMatches.map(li => li.replace(/<li>|<\/li>/g, '').trim()).filter(Boolean);
      }
    }
    const pMatches = html.match(/<p[\s\S]*?<\/p>/g);
    if (pMatches && pMatches.length > 0) {
      return pMatches.map(p => p.replace(/<p>|<\/p>/g, '').trim()).filter(Boolean);
    }
    return [html.replace(/<p>|<\/p>/g, '').trim()];
  }

  // Xử lý chuỗi: nếu có block ```html thì lấy phần trong block, nếu không trả về nguyên content
  private parseHtmlBlock(content: string): string {
    if (!content) return '';
    const htmlBlock = content.match(/```html([\s\S]*?)```/);
    if (htmlBlock) {
      return htmlBlock[1].trim();
    }
    return content;
  }
}
