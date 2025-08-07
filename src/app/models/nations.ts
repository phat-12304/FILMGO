export interface Nation {
  id: number;
  name: string;
  code?: string;
  created_at?: string;
  updated_at?: string;
}

// Interface cho API response
export interface NationApiResponse {
  error: boolean;
  message: string;
  data: Nation[];
}

// Type guard để kiểm tra Nation object
export function isValidNation(obj: any): obj is Nation {
  return obj &&
    typeof obj.id === 'number' &&
    typeof obj.name === 'string';
}
