import { Module } from '@nestjs/common';
import { ScheduleModule } from '@nestjs/schedule';
import { MonitorService } from './monitor.service';
import { TelegramModule } from 'src/telegram/telegram.module';

@Module({
    imports: [ScheduleModule.forRoot(), TelegramModule],
    providers: [MonitorService],
})
export class MonitorModule {}
