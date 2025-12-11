import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ScheduleModule } from '@nestjs/schedule';
import { MonitorModule } from './monitor/monitor.module';
import { TelegramModule } from './telegram/telegram.module';

@Module({
    imports: [ConfigModule.forRoot({ isGlobal: true }), ScheduleModule.forRoot(), MonitorModule, TelegramModule],
})
export class AppModule {}
