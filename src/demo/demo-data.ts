interface DemoPoll {
  title: string;
  description: string;
  options: string[];
  /** Days from now; negative means the poll has closed. */
  closesInDays: number;
}

export const DEMO_POLLS: Record<'lagos' | 'abuja', DemoPoll[]> = {
  lagos: [
    {
      title: 'Which transport project should Lagos fund first?',
      description: 'One project gets priority in next year’s budget.',
      options: [
        'Extend the Blue Line rail',
        'More BRT lanes',
        'New ferry terminals',
      ],
      closesInDays: 6,
    },
    {
      title: 'How should flooding on the Island be tackled?',
      description: 'Pick the measure you want started before the next rains.',
      options: [
        'Clear and widen drains',
        'Stop building on wetlands',
        'Pumping stations',
      ],
      closesInDays: 4,
    },
    {
      title: 'Should markets open later on sanitation days?',
      description: 'Traders and residents are being asked before any change.',
      options: ['Yes, open at noon', 'No, keep current hours'],
      closesInDays: 3,
    },
    {
      title: 'Where should the next public library go?',
      description: 'The site with the most votes is surveyed first.',
      options: ['Ikorodu', 'Badagry', 'Alimosho'],
      closesInDays: -2,
    },
    {
      title: 'What should the youth centre offer on weekends?',
      description: 'This vote has closed, so the results are open.',
      options: [
        'Coding classes',
        'Football',
        'Music and drama',
        'Trade skills',
      ],
      closesInDays: -9,
    },
  ],
  abuja: [
    {
      title: 'Which road should be repaired first?',
      description: 'Crews can take on one major road this quarter.',
      options: ['Kubwa Expressway', 'Airport Road', 'Nyanya to Karu'],
      closesInDays: 5,
    },
    {
      title: 'Should streetlights move to solar power?',
      description: 'The switch would start in two area councils.',
      options: ['Yes', 'No', 'Only in areas with frequent outages'],
      closesInDays: -4,
    },
  ],
};
