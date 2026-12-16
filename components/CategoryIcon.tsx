import {
  BarChart3,
  Bot,
  Box,
  Briefcase,
  Code2,
  FileText,
  Gamepad2,
  GraduationCap,
  HeartPulse,
  Languages,
  Megaphone,
  MessageSquare,
  Mic,
  Music,
  Palette,
  PenTool,
  Rocket,
  Search,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Video,
  Wand2,
  type LucideIcon,
} from 'lucide-react';

import { cn } from '@/lib/utils';

const RULES: { pattern: RegExp; icon: LucideIcon }[] = [
  { pattern: /\b(video|videos|film|movie|animation|avatar)\b/, icon: Video },
  { pattern: /\b(image|images|photo|photos|picture|pictures|art|arts|design|designs|draw|drawing)\b/, icon: Palette },
  {
    pattern: /\b(write|writing|writer|text|copy|copywriting|content|blog|blogs|paraphras\w*)\b/,
    icon: PenTool,
  },
  { pattern: /\b(code|coding|developer|development|devtool|devtools|programming)\b/, icon: Code2 },
  { pattern: /\b(voice|voices|speech|mic|microphone|podcast|podcasts|record|recording)\b/, icon: Mic },
  { pattern: /\b(music|musical|audio|sound|sounds)\b/, icon: Music },
  { pattern: /\b(chat|chats|chatbot|chatbots|assistant|assistants|conversation)\b/, icon: MessageSquare },
  { pattern: /\b(marketing|market|seo|advertis\w*|social|sales)\b/, icon: Megaphone },
  {
    pattern: /\b(business|productivity|productive|workflow|workflows|automat\w*|office)\b/,
    icon: Briefcase,
  },
  { pattern: /\b(education|educational|study|learning|learn|research|school)\b/, icon: GraduationCap },
  { pattern: /\b(data|analytics|analytic|finance|chart|charts)\b/, icon: BarChart3 },
  { pattern: /\b(search|searches)\b/, icon: Search },
  { pattern: /\b(translat\w*|language|languages)\b/, icon: Languages },
  { pattern: /\b(game|games|gaming)\b/, icon: Gamepad2 },
  { pattern: /\b(health|medical|fitness)\b/, icon: HeartPulse },
  { pattern: /\b(commerce|shop|shopping|store|ecommerce)\b/, icon: ShoppingBag },
  { pattern: /\b(document|documents|pdf|note|notes)\b/, icon: FileText },
  { pattern: /\b(bot|bots|agent|agents)\b/, icon: Bot },
  { pattern: /\b(startup|startups|launch)\b/, icon: Rocket },
  { pattern: /\b(3d|render|rendering|model|models)\b/, icon: Box },
  { pattern: /\b(prompt|prompts)\b/, icon: Wand2 },
  { pattern: /\b(detect|detector|detection|scan|audit|security)\b/, icon: ShieldCheck },
];

export function getCategoryIcon(label: string): LucideIcon {
  const normalized = label
    .toLowerCase()
    .replace(/[^a-z0-9\u4e00-\u9fff]+/g, ' ')
    .trim();
  const match = RULES.find((rule) => rule.pattern.test(normalized));
  return match?.icon || Sparkles;
}

export default function CategoryIcon({
  label,
  className,
  iconClassName,
}: {
  label: string;
  className?: string;
  iconClassName?: string;
}) {
  const Icon = getCategoryIcon(label);
  return (
    <span
      className={cn(
        'flex size-10 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-gradient-to-br from-brand/25 via-brand/10 to-transparent text-brand-light',
        className,
      )}
    >
      <Icon className={cn('size-5', iconClassName)} />
    </span>
  );
}
