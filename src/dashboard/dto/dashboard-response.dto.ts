import { ApiProperty } from '@nestjs/swagger';
import { PeriodInfoDto } from './period-info.dto';
import { CountsDto } from './counts.dto';
import { FinancialsDto } from './financials.dto';
import { LanguagePairDto } from './language-pair.dto';
import { ProjectTypeDto } from './project-type.dto';
import { RevenueByMonthDto } from './revenue-by-month.dto';
import { RecentItemsDto } from './recent-items.dto';

export class DashboardResponseDto {
  @ApiProperty()
  period: PeriodInfoDto;

  @ApiProperty()
  counts: CountsDto;

  @ApiProperty()
  financials: FinancialsDto;

  @ApiProperty({ type: [LanguagePairDto] })
  languagePairs: LanguagePairDto[];

  @ApiProperty({ type: [ProjectTypeDto] })
  projectTypes: ProjectTypeDto[];

  @ApiProperty({ type: [RevenueByMonthDto] })
  revenueByMonth: RevenueByMonthDto[];

  @ApiProperty()
  recentItems: RecentItemsDto;

  @ApiProperty()
  timestamp: string;
}
