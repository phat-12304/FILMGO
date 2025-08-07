// File kiểm tra API suất chiếu - Mở Console (F12) để xem kết quả

// Cấu hình chung
const apiUrl = 'http://127.0.0.1:8000/api';
const headers = {
  'Content-Type': 'application/json',
  'Accept': 'application/json'
};

// Hàm lấy thông tin chi tiết một suất chiếu
function testGetShowtime(id = 4) {
  console.log(`[TEST API] Lấy thông tin suất chiếu ID: ${id}`);

  fetch(`${apiUrl}/showtimes/${id}`)
    .then(response => {
      console.log(`[TEST API] Status: ${response.status}`);
      return response.json();
    })
    .then(data => {
      console.log('[TEST API] Kết quả:', data);

      if (data.error) {
        console.error('[TEST API] Lỗi từ API:', data.message);
      } else if (data.data) {
        console.log('[TEST API] Dữ liệu suất chiếu:', data.data);
      }
    })
    .catch(error => {
      console.error('[TEST API] Lỗi khi gọi API:', error);
    });
}

// Hàm lấy danh sách suất chiếu
function testGetAllShowtimes() {
  console.log('[TEST API] Lấy danh sách suất chiếu');

  fetch(`${apiUrl}/showtimes`)
    .then(response => {
      console.log(`[TEST API] Status: ${response.status}`);
      return response.json();
    })
    .then(data => {
      console.log('[TEST API] Số lượng suất chiếu:', Array.isArray(data) ? data.length : (data.data ? data.data.length : 0));
      console.log('[TEST API] Dữ liệu mẫu:', Array.isArray(data) ? data[0] : (data.data ? data.data[0] : data));
    })
    .catch(error => {
      console.error('[TEST API] Lỗi khi gọi API:', error);
    });
}

/**
 * Test API để gọi trực tiếp API PUT showtime
 * Sử dụng trong console của trình duyệt để debug
 */

