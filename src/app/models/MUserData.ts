export class MUserData {
  id!: number;
  name!: string;
  email!: string;
  password!: string;
  phone!: string;
  image!: string; // Changed from boolean to string to store image URL
  birthday!: string;
  point!: number; // Changed from string to number for better calculation
  role!: string;
  created_at!: string;
  updated_at!: string;
  deleted_at?: string; // Made optional as it might be null
}

// Interface for update profile request
export interface UpdateProfileRequest {
  name: string;
  email: string;
  phone: string;
  birthday: string;
}

// Interface for change password request
export interface ChangePasswordRequest {
  current_password: string;
  new_password: string;
  new_password_confirmation: string;
}

// Interface for API response
export interface ApiResponse<T> {
  error: boolean;
  message: string;
  data?: T;
}