// // Danh sách thể loại có sẵn
// const availableGenres = [
//   'Kinh dị', 'Hành động', 'Hài hước', 'Kịch tính',
//   'Lãng mạn', 'Khoa học viễn tưởng', 'Phiêu lưu', 'Hoạt hình'
// ];

// let selectedGenres = [];

// const input = document.getElementById('genre-input');
// const suggestionsDiv = document.getElementById('suggestions');
// const selectedDiv = document.getElementById('selected-genres');
// const hiddenInput = document.getElementById('genres-hidden');

// // Xử lý khi người dùng gõ
// input.addEventListener('input', function() {
//   const query = this.value.toLowerCase();

//   if (query.length > 0) {
//       // Lọc các thể loại phù hợp
//       const matches = availableGenres.filter(genre =>
//           genre.toLowerCase().includes(query) &&
//           !selectedGenres.includes(genre)
//       );

//       showSuggestions(matches);
//   } else {
//       hideSuggestions();
//   }
// });

// // Hiển thị gợi ý
// function showSuggestions(matches) {
//   suggestionsDiv.innerHTML = '';

//   matches.forEach(genre => {
//       const div = document.createElement('div');
//       div.className = 'suggestion-item';
//       div.textContent = genre;
//       div.onclick = () => addGenre(genre);
//       suggestionsDiv.appendChild(div);
//   });

//   suggestionsDiv.style.display = matches.length > 0 ? 'block' : 'none';
// }

// // Thêm thể loại được chọn
// function addGenre(genre) {
//   if (!selectedGenres.includes(genre)) {
//       selectedGenres.push(genre);
//       updateSelectedDisplay();
//       updateHiddenInput();
//   }

//   input.value = '';
//   hideSuggestions();
// }

// // Hiển thị các thể loại đã chọn dưới dạng tag
// function updateSelectedDisplay() {
//   selectedDiv.innerHTML = '';

//   selectedGenres.forEach(genre => {
//       const tag = document.createElement('span');
//       tag.className = 'genre-tag';
//       tag.innerHTML = `
//           ${genre}
//           <button type="button" onclick="removeGenre('${genre}')">&times;</button>
//       `;
//       selectedDiv.appendChild(tag);
//   });
// }

// // Xóa thể loại
// function removeGenre(genre) {
//   selectedGenres = selectedGenres.filter(g => g !== genre);
//   updateSelectedDisplay();
//   updateHiddenInput();
// }

// // Cập nhật input ẩn để gửi dữ liệu
// function updateHiddenInput() {
//   hiddenInput.value = selectedGenres.join(',');
// }

// function hideSuggestions() {
//   suggestionsDiv.style.display = 'none';
// }



//  // Handle file upload
//         const fileInput = document.querySelector('input[type="file"]');
//         const uploadArea = document.querySelector('.upload-area');

//         uploadArea.addEventListener('click', function(e) {
//             if (!e.target.classList.contains('change-image-btn')) {
//                 fileInput.click();
//             }
//         });

//         fileInput.addEventListener('change', function(e) {
//             if (e.target.files.length > 0) {
//                 const fileName = e.target.files[0].name;
//                 uploadArea.innerHTML = `
//                     <div class="flex flex-col items-center">
//                         <div class="w-16 h-16 bg-green-600 rounded-lg flex items-center justify-center mb-4">
//                             <i class="fas fa-check text-white text-2xl"></i>
//                         </div>
//                         <p class="text-white font-medium">${fileName}</p>
//                         <button type="button" class="change-image-btn bg-[#FF0033] hover:bg-red-700 text-white px-6 py-2 rounded-lg font-medium text-sm transition-colors mt-2">
//                             Thay đổi ảnh
//                         </button>
//                     </div>
//                 `;
//             }
//         });

//         // Handle form submission
//         document.querySelector('form').addEventListener('submit', function(e) {
//             e.preventDefault();
//             alert('Form đã được gửi thành công!');
//         });