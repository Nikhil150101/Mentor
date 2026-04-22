import { IsString, MaxLength, IsOptional } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class SendMessageDto {
  @ApiProperty({ description: 'ID of the recipient' })
  @IsString()
  recipientId: string;

  @ApiProperty({ description: 'Content of the message', maxLength: 1000 })
  @IsString()
  @MaxLength(1000)
  content: string;

  @ApiPropertyOptional({ description: 'ID of the conversation' })
  @IsString()
  @IsOptional()
  conversationId?: string;
}
