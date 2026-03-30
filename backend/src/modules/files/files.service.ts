import {
  Injectable,
  Logger,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ConfigService } from '@nestjs/config';
import * as fs from 'fs';
import * as path from 'path';
import * as pdfParse from 'pdf-parse';
import { parse } from 'csv-parse/sync';
import { File, FileStatus } from '../../database/entities/file.entity';
import { EmbeddingsService } from '../embeddings/embeddings.service';

@Injectable()
export class FilesService {
  private readonly logger = new Logger(FilesService.name);
  private readonly uploadDir: string;

  constructor(
    @InjectRepository(File)
    private filesRepository: Repository<File>,
    private configService: ConfigService,
    private embeddingsService: EmbeddingsService,
  ) {
    this.uploadDir = this.configService.get('upload.dir', './uploads');
    this.ensureUploadDir();
  }

  private ensureUploadDir() {
    if (!fs.existsSync(this.uploadDir)) {
      fs.mkdirSync(this.uploadDir, { recursive: true });
    }
  }

  async upload(userId: string, file: Express.Multer.File) {
    // Validate file type
    const allowedTypes = [
      'application/pdf',
      'text/plain',
      'text/csv',
      'text/markdown',
      'application/json',
    ];

    if (!allowedTypes.includes(file.mimetype)) {
      throw new BadRequestException(
        'File type not supported. Allowed: PDF, TXT, CSV, MD, JSON',
      );
    }

    // Generate unique filename
    const uniqueName = `${Date.now()}-${file.originalname}`;
    const filePath = path.join(this.uploadDir, uniqueName);

    // Save file to disk
    fs.writeFileSync(filePath, file.buffer);

    // Create file record
    const fileRecord = this.filesRepository.create({
      userId,
      filename: uniqueName,
      originalName: file.originalname,
      mimeType: file.mimetype,
      size: file.size,
      path: filePath,
      status: FileStatus.PENDING,
    });

    const saved = await this.filesRepository.save(fileRecord);

    // Process file asynchronously
    this.processFile(saved.id).catch((error) => {
      this.logger.error(`Error processing file ${saved.id}:`, error);
    });

    return saved;
  }

  async processFile(fileId: string) {
    const file = await this.filesRepository.findOne({
      where: { id: fileId },
    });

    if (!file) {
      throw new NotFoundException('File not found');
    }

    // Update status to processing
    file.status = FileStatus.PROCESSING;
    await this.filesRepository.save(file);

    try {
      // Parse file content
      const content = await this.parseFile(file.path, file.mimeType);

      // Update file with content
      file.content = content;
      file.status = FileStatus.COMPLETED;
      await this.filesRepository.save(file);

      // Generate embeddings
      const chunks = this.chunkText(content, 500, 50);
      const embeddings = await this.embeddingsService.getEmbeddings(chunks);

      await this.embeddingsService.addDocuments(
        file.userId,
        file.id,
        chunks,
        embeddings,
        {
          filename: file.originalName,
          mimeType: file.mimeType,
        },
      );

      file.chunkCount = chunks.length;
      await this.filesRepository.save(file);

      this.logger.log(
        `File processed successfully: ${file.id} (${chunks.length} chunks)`,
      );
    } catch (error) {
      file.status = FileStatus.FAILED;
      file.metadata = { error: error.message };
      await this.filesRepository.save(file);
      throw error;
    }
  }

  private async parseFile(filePath: string, mimeType: string): Promise<string> {
    const fileBuffer = fs.readFileSync(filePath);

    switch (mimeType) {
      case 'application/pdf':
        const pdfData = await pdfParse(fileBuffer);
        return pdfData.text;

      case 'text/csv':
        const csvRecords = parse(fileBuffer.toString(), {
          columns: true,
          skip_empty_lines: true,
        });
        return JSON.stringify(csvRecords, null, 2);

      case 'text/plain':
      case 'text/markdown':
      case 'application/json':
        return fileBuffer.toString('utf-8');

      default:
        throw new BadRequestException('Unsupported file type');
    }
  }

  private chunkText(
    text: string,
    chunkSize: number,
    overlap: number,
  ): string[] {
    const chunks: string[] = [];
    let start = 0;

    while (start < text.length) {
      let end = start + chunkSize;

      if (end < text.length) {
        const sentenceEnd = text.lastIndexOf('.', end);
        if (sentenceEnd > start && sentenceEnd < end) {
          end = sentenceEnd + 1;
        } else {
          const wordEnd = text.lastIndexOf(' ', end);
          if (wordEnd > start && wordEnd < end) {
            end = wordEnd;
          }
        }
      }

      chunks.push(text.slice(start, end).trim());
      start = end - overlap;
    }

    return chunks.filter((chunk) => chunk.length > 0);
  }

  async findAll(userId: string, options?: { page?: number; limit?: number }) {
    const page = options?.page || 1;
    const limit = options?.limit || 20;

    const [files, total] = await this.filesRepository.findAndCount({
      where: { userId },
      order: { createdAt: 'DESC' },
      skip: (page - 1) * limit,
      take: limit,
    });

    return {
      data: files,
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async findById(id: string, userId: string) {
    const file = await this.filesRepository.findOne({
      where: { id, userId },
    });

    if (!file) {
      throw new NotFoundException('File not found');
    }

    return file;
  }

  async remove(id: string, userId: string) {
    const file = await this.findById(id, userId);

    // Delete file from disk
    if (fs.existsSync(file.path)) {
      fs.unlinkSync(file.path);
    }

    // Delete embeddings
    await this.embeddingsService.deleteByDocumentId(userId, id);

    // Delete record
    await this.filesRepository.remove(file);
  }

  async getFileContent(id: string, userId: string) {
    const file = await this.findById(id, userId);
    return file.content;
  }
}
