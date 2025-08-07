export interface Milestone {
  id: number;
  name: string;
  number: number;
  created_at?: string;
  updated_at?: string;
  deleted_at?: string | null;
}

// Interface cho API response
export interface MilestoneApiResponse {
  error: boolean;
  message: string;
  data: Milestone[];
}

// Type guard để kiểm tra Milestone object
export function isValidMilestone(obj: any): obj is Milestone {
  return obj &&
    typeof obj.id === 'number' &&
    typeof obj.name === 'string' &&
    typeof obj.number === 'number';
}