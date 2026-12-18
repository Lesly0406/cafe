import { IsString, MinLength, IsNumber, Min, IsInt, MaxLength } from 'class-validator';
import { Type } from 'class-transformer';
export class ProductDto {
  @IsString() @MinLength(2) @MaxLength(100) name: string;
  @IsString() @MinLength(1) category: string;
  @Type(() => Number) @IsNumber() @Min(0.01) price: number;
  @Type(() => Number) @IsInt() @Min(0) stock: number;
}
