export const RANDOM_TASK_IDEAS: string[] = [
  "Wear something red or green today and snap a quick desk selfie!",
  "Draw a festive snowman on a sticky note and stick it on your monitor.",
  "Send a warm holiday compliment to 2 teammates in another office location.",
  "Make your favorite warm drink and share a cozy mug photo!",
  "Hum or whistle Jingle Bells for 5 seconds near your desk.",
  "Rename your Slack/Teams status to a Christmas pun for the day.",
  "Take a photo with the nearest holiday decoration or office plant.",
  "Write a 1-line haiku about office life in December!",
  "Wear a Santa hat, reindeer antlers, or festive socks for 10 minutes.",
  "Share your favorite holiday movie recommendation in a photo note!",
];

export function pickRandomTaskIdea(current?: string): string {
  const pool = RANDOM_TASK_IDEAS.filter((idea) => idea !== current);
  return pool[Math.floor(Math.random() * pool.length)] ?? RANDOM_TASK_IDEAS[0];
}