// Cập nhật suất chiếu bằng fetch API
async function testUpdateShowtime(id, data) {
  console.log(`[TEST API] Gửi request cập nhật suất chiếu ID ${id}`);
  console.log(`[TEST API] URL: http://127.0.0.1:8000/api/showtimes/${id}`);
  console.log(`[TEST API] Data:`, data);

  try {
    const response = await fetch(`http://127.0.0.1:8000/api/showtimes/${id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      },
      body: JSON.stringify(data)
    });

    const result = await response.json();
    console.log(`[TEST API] Response:`, result);

    // Kiểm tra dữ liệu sau khi cập nhật
    const checkResponse = await fetch(`http://127.0.0.1:8000/api/showtimes/${id}`);
    const checkResult = await checkResponse.json();
    console.log(`[TEST API] Kiểm tra dữ liệu sau khi cập nhật:`, checkResult);

    if (checkResult.data.datetime !== data.datetime) {
      console.error(`[TEST API] Dữ liệu chưa được cập nhật đúng!`);
      console.error(`[TEST API] Server datetime: ${checkResult.data.datetime}`);
      console.error(`[TEST API] Expected datetime: ${data.datetime}`);
    } else {
      console.log(`[TEST API] Cập nhật thành công!`);
    }

    return { result, checkResult };
  } catch (error) {
    console.error(`[TEST API] Lỗi:`, error);
    return { error };
  }
}

// Hàm test với dữ liệu mẫu
function runTest() {
  const id = 4; // ID của suất chiếu cần cập nhật
  const data = {
    datetime: '2025-06-27 20:00:00',
    is_special: 'đặc biệt',
    id_movie: 1,
    id_room: 1
  };

  return testUpdateShowtime(id, data);
}

// Hàm để kiểm tra dữ liệu hiện tại của suất chiếu
async function checkShowtime(id) {
  try {
    const response = await fetch(`http://127.0.0.1:8000/api/showtimes/${id}`);
    const result = await response.json();
    console.log(`[CHECK] Dữ liệu suất chiếu ID ${id}:`, result);
    return result;
  } catch (error) {
    console.error(`[CHECK] Lỗi:`, error);
    return { error };
  }
}

// Hàm kiểm tra việc cập nhật suất chiếu với nhiều định dạng thời gian
function testUpdateWithDifferentFormats(id = 4) {
  // Mảng các định dạng thời gian khác nhau để kiểm tra
  const formats = [
    {
      name: 'Full ISO String',
      value: new Date().toISOString()
    },
    {
      name: 'Y-m-d H:i:s',
      value: formatDateTime(new Date(), true)
    },
    {
      name: 'Y-m-d H:i:s (no seconds)',
      value: formatDateTime(new Date(), false)
    },
    {
      name: 'Timestamp',
      value: Date.now()
    }
  ];

  console.log('[TEST API] Kiểm tra với các định dạng thời gian khác nhau');

  // Thử lần lượt từng định dạng
  formats.forEach((format, index) => {
    setTimeout(() => {
      console.log(`\n[TEST API] Kiểm tra định dạng: ${format.name} (${format.value})`);

      const updateData = {
        id_movie: 1,
        id_room: 1,
        is_special: 'thường',
        datetime: format.value
      };

      fetch(`${apiUrl}/showtimes/${id}`, {
        method: 'PUT',
        headers: headers,
        body: JSON.stringify(updateData)
      })
        .then(response => {
          console.log(`[TEST API] Status: ${response.status}`);
          return response.json();
        })
        .then(data => {
          console.log(`[TEST API] Kết quả (${format.name}):`, data);
        })
        .catch(error => {
          console.error(`[TEST API] Lỗi (${format.name}):`, error);
        });
    }, index * 1000); // Đợi 1 giây giữa các request
  });
}

// Hàm tạo suất chiếu mới
function testCreateShowtime() {
  // Lấy thời gian hiện tại + 2 giờ
  const futureDate = new Date();
  futureDate.setHours(futureDate.getHours() + 2);

  const newShowtime = formatShowtimeData(futureDate, 1, 1, 'thường');
  console.log('[TEST API] Tạo suất chiếu mới với dữ liệu:', newShowtime);

  fetch(`${apiUrl}/showtimes`, {
    method: 'POST',
    headers: headers,
    body: JSON.stringify(newShowtime)
  })
    .then(response => {
      console.log(`[TEST API] Status: ${response.status}`);
      return response.json();
    })
    .then(data => {
      console.log('[TEST API] Kết quả:', data);

      if (data.error) {
        console.error('[TEST API] Lỗi từ API:', data.message);
      } else {
        console.log('[TEST API] Tạo thành công. ID mới:', data.data ? data.data.id : 'Không có ID');
      }
    })
    .catch(error => {
      console.error('[TEST API] Lỗi khi gọi API:', error);
    });
}

// Hàm định dạng dữ liệu suất chiếu
function formatShowtimeData(date, movieId, roomId, isSpecial) {
  return {
    datetime: formatDateTime(date, true),
    id_movie: movieId,
    id_room: roomId,
    is_special: isSpecial
  };
}

// Hàm định dạng thời gian Y-m-d H:i:s
function formatDateTime(date, includeSeconds = true) {
  const d = new Date(date);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  const hours = String(d.getHours()).padStart(2, '0');
  const minutes = String(d.getMinutes()).padStart(2, '0');
  const seconds = String(d.getSeconds()).padStart(2, '0');

  return includeSeconds
    ? `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`
    : `${year}-${month}-${day} ${hours}:${minutes}`;
}

// Kiểm tra URL API
function testApiConnection() {
  console.log('[TEST API] Kiểm tra kết nối API');

  fetch(`${apiUrl}/movies`)
    .then(response => {
      console.log(`[TEST API] Status: ${response.status}`);
      return response.json();
    })
    .then(data => {
      console.log('[TEST API] Kết nối thành công, nhận được dữ liệu:', data.length || (data.data ? data.data.length : 'không rõ'));
    })
    .catch(error => {
      console.error('[TEST API] Lỗi kết nối:', error);
    });
}

// Hướng dẫn sử dụng
console.log('%c === CÔNG CỤ KIỂM TRA API SUẤT CHIẾU ===', 'background: #222; color: #bada55; font-size: 16px; font-weight: bold; padding: 4px;');
console.log('%c Chạy một trong các hàm sau để kiểm tra API:', 'color: #00b3e6; font-weight: bold;');
console.log('%c testApiConnection()', 'color: #00cc99');
console.log('%c testGetAllShowtimes()', 'color: #00cc99');
console.log('%c testGetShowtime(id)', 'color: #00cc99');
console.log('%c testUpdateShowtime(id)', 'color: #00cc99');
console.log('%c testUpdateWithDifferentFormats(id)', 'color: #00cc99');
console.log('%c testCreateShowtime()', 'color: #00cc99');
console.log('%c Mở file này trong trình duyệt và mở Console (F12) để xem kết quả', 'color: #ff6600; font-weight: bold;');

// Kiểm tra kết nối API ngay khi tải trang
testApiConnection();

// Export các hàm để sử dụng trong console
window.testUpdateShowtime = testUpdateShowtime;
window.runTest = runTest;
window.checkShowtime = checkShowtime;
