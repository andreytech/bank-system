import { IsEmail, IsEnum, IsNumber, IsPositive, IsString, IsUUID, Min } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { Currency } from '../../database/entities/account.entity';

export class TransferDto {
  @ApiProperty({
    description: 'Email of the recipient user',
    example: 'user2@example.com',
  })
  @IsEmail()
  recipientEmail: string;

  @ApiProperty({
    description: 'Currency for the transfer (must match for both users)',
    enum: Currency,
    example: 'USD',
  })
  @IsEnum(Currency)
  currency: Currency;

  @ApiProperty({
    description: 'Amount to transfer (positive number with up to 2 decimal places)',
    example: 50.00,
  })
  @IsNumber({ maxDecimalPlaces: 2 })
  @IsPositive()
  @Min(0.01)
  amount: number;
}
