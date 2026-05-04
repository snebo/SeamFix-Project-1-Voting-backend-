import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  UseGuards,
} from '@nestjs/common';
import { VoteService } from './vote.service';
import { RolesGuard } from '../../auth/guards/role.guard';
import { Roles } from '../../auth/decorators/role.decorator';
import { UserRoles } from '../../database/entities';
import { AuthGuard } from '../../auth/guards/auth.guard';
import { CastVoteDto } from './dto/cast-vote.dto';
import { CurrentUser } from '../../auth/decorators/user.decorator';
import type { JwtPayload } from '../../auth/auth.service';

@UseGuards(AuthGuard)
@Controller('vote')
export class VoteController {
  constructor(private readonly voteService: VoteService) {}

  @Post()
  @UseGuards(RolesGuard)
  @Roles([UserRoles.USER])
  async castVote(@Body() dto: CastVoteDto, @CurrentUser() user: JwtPayload) {
    return await this.voteService.castVote(dto, user.sub);
  }

  @Get('me')
  findMyVotes(@CurrentUser() user: JwtPayload) {
    return this.voteService.findVotesByUser(user.sub);
  }

  @Get('me/:voteId')
  findOneVote(
    @Param('voteId', ParseUUIDPipe) voteId: string,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.voteService.findOneVote(voteId, user.sub);
  }

  @Get('user/:userId')
  @UseGuards(RolesGuard)
  @Roles([UserRoles.ADMIN])
  findVotesByUser(@Param('userId', ParseUUIDPipe) userId: string) {
    return this.voteService.findVotesByUser(userId);
  }
}
