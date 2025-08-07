export interface Foods {
  id: number;
  name: string;
  price: number;
  stock: number;
  image: string;
  id_type_food: number;
  description?: string; // Bổ sung property description để tránh lỗi Angular
  created_at: string;
  updated_at: string;
}

export interface Food {
  id: number;
  name: string | number;
  price: number;
  stock?: number;
  image: string;
  id_type: number;
  name_type: string;
  quantity?: number;
}

export interface FoodType {
  id: number;
  name: string;
  description?: string;
  created_at?: string;
  updated_at?: string;
}

export interface FoodTypeResponse {
  message: string;
  data: FoodType;
}

export interface FoodResponse {
  error: boolean;
  message: string;
  data: {
    combo: Food[];
    drinks: Food[];
  };
}

export interface ApiResponse<T> {
  error: boolean;
  message: string;
  data: T;
}
