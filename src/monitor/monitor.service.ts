import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import * as fs from 'fs';
import * as path from 'path';
import { TelegramService } from 'src/telegram/telegram.service';

@Injectable()
export class MonitorService {
    private readonly logger = new Logger(MonitorService.name);

    private statusFile = path.join(process.cwd(), 'status.json');

    // Estado persistente carregado do arquivo
    private lastStatus: Record<string, 'UP' | 'DOWN'> = {};

    // Contadores para verificação consecutiva (anti falso-positivo)
    private failCount: Record<string, number> = {};
    private successCount: Record<string, number> = {};

    // ENV
    private xPassword = process.env.X_PASSWORD;
    private xPermissionKey = process.env.X_PERMISSION_KEY;
    private scaique = process.env.SCAIQUE;
    private app = process.env.APP;
    private unfollowers = process.env.UNFOLLOWERS;
    private xequematestudio = process.env.XEQUEMATESTUDIO;

    private services = [
        { name: 'Portfolio', url: this.scaique },
        { name: 'Serviço Estoque e Vendas', url: this.app, protected: true },
        { name: 'Unfollowers for Bluesky', url: this.unfollowers },
        { name: 'XequeMateStudio', url: this.xequematestudio },
    ];

    constructor(private telegram: TelegramService) {
        this.loadStatus();
    }


    // ---- Persistência ----
    private loadStatus() {
        try {
            if (fs.existsSync(this.statusFile)) {
                const data = fs.readFileSync(this.statusFile, 'utf8');
                this.lastStatus = JSON.parse(data);

                // Inicializa contadores (não precisam persistir)
                this.services.forEach(s => {
                    this.failCount[s.name] = 0;
                    this.successCount[s.name] = 0;
                });
            }
        } catch (e) {
            this.logger.error('Erro ao carregar status.json', e);
        }
    }

    private saveStatus() {
        fs.writeFileSync(this.statusFile, JSON.stringify(this.lastStatus, null, 2));
    }

    // ---- CRON ----
    @Cron(CronExpression.EVERY_MINUTE)
    async checkAllServices() {
        for (const service of this.services) {
            await this.checkService(service);
        }
    }

    // ---- Checagem ----
    private async checkService(service: any) {
        try {
            const controller = new AbortController();
            const timeout = setTimeout(() => controller.abort(), 15000); // timeout 15s

            const headers: Record<string, string> = {};
            if (service.protected) {
                headers['x-password'] = this.xPassword!;
                headers['x-permission-key'] = this.xPermissionKey!;
            }

            const response = await fetch(service.url, {
                method: 'GET',
                headers,
                signal: controller.signal,
            });

            clearTimeout(timeout);

            if (!response.ok) {
                return this.registerFailure(service, `Status: ${response.status}`);
            }

            this.registerSuccess(service);
        } catch (err: any) {
            this.registerFailure(service, err.message ?? 'Erro desconhecido');
        }
    }

    // ---- Falha consecutiva ----
    private async registerFailure(service: any, reason: string) {
        const name = service.name;

        this.failCount[name] = (this.failCount[name] || 0) + 1;
        this.successCount[name] = 0;

        // Somente alerta após 3 falhas consecutivas
        if (this.failCount[name] >= 3 && this.lastStatus[name] !== 'DOWN') {
            this.lastStatus[name] = 'DOWN';
            this.saveStatus();

            this.logger.error(`${name} caiu! Motivo: ${reason}`);

            await this.telegram.send(
                `⚠️ *${name} caiu!*\nMotivo: \`${reason}\`\n\n🕒 ${this.currentTime()}`
            );
        }
    }

    // ---- Sucesso consecutivo ----
    private async registerSuccess(service: any) {
        const name = service.name;

        this.successCount[name] = (this.successCount[name] || 0) + 1;
        this.failCount[name] = 0;

        // Só avisa depois de 3 sucessos consecutivos
        if (this.successCount[name] >= 3 && this.lastStatus[name] !== 'UP') {
            this.lastStatus[name] = 'UP';
            this.saveStatus();

            this.logger.log(`${name} voltou.`);

            await this.telegram.send(
                `✅ *${name} voltou!*\n\n🕒 ${this.currentTime()}`
            );
        }
    }

    // ---- Data + hora no formato BR ----
    private currentTime() {
        return new Date().toLocaleString('pt-BR', {
            timeZone: 'America/Sao_Paulo',
        });
    }
}
