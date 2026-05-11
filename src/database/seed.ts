import 'reflect-metadata';
import { DataSource } from 'typeorm';
import { faker } from '@faker-js/faker';

import * as bcrypt from 'bcrypt';
import { Poll, PollOption, User, Vote } from './entities';
enum VotingStates {
  LAGOS = 'lagos',
  ABUJA = 'abuja',
}
const states = Object.values(VotingStates);

export async function seed(dataSource: DataSource) {
  const userRepo = dataSource.getRepository(User);
  const pollRepo = dataSource.getRepository(Poll);
  const optionRepo = dataSource.getRepository(PollOption);
  const voteRepo = dataSource.getRepository(Vote);

  console.log('checking database ...');
  const count = await userRepo.count();
  if (count > 2) return;
  
  console.log('Cleaning database...');
  await dataSource.query(`
  TRUNCATE TABLE
    votes,
    poll_options,
    polls,
    users
  RESTART IDENTITY CASCADE;
`);

  // ======================================
  // USERS
  // ======================================

  console.log('Creating users...');

  const users: User[] = [];

  const passwordHash = await bcrypt.hash('password123', 10);

  for (let i = 0; i < 200; i++) {
    const state = faker.helpers.arrayElement(states);

    const user = userRepo.create({
      name: faker.person.fullName(),
      email: faker.internet.email().toLowerCase(),
      passkey: passwordHash,
      state,
    });

    users.push(user);
  }

  await userRepo.save(users);

  console.log(`Created ${users.length} users`);

  // ======================================
  // POLLS
  // ======================================

  console.log('Creating polls...');

  const polls: Poll[] = [];

  for (const state of states) {
    // create multiple polls per state
    for (let i = 0; i < 25; i++) {
      const randomCreator = faker.helpers.arrayElement(users);

      const poll = pollRepo.create({
        title: faker.company.catchPhrase(),
        description: faker.lorem.paragraph(),
        state,
        createdBy: randomCreator.id,
        expiresAt: faker.date.soon({
          days: Math.floor(Math.random() * (4 - 1)) + 1,
        }),
        isActive: true,
      });

      polls.push(poll);
    }
  }

  await pollRepo.save(polls);

  console.log(`Created ${polls.length} polls`);

  // ======================================
  // POLL OPTIONS
  // ======================================

  console.log('Creating poll options...');

  const allOptions: PollOption[] = [];

  for (const poll of polls) {
    const optionCount = faker.number.int({
      min: 2,
      max: 5,
    });

    const options: PollOption[] = [];

    for (let i = 0; i < optionCount; i++) {
      const option = optionRepo.create({
        label: faker.word.words({
          count: { min: 1, max: 3 },
        }),
        pollId: poll.id,
      });

      options.push(option);
    }

    const savedOptions = await optionRepo.save(options);

    allOptions.push(...savedOptions);
  }

  console.log(`Created ${allOptions.length} poll options`);

  // ======================================
  // VOTES
  // ======================================

  console.log('Creating votes...');

  const votes: Vote[] = [];

  for (const poll of polls) {
    // get options for this poll
    const pollOptions = allOptions.filter((o) => o.pollId === poll.id);

    // users from same state as poll
    const eligibleUsers = users.filter((u) => u.state === poll.state);

    // shuffle users
    const shuffled = faker.helpers.shuffle(eligibleUsers);

    // random number of voters
    const voterCount = faker.number.int({
      min: 20,
      max: Math.min(100, eligibleUsers.length),
    });

    const selectedVoters = shuffled.slice(0, voterCount);

    for (const user of selectedVoters) {
      const randomOption = faker.helpers.arrayElement(pollOptions);

      const vote = voteRepo.create({
        userId: user.id,
        pollId: poll.id,
        pollOptionId: randomOption.id,
      });

      votes.push(vote);
    }
  }

  // bulk insert
  await voteRepo.save(votes);

  console.log(`Created ${votes.length} votes`);

  console.log('Seeding completed');
}
