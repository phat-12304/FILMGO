import { Pipe, PipeTransform } from '@angular/core';

@Pipe({
    name: 'titleCase',
    standalone: true
})
export class TitleCasePipe implements PipeTransform {
    transform(value: string): string {
        if (!value) return '';

        // Tách chuỗi thành các từ và capitalize chữ cái đầu của mỗi từ
        return value.toLowerCase().split(' ').map(word => {
            // Bỏ qua các từ nối như "và", "của", "trong", "với"
            const lowercaseWords = ['và', 'của', 'trong', 'với', 'từ', 'tới', 'đến', 'tại'];
            if (lowercaseWords.includes(word)) {
                return word;
            }
            return word.charAt(0).toUpperCase() + word.slice(1);
        }).join(' ');
    }
}
