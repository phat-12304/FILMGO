export interface SliderItem {
  id: number;
  name: string;
  title: string;
  poster: string;
  types: string[];
  image?: string;
  alt?: string;
  genre?: string;
  description?: string;
  slug?: string;
}

export interface SliderResponse {
  error: boolean;
  message: string;
  data: SliderItem[];
}
