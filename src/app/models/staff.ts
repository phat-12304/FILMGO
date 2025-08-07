import { StaffType } from './staff-type';

export interface Staff {
    id: number;
    name: string;
    email: string;
    birthday: string;
    image: string;
    point: number;
    role: string;
    id_type: number;
    phone: string;
    created_at?: string;
    type: StaffType;
    password?: string;
    confirm_password?: string;
}
