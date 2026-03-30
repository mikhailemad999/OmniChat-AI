import {
  Controller,
  Post,
  Param,
  Query,
  UseGuards,
  ParseUUIDPipe,
  Res,
} from '@nestjs/common';
import { Response } from 'express';
import { ExportService } from './export.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';

@Controller('export')
@UseGuards(JwtAuthGuard)
export class ExportController {
  constructor(private exportService: ExportService) {}

  @Post(':conversationId/markdown')
  async exportMarkdown(
    @CurrentUser() user: any,
    @Param('conversationId', ParseUUIDPipe) conversationId: string,
    @Res() res: Response,
  ) {
    const result = await this.exportService.exportToMarkdown(
      conversationId,
      user.sub,
    );

    res.setHeader('Content-Type', result.mimeType);
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${result.filename}"`,
    );
    res.send(result.content);
  }

  @Post(':conversationId/pdf')
  async exportPDF(
    @CurrentUser() user: any,
    @Param('conversationId', ParseUUIDPipe) conversationId: string,
    @Res() res: Response,
  ) {
    const result = await this.exportService.exportToPDF(
      conversationId,
      user.sub,
    );

    res.setHeader('Content-Type', 'text/html');
    res.send(result.content);
  }
}
