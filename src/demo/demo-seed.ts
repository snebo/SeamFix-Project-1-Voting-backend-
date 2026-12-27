import * as bcrypt from 'bcrypt';
import { DataSource } from 'typeorm';
import { Poll, PollOption, User, UserRoles, Vote } from '../database/entities';
import { DEMO_ACCOUNTS, DEMO_EMAIL_DOMAIN } from './demo.config';
import { DEMO_POLLS } from './demo-data';

const DAY = 24 * 60 * 60 * 1000;
const FIRST = [
  'Chioma',
  'Emeka',
  'Aisha',
  'Bola',
  'Ibrahim',
  'Ngozi',
  'Femi',
  'Zainab',
  'Uche',
  'Kemi',
];
const LAST = ['Okafor', 'Bello', 'Adeyemi', 'Musa'];

/** Empties every table, including the request log, and writes fresh sample data. */
export async function seedDemo(dataSource: DataSource): Promise<void> {
  const voterHash = await bcrypt.hash(DEMO_ACCOUNTS[0].password, 10);
  const adminHash = await bcrypt.hash(DEMO_ACCOUNTS[1].password, 10);

  await dataSource.transaction(async (manager) => {
    await manager.query(
      'TRUNCATE TABLE votes, poll_options, polls, users, request_logs RESTART IDENTITY CASCADE',
    );

    const [voter, admin] = DEMO_ACCOUNTS;
    const accounts = await manager.save(User, [
      manager.create(User, {
        name: voter.name,
        email: voter.email,
        passkey: voterHash,
        state: 'lagos',
        roles: [UserRoles.USER],
      }),
      manager.create(User, {
        name: admin.name,
        email: admin.email,
        passkey: adminHash,
        state: 'lagos',
        roles: [UserRoles.USER, UserRoles.ADMIN],
      }),
    ]);

    // Sample voters fill the charts. They share a hash and are never offered as logins.
    const crowd = await manager.save(
      User,
      FIRST.flatMap((first, i) =>
        LAST.map((last, j) =>
          manager.create(User, {
            name: `${first} ${last}`,
            email: `${first}.${last}${DEMO_EMAIL_DOMAIN}`.toLowerCase(),
            passkey: voterHash,
            state: (i + j) % 3 === 0 ? 'abuja' : 'lagos',
          }),
        ),
      ),
    );

    for (const state of ['lagos', 'abuja'] as const) {
      const eligible = crowd.filter((user) => user.state === state);
      for (const [pollIndex, sample] of DEMO_POLLS[state].entries()) {
        const poll = await manager.save(
          Poll,
          manager.create(Poll, {
            title: sample.title,
            description: sample.description,
            state,
            createdBy: accounts[1].id,
            expiresAt: new Date(Date.now() + sample.closesInDays * DAY),
            isActive: sample.closesInDays > 0,
          }),
        );
        const options = await manager.save(
          PollOption,
          sample.options.map((label) =>
            manager.create(PollOption, { label, pollId: poll.id }),
          ),
        );
        // A fixed, uneven spread so every chart has a clear leader.
        const turnout = eligible.slice(0, eligible.length - pollIndex * 2);
        await manager.save(
          Vote,
          turnout.map((user, i) =>
            manager.create(Vote, {
              userId: user.id,
              pollId: poll.id,
              pollOptionId:
                options[
                  i % 5 < 2 ? pollIndex % options.length : i % options.length
                ].id,
            }),
          ),
        );
      }
    }
  });
}
