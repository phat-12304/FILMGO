export interface Director {
  id: number;
  name: string;
  birth_date?: string;
  nationality?: string;
  biography?: string;
  image?: string;
  created_at?: string;
  updated_at?: string;
}

// Interface cho API response
export interface DirectorApiResponse {
  error: boolean;
  message: string;
  data: Director[];
}

// Type guard để kiểm tra Director object
export function isValidDirector(obj: any): obj is Director {
  return obj &&
    typeof obj.id === 'number' &&
    typeof obj.name === 'string';
}
