import {
  BarChart3,
  Bot,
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
  ShoppingBag,
  Sparkles,
  Video,
  type LucideIcon,
} from 'lucide-react';

import { cn } from '@/lib/utils';

const RULES: { keys: string[]; icon: LucideIcon }[] = [
  { keys: ['write', 'writing', 'text', 'copy', 'content', 'blog', 'paraphras'], icon: PenTool },
  { keys: ['image', 'photo', 'picture', 'art', 'design', 'draw'], icon: Palette },
  { keys: ['video', 'film', 'movie', 'animation'], icon: Video },
  { keys: ['code', 'develop', 'programming', 'developer', 'devtool'], icon: Code2 },
  { keys: ['music', 'audio', 'sound', 'voice', 'speech'], icon: Music },
  { keys: ['chat', 'chatbot', 'assistant', 'conversation'], icon: MessageSquare },
  { keys: ['market', 'seo', 'advertis', 'social', 'sales'], icon: Megaphone },
  { keys: ['business', 'productiv', 'workflow', 'automat', 'office'], icon: Briefcase },
  { keys: ['educat', 'study', 'learn', 'research', 'school'], icon: GraduationCap },
  { keys: ['data', 'analytic', 'finance', 'chart'], icon: BarChart3 },
  { keys: ['search'], icon: Search },
  { keys: ['translat', 'language'], icon: Languages },
  { keys: ['game', 'gaming'], icon: Gamepad2 },
  { keys: ['health', 'medical', 'fitness'], icon: HeartPulse },
  { keys: ['commerce', 'shop', 'store', 'ecommerce'], icon: ShoppingBag },
  { keys: ['document', 'pdf', 'note'], icon: FileText },
  { keys: ['mic', 'podcast', 'record'], icon: Mic },
  { keys: ['bot', 'agent'], icon: Bot },
  { keys: ['startup', 'launch'], icon: Rocket },
];

export function getCategoryIcon(label: string): LucideIcon {
  const normalized = label.toLowerCase();
  const match = RULES.find((rule) => rule.keys.some((key) => normalized.includes(key)));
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
