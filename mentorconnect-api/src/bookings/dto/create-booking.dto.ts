import { IsString, IsNotEmpty, IsIn, IsNumber } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateBookingDto {
  @ApiProperty({ example: 'cluid12345' })
  @IsString()
  @IsNotEmpty()
  slotId: string;

  @ApiProperty({ example: 30, description: 'Duration in minutes (15, 30, or 60)' })
  @IsNumber()
  @IsIn([15, 30, 60])
  duration: number;
}
