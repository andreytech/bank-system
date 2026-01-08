import { IsEnum, IsNumber, IsPositive, Min } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { Currency } from '../../database/entities/account.entity';

export class ExchangeDto {
  @ApiProperty({
    description: 'Source currency to exchange from',
    enum: Currency,
    example: 'USD',
  })
  @IsEnum(Currency)
  sourceCurrency: Currency;

  @ApiProperty({
    description: 'Target currency to exchange to',
    enum: Currency,
    example: 'EUR',
  })
  @IsEnum(Currency)
  targetCurrency: Currency;

  @ApiProperty({
    description: 'Amount to exchange from source currency (positive number with up to 2 decimal places)',
    example: 100.00,
  })
  @IsNumber({ maxDecimalPlaces: 2 })
  @IsPositive()
  @Min(0.01)
  amount: number;
}
