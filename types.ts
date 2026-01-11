export interface Student {
  id: number;
  name: string;
  // For Behavior
  characteristics: string; 
  // For Subject - Merged
  activity: string;
  
  observation: string;
  opinion: string;
  
  // States
  isGenerating: boolean;
  isCheckingSpelling?: boolean;
  isRefining?: boolean;
  
  error?: string;
}

export enum GenerationStatus {
  IDLE = 'IDLE',
  GENERATING = 'GENERATING',
  COMPLETE = 'COMPLETE',
  ERROR = 'ERROR'
}

export interface ClassRoster {
  id: string;
  className: string;
  type: 'HOMEROOM' | 'SUBJECT'; // 담임(행발) vs 교과(세특)
  studentNames: string[];
  createdAt: string;
}

export type TabType = 'HOME' | 'BEHAVIOR' | 'SUBJECT' | 'LOGIN' | 'SIGNUP' | 'ROSTER';