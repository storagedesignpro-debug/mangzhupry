import {
  Camera,
  Clapperboard,
  Home,
  Layers,
  Megaphone,
  Mic,
  UserRoundPlus,
  Utensils,
} from 'lucide-react';
import type { StudioTabId } from '../data/studioTools';

interface ToolIconProps {
  id: StudioTabId;
  className?: string;
}

export function ToolIcon({ id, className = 'w-4 h-4' }: ToolIconProps) {
  switch (id) {
    case 'home':
      return <Home className={className} aria-hidden="true" />;
    case 'product-studio':
      return <Camera className={className} aria-hidden="true" />;
    case 'carousel-builder':
      return <Layers className={className} aria-hidden="true" />;
    case 'promo-content':
      return <Megaphone className={className} aria-hidden="true" />;
    case 'scene-video-ai':
      return <Clapperboard className={className} aria-hidden="true" />;
    case 'create-character':
      return <UserRoundPlus className={className} aria-hidden="true" />;
    case 'voiceover-ai':
      return <Mic className={className} aria-hidden="true" />;
    case 'culinary-visual-ai':
      return <Utensils className={className} aria-hidden="true" />;
  }
}
