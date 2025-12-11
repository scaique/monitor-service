import { Injectable, Logger } from '@nestjs/common';

@Injectable()
export class TelegramService {
    private readonly logger = new Logger(TelegramService.name);

    private token = process.env.TELEGRAM_BOT_TOKEN;
    private chatId = process.env.TELEGRAM_CHAT_ID;

    async send(message: string): Promise<void> {
        try {
            const url = `https://api.telegram.org/bot${this.token}/sendMessage`;

            await fetch(url, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    chat_id: this.chatId,
                    text: message,
                    parse_mode: 'Markdown',
                }),
            });
        } catch (error) {
            this.logger.error('Erro ao enviar mensagem ao Telegram', error);
        }
    }
}
