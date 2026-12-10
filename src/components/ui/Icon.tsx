import React from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  BarChart3,
  Bell,
  Bookmark,
  BookOpen,
  Briefcase,
  Building2,
  Car,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Copy,
  CreditCard,
  Database,
  Download,
  ExternalLink,
  FileText,
  Flag,
  Globe,
  HelpCircle,
  Home,
  Info,
  LayoutGrid,
  ListChecks,
  ListFilter,
  LogOut,
  Mail,
  MapPin,
  Menu,
  Moon,
  Newspaper,
  Phone,
  Plus,
  RotateCw,
  Scale,
  Search,
  Send,
  Share2,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Sun,
  TrendingUp,
  User,
  WifiOff,
  X,
} from 'lucide-react-native';
import type { IconName } from '@/domain/types';
import { useTheme } from '@/theme/useTheme';

export interface IconProps {
  name: IconName;
  size?: number;
  color?: string;
  strokeWidth?: number;
}

const DEFAULT_SIZE = 20;
const DEFAULT_STROKE_WIDTH = 1.5;

/**
 * Shared SVG icon wrapper mapping IconName onto lucide-react-native icons.
 */
export const Icon = React.memo(function Icon({
  name,
  size = DEFAULT_SIZE,
  color,
  strokeWidth = DEFAULT_STROKE_WIDTH,
}: IconProps) {
  const theme = useTheme();
  const resolvedColor = color ?? theme.colors.textPrimary;

  switch (name) {
    case 'Home':
      return <Home size={size} color={resolvedColor} strokeWidth={strokeWidth} />;
    case 'Search':
      return <Search size={size} color={resolvedColor} strokeWidth={strokeWidth} />;
    case 'Grid':
      return <LayoutGrid size={size} color={resolvedColor} strokeWidth={strokeWidth} />;
    case 'Bookmark':
      return <Bookmark size={size} color={resolvedColor} strokeWidth={strokeWidth} />;
    case 'Menu':
      return <Menu size={size} color={resolvedColor} strokeWidth={strokeWidth} />;
    case 'Filter':
      return <ListFilter size={size} color={resolvedColor} strokeWidth={strokeWidth} />;
    case 'Check':
      return <Check size={size} color={resolvedColor} strokeWidth={strokeWidth} />;
    case 'ChevronRight':
      return <ChevronRight size={size} color={resolvedColor} strokeWidth={strokeWidth} />;
    case 'ChevronLeft':
      return <ChevronLeft size={size} color={resolvedColor} strokeWidth={strokeWidth} />;
    case 'ChevronDown':
      return <ChevronDown size={size} color={resolvedColor} strokeWidth={strokeWidth} />;
    case 'MapPin':
      return <MapPin size={size} color={resolvedColor} strokeWidth={strokeWidth} />;
    case 'Phone':
      return <Phone size={size} color={resolvedColor} strokeWidth={strokeWidth} />;
    case 'Mail':
      return <Mail size={size} color={resolvedColor} strokeWidth={strokeWidth} />;
    case 'Download':
      return <Download size={size} color={resolvedColor} strokeWidth={strokeWidth} />;
    case 'Share':
      return <Share2 size={size} color={resolvedColor} strokeWidth={strokeWidth} />;
    case 'ExternalLink':
      return <ExternalLink size={size} color={resolvedColor} strokeWidth={strokeWidth} />;
    case 'Flag':
      return <Flag size={size} color={resolvedColor} strokeWidth={strokeWidth} />;
    case 'Shield':
      return <ShieldCheck size={size} color={resolvedColor} strokeWidth={strokeWidth} />;
    case 'FileText':
      return <FileText size={size} color={resolvedColor} strokeWidth={strokeWidth} />;
    case 'Clock':
      return <Clock size={size} color={resolvedColor} strokeWidth={strokeWidth} />;
    case 'Alert':
      return <AlertTriangle size={size} color={resolvedColor} strokeWidth={strokeWidth} />;
    case 'WifiOff':
      return <WifiOff size={size} color={resolvedColor} strokeWidth={strokeWidth} />;
    case 'Globe':
      return <Globe size={size} color={resolvedColor} strokeWidth={strokeWidth} />;
    case 'Close':
      return <X size={size} color={resolvedColor} strokeWidth={strokeWidth} />;
    case 'Scale':
      return <Scale size={size} color={resolvedColor} strokeWidth={strokeWidth} />;
    case 'Database':
      return <Database size={size} color={resolvedColor} strokeWidth={strokeWidth} />;
    case 'Sparkles':
      return <Sparkles size={size} color={resolvedColor} strokeWidth={strokeWidth} />;
    case 'Copy':
      return <Copy size={size} color={resolvedColor} strokeWidth={strokeWidth} />;
    case 'RotateCw':
      return <RotateCw size={size} color={resolvedColor} strokeWidth={strokeWidth} />;
    case 'Plus':
      return <Plus size={size} color={resolvedColor} strokeWidth={strokeWidth} />;
    case 'Send':
      return <Send size={size} color={resolvedColor} strokeWidth={strokeWidth} />;
    case 'ArrowUpRight':
      return <ArrowUpRight size={size} color={resolvedColor} strokeWidth={strokeWidth} />;
    case 'LogOut':
      return <LogOut size={size} color={resolvedColor} strokeWidth={strokeWidth} />;
    case 'User':
      return <User size={size} color={resolvedColor} strokeWidth={strokeWidth} />;
    case 'BarChart':
      return <BarChart3 size={size} color={resolvedColor} strokeWidth={strokeWidth} />;
    case 'Info':
      return <Info size={size} color={resolvedColor} strokeWidth={strokeWidth} />;
    case 'Sliders':
      return <SlidersHorizontal size={size} color={resolvedColor} strokeWidth={strokeWidth} />;
    case 'BookOpen':
      return <BookOpen size={size} color={resolvedColor} strokeWidth={strokeWidth} />;
    case 'Bell':
      return <Bell size={size} color={resolvedColor} strokeWidth={strokeWidth} />;
    case 'TrendingUp':
      return <TrendingUp size={size} color={resolvedColor} strokeWidth={strokeWidth} />;
    case 'HelpCircle':
      return <HelpCircle size={size} color={resolvedColor} strokeWidth={strokeWidth} />;
    case 'ListChecks':
      return <ListChecks size={size} color={resolvedColor} strokeWidth={strokeWidth} />;
    case 'Car':
      return <Car size={size} color={resolvedColor} strokeWidth={strokeWidth} />;
    case 'Briefcase':
      return <Briefcase size={size} color={resolvedColor} strokeWidth={strokeWidth} />;
    case 'CreditCard':
      return <CreditCard size={size} color={resolvedColor} strokeWidth={strokeWidth} />;
    case 'Sun':
      return <Sun size={size} color={resolvedColor} strokeWidth={strokeWidth} />;
    case 'Moon':
      return <Moon size={size} color={resolvedColor} strokeWidth={strokeWidth} />;
    case 'Newspaper':
      return <Newspaper size={size} color={resolvedColor} strokeWidth={strokeWidth} />;
    case 'Building2':
      return <Building2 size={size} color={resolvedColor} strokeWidth={strokeWidth} />;
  }
});
