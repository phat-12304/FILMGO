export interface Actor {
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
export interface ActorApiResponse {
  error: boolean;
  message: string;
  data: Actor[];
}

// Type guard để kiểm tra Actor object
export function isValidActor(obj: any): obj is Actor {
  return obj &&
    typeof obj.id === 'number' &&
    typeof obj.name === 'string';
}
