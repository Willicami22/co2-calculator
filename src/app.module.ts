import { Module } from '@nestjs/common';
import { EmissionModule } from './modules/emission/emission.module';

@Module({
  imports: [EmissionModule],
  controllers: [],
  providers: [],
})
export class AppModule {}
