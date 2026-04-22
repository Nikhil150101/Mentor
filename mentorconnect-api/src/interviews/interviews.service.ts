import { Injectable, NotFoundException, ForbiddenException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma';
import { GeminiService } from './gemini.service';

@Injectable()
export class InterviewsService {
  constructor(
    private prisma: PrismaService,
    private gemini: GeminiService,
  ) {}

  async start(userId: string, dto: { category: string; difficulty: string }) {
    // Generate questions via Gemini
    const questions = await this.gemini.generateQuestions(dto.category, dto.difficulty);

    // Create interview with questions
    const interview = await this.prisma.interview.create({
      data: {
        userId,
        category: dto.category,
        difficulty: dto.difficulty,
        totalQs: questions.length,
        answers: {
          create: questions.map((q) => ({
            question: q.question,
            questionType: q.type,
            order: q.order,
          })),
        },
      },
      include: { answers: { orderBy: { order: 'asc' } } },
    });

    return interview;
  }

  async submitAnswer(userId: string, interviewId: string, dto: { order: number; answer: string }) {
    const interview = await this.prisma.interview.findUnique({ where: { id: interviewId } });
    if (!interview) throw new NotFoundException('Interview not found');
    if (interview.userId !== userId) throw new ForbiddenException('Not your interview');
    if (interview.status === 'completed') throw new BadRequestException('Interview already completed');

    if (dto.answer.length < 10) {
      throw new BadRequestException('Answer must be at least 10 characters');
    }

    const answerRecord = await this.prisma.interviewAnswer.findUnique({
      where: { interviewId_order: { interviewId, order: dto.order } },
    });
    if (!answerRecord) throw new NotFoundException('Question not found');

    // Evaluate via Gemini
    const evaluation = await this.gemini.evaluateAnswer(
      answerRecord.question,
      dto.answer,
      interview.category,
    );

    return this.prisma.interviewAnswer.update({
      where: { id: answerRecord.id },
      data: {
        userAnswer: dto.answer,
        aiEvaluation: evaluation.feedback,
        score: evaluation.score,
      },
    });
  }

  async complete(userId: string, interviewId: string) {
    const interview = await this.prisma.interview.findUnique({
      where: { id: interviewId },
      include: { answers: true },
    });
    if (!interview) throw new NotFoundException('Interview not found');
    if (interview.userId !== userId) throw new ForbiddenException('Not your interview');

    // Calculate average score
    const answeredQs = interview.answers.filter((a) => a.score !== null);
    const avgScore = answeredQs.length > 0
      ? answeredQs.reduce((sum, a) => sum + (a.score || 0), 0) / answeredQs.length
      : 0;

    return this.prisma.interview.update({
      where: { id: interviewId },
      data: { score: avgScore, status: 'completed' },
      include: { answers: { orderBy: { order: 'asc' } } },
    });
  }

  async findByUser(userId: string, page: number | string = 1, limit: number | string = 20) {
    const pageNum = Number(page) || 1;
    const limitNum = Number(limit) || 20;

    const [data, total] = await Promise.all([
      this.prisma.interview.findMany({
        where: { userId },
        skip: (pageNum - 1) * limitNum,
        take: limitNum,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.interview.count({ where: { userId } }),
    ]);
    return { data, total, page: pageNum, totalPages: Math.ceil(total / limitNum) };
  }

  async findById(userId: string, interviewId: string) {
    const interview = await this.prisma.interview.findUnique({
      where: { id: interviewId },
      include: { answers: { orderBy: { order: 'asc' } } },
    });
    if (!interview) throw new NotFoundException('Interview not found');
    if (interview.userId !== userId) throw new ForbiddenException('Not your interview');
    return interview;
  }
}
