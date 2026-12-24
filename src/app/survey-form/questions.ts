import { parsePhoneNumberFromString } from 'libphonenumber-js/max';
export const sections = [
  'Basic information',
  'Gaming preferences',
  'Competitive gaming & LAN interest',
  'Gaming community & engagement',
];
export const other = 'Other (please specify)';
export const exclusive = ['None', 'Not applicable', 'Not interested'];
const games = [
  'BGMI',
  'Free Fire MAX',
  'Valorant',
  'Call of Duty Mobile',
  'EA Sports FC',
  'Rocket League',
  other,
  'None',
];
// Preserve original indexes for historic responses and the existing Sheets column order.
export const fields = [
  ['name', 'Full Name'],
  [
    'status',
    'Are you currently studying at Parul University?',
    [
      'Yes, I am a Parul University student',
      'No, I study at another university or college',
      'No, I am a school student',
      'No, I am a working professional',
      'Other',
    ],
  ],
  ['institution', 'University / College / Institution Name'],
  ['department', 'Department / Faculty'],
  [
    'year',
    'Current Year of Study',
    [
      'First Year',
      'Second Year',
      'Third Year',
      'Fourth Year',
      'Fifth Year',
      'Postgraduate',
      'Other',
      'Not applicable',
    ],
  ],
  ['city', 'Current City'],
  ['phone', 'WhatsApp Number'],
  [
    'games',
    'Which games do you play or want to play in a LAN tournament?',
    [...games.slice(0, 4), 'Fortnite', 'Clash Royale', ...games.slice(4)],
  ],
  [
    'player',
    'How would you describe yourself as a gamer?',
    [
      'Casual player',
      'Competitive player',
      'Semi-professional player',
      'Professional esports player',
      'Gaming enthusiast / Spectator',
      'Non-gamer',
    ],
  ],
  [
    'history',
    'Have you ever participated in an esports tournament?',
    [
      'Yes, online tournaments only',
      'Yes, offline / LAN tournaments only',
      'Yes, both online and offline tournaments',
      'No, but I would like to participate',
      'No, I am not interested',
    ],
  ],
  [
    'interest',
    'How interested are you in participating in a LAN esports tournament?',
    [
      'Extremely interested',
      'Very interested',
      'Moderately interested',
      'Slightly interested',
      'Not interested',
    ],
  ],
  [
    'lan',
    'Which games would you be interested in playing in a LAN tournament?',
    games,
  ],
  [
    'team',
    'Do you currently have a gaming squad or competitive team?',
    [
      'Yes, I have a complete team',
      'Yes, but we need additional players',
      'No, I am looking for a team',
      'I prefer individual competitions',
      'Not applicable',
    ],
  ],
  [
    'travel',
    'Would you be willing to travel to another university or college to participate in an esports tournament?',
    [
      'Yes, definitely',
      'Yes, if it is within my city',
      'Yes, depending on the distance',
      'Yes, depending on the competition',
      'Maybe',
      'No',
    ],
  ],
  [
    'motives',
    'What motivates you to participate in esports competitions?',
    [
      'Prize money',
      'Recognition and certificates',
      'Competitive gaming experience',
      'Gaming merchandise and goodies',
      'Meeting other gamers',
      'Entertainment and fun',
      'Career opportunities in esports',
      'Representing my university or college',
      other,
      'Not applicable',
    ],
  ],
  [
    'roles',
    'How would you like to be involved in the gaming community?',
    [
      'Competitive player',
      'Spectator / Live audience',
      'Gaming content creator',
      'Esports commentator / Caster',
      'Event coordinator',
      'Volunteer',
      'Community manager',
      'Tournament referee / Administrator',
      'Not interested',
      other,
    ],
  ],
  [
    'consent',
    'Would you like to receive future gaming and esports updates through WhatsApp?',
    ['Yes, I agree to receive updates', 'No, thank you'],
  ],
  [
    'notes',
    'Are there any other games, gaming experiences or suggestions you would like to share?',
  ],
] as [string, string, string[]?][];
export type Answers = Record<string, string | string[]>;
export const options = (i: number) => fields[i][2]!;
export const multi = (i: number) => [7, 11, 14, 15].includes(i);
export const section = (i: number) => (i < 7 ? 0 : i < 9 ? 1 : i < 15 ? 2 : 3);
export const opted = (a: Answers) => a.consent === options(16)[0];
const requiredKeys = new Set([
  'name',
  'status',
  'department',
  'year',
  'city',
  'games',
]);
export const required = (key: string) => requiredKeys.has(key);
export function visible(i: number, a: Answers) {
  if ([9, 11, 16].includes(i)) return false;
  const student = options(1).indexOf(String(a.status));
  if (i === 2) return student === 1 || student === 2;
  if (i === 3) return student === 0 || student === 1;
  if (i === 4) return student >= 0 && student <= 2;
  if (i >= 12 && i <= 14) return a.interest !== 'Not interested';
  return true;
}
export function questionsFor(a: Answers) {
  return fields.flatMap(([key, title, choices], i) =>
    visible(i, a) ? [{ key, title, choices, i }] : [],
  );
}
export function mobile(value: string) {
  const p = parsePhoneNumberFromString(value, {
    defaultCountry: 'IN',
    extract: false,
  });
  return p?.isValid() &&
    !p.ext &&
    ['MOBILE', 'FIXED_LINE_OR_MOBILE'].includes(p.getType() || '')
    ? p.number
    : null;
}
export function validate(a: Answers, step?: number) {
  const clean: Answers = {},
    errors: Record<string, string> = {};
  fields.forEach(([key, , choices], i) => {
    if (!visible(i, a) || (step !== undefined && section(i) !== step)) return;
    const v = a[key] ?? (multi(i) ? [] : '');
    if (multi(i)) {
      if (
        !Array.isArray(v) ||
        v.length > choices!.length ||
        v.some((x) => !choices!.includes(x)) ||
        new Set(v).size !== v.length ||
        (v.length > 1 && v.some((x) => exclusive.includes(x))) ||
        (!v.length && required(key))
      ) {
        errors[key] = 'Select at least one valid option.';
        return;
      }
      clean[key] = v;
      if (v.includes(other)) {
        const x = a[key + 'Other'];
        if (typeof x !== 'string' || !x.trim() || x.length > 120)
          errors[key] = 'Please specify your answer.';
        else clean[key + 'Other'] = x.trim();
      }
    } else if (
      typeof v !== 'string' ||
      v.length > (i === 17 ? 2000 : 120) ||
      (choices && v && !choices.includes(v)) ||
      (!v.trim() && required(key))
    )
      errors[key] =
        key === 'name'
          ? 'Enter your full name.'
          : 'Please answer this question.';
    else if (i === 6) {
      if (!v.trim()) return;
      const number = mobile(v.trim());
      if (!number)
        errors[key] =
          'Enter a valid mobile number. Include the country code outside India.';
      else clean.phone = number;
    } else clean[key] = v.trim();
  });
  if (a.status === options(1)[0]) clean.institution = 'Parul University';
  return { clean, errors };
}
