import type { NewQuestion } from '../../worker/src/model'

/** For teams with no agent connected yet. An agent's questions are better, because they come from the problem statement. */
export const STANDARD: NewQuestion[] = [
  {
    text: 'Who exactly is this for?', why: 'One clear person makes every later choice easier, and judges remember them.',
    options: [
      { label: 'One person with an urgent problem', note: 'You build one short path that fixes it. Easiest to demo, but it has to work well.' },
      { label: 'Two sides who need each other', note: 'Such as a customer and a shop. You build two screens that talk to each other. A stronger story, about twice the work.' },
      { label: 'A group or organisation', note: 'Such as a college or a clinic. You build a dashboard with believable data. Looks complete, harder to make people care about.' },
    ],
  },
  {
    text: 'What will the judges see in the first minute of the demo?', why: 'Build this first. Everything else only supports it.',
    options: [
      { label: 'Someone solves the problem from start to finish', note: 'One full path, working for real. Safest choice, and it proves the idea.' },
      { label: 'A surprising moment', note: 'Such as AI understanding a messy photo or voice note. Most memorable, but have a backup in case it fails live.' },
      { label: 'A clear before and after', note: 'Show the slow way, then yours. Little to build, and it needs good storytelling.' },
    ],
  },
  {
    text: 'What are you building it as?', why: 'This decides which tools you use and how much time goes into setting up.',
    options: [
      { label: 'A website that works on phones', note: 'Fastest to build and share. Judges open it with a link. No app store features.' },
      { label: 'A phone app', note: 'Feels real in someone’s hand and can use the camera or location easily. Expect a few extra hours of setup.' },
      { label: 'A bot in WhatsApp, Telegram or Discord', note: 'Hardly any screens to design. Getting access can take time, so check that first.' },
      { label: 'Hardware with a small app', note: 'Stands out on the table. Parts break, so plan a recorded backup.' },
    ],
  },
  {
    text: 'How much of it uses AI?', why: 'AI can be the best part of the demo or the part that breaks it.',
    options: [
      { label: 'It’s the main idea', note: 'Test it in the first two hours. If the answers aren’t good enough, you still have time to change.' },
      { label: 'It helps with one step', note: 'Such as sorting, summarising or translating. Useful, and the app still works without it.' },
      { label: 'None', note: 'Fewer things to go wrong. You’ll need another reason for judges to remember you.' },
    ],
  },
  {
    text: 'Where does the data come from?', why: 'Waiting for real data is a common way to lose half a day.',
    options: [
      { label: 'Made-up data that looks real', note: 'Ready in under an hour, so everyone can start at once. Tell the judges it’s sample data.' },
      { label: 'A public source', note: 'More convincing. Someone has to find it and clean it, often 2 to 4 hours.' },
      { label: 'People type it in during the demo', note: 'Nothing to prepare. The first screen starts empty, so design for that.' },
    ],
  },
  {
    text: 'What should make you stand out?', why: 'Many teams have the same problem statement. Pick one thing to be best at.', many: true,
    options: [
      { label: 'It really works', note: 'Judges can try it themselves. Leave time for testing.' },
      { label: 'It looks and feels great', note: 'Give one person the design from the start.' },
      { label: 'The idea is different', note: 'Check what already exists before you build.' },
      { label: 'It could help people next week', note: 'Talk to one real user today and quote them in the pitch.' },
    ],
  },
  {
    text: 'What will you leave out?', why: 'Agreeing now stops someone from spending the night on it.', many: true,
    options: [
      { label: 'Signing in and accounts', note: 'Saves 2 to 3 hours. Start the demo already signed in.' },
      { label: 'Payments', note: 'Show the button and a success screen. Say it’s next.' },
      { label: 'Settings and profile pages', note: 'Nobody judges them.' },
      { label: 'More than one language', note: 'Keep it if language is part of the problem.' },
    ],
  },
]
