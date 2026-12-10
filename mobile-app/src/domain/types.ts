export type LanguageCode = 'en' | 'si' | 'ta';

export type ServiceType = 'guide' | 'form' | 'gazette';

export type CatalogSortDirection = 'asc' | 'desc';

export type IconName =
  | 'Home'
  | 'Search'
  | 'Grid'
  | 'Bookmark'
  | 'Menu'
  | 'Filter'
  | 'Check'
  | 'ChevronRight'
  | 'ChevronLeft'
  | 'ChevronDown'
  | 'MapPin'
  | 'Phone'
  | 'Mail'
  | 'Download'
  | 'Share'
  | 'ExternalLink'
  | 'Flag'
  | 'Shield'
  | 'FileText'
  | 'Clock'
  | 'Alert'
  | 'WifiOff'
  | 'Globe'
  | 'Close'
  | 'Scale'
  | 'Database'
  | 'Sparkles'
  | 'Copy'
  | 'RotateCw'
  | 'Plus'
  | 'Send'
  | 'ArrowUpRight'
  | 'LogOut'
  | 'User'
  | 'BarChart'
  | 'Info'
  | 'Sliders'
  | 'BookOpen'
  | 'Bell'
  | 'TrendingUp'
  | 'HelpCircle'
  | 'ListChecks'
  | 'Car'
  | 'Briefcase'
  | 'CreditCard'
  | 'Sun'
  | 'Moon'
  | 'Newspaper'
  | 'Building2';

export interface CategoryFilterChip {
  id: string;
  label: string;
}

export interface Category {
  id: string;
  name: string;
  fullTitle?: string;
  guideCount: number;
  iconName: IconName;
  featured?: boolean;
  subFilters?: CategoryFilterChip[];
}

export interface ServiceItem {
  id: string;
  locale?: LanguageCode;
  sourceVersion?: number;
  categoryId: string;
  type: ServiceType;
  title: string;
  agency: string;
  description: string;
  sourceDomain: string;
  sourceUrl?: string;
  verifiedDate?: string;
  confidence?: 'official_confirmed' | 'secondary_source' | 'unverified';
  subCategoryTag?: string;
}

export interface SearchFilters {
  type?: ServiceType | 'all';
  language?: LanguageCode;
  sortDir?: CatalogSortDirection;
}

export interface SearchResult {
  query: string;
  totalCount: number;
  items: ServiceItem[];
}

export interface LifeEvent {
  id: string;
  label: string;
  highlighted?: boolean;
}

export interface EmergencyNumber {
  id: string;
  number: string;
  label: string;
  variant: 'ambulance' | 'disaster' | 'police';
  iconName: IconName;
}

export interface RecentSearch {
  id: string;
  query: string;
}

export interface PopularSearch {
  id: string;
  label: string;
  query: string;
}

export interface OnboardingStep {
  stepNumber: number;
  title: string;
  description: string;
}
