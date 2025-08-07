export interface RevenueResponse {
    error: boolean;
    message: string;
    data: {
        day: string;
        ticket_buy: number;
        tickets_canceled: number;
        food_orders: number;
        total_ticket: number;
        total_food: number;
        total_revenue: number;
    }
}

export interface MovieRevenueResponse {
    error: boolean;
    message: string;
    data: {
        time: string;
        data: MovieRevenue[];
    }
}

export interface MovieRevenue {
    movie_id: number;
    movie_title: string;
    revenue: number;
}
