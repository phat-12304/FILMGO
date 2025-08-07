<?php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, PUT, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

// Handle preflight requests
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    exit(0);
}

$contentFile = 'introduce-content.json';

// Initialize default content if file doesn't exist
if (!file_exists($contentFile)) {
    $defaultContent = [
        'hero-title' => 'GIỚI THIỆU',
        'hero-subtitle' => 'Hệ thống rạp phim hiện đại,',
        'hero-description' => 'Trải nghiệm điện ảnh tuyệt vời',
        'cards-title' => 'Dive into the Movie!',
        'card1-title' => 'Tiện Nghi',
        'card1-desc' => 'Ghế ngồi cao cấp, hệ thống âm thanh Dolby Atmos và không gian thoải mái',
        'card2-title' => 'ScreenX',
        'card2-desc' => 'Công nghệ chiếu 270° độc đáo, mang đến trải nghiệm xem phim vượt trội',
        'card3-title' => 'Phòng Chiếu',
        'card3-desc' => 'Đa dạng phòng chiếu từ 2D, 3D đến IMAX với chất lượng hình ảnh tuyệt vời',
        'about-title' => 'Giới thiệu về FilmGo',
        'about-content' => '<p>FilmGo - Hệ thống rạp chiếu phim hiện đại hàng đầu Việt Nam với mục tiêu mang đến những trải nghiệm điện ảnh tuyệt vời nhất cho khán giả.</p><ul class="about-features"><li>Hệ thống âm thanh và hình ảnh tiên tiến với công nghệ Dolby Atmos</li><li>Ghế ngồi cao cấp được thiết kế ergonomic, mang lại sự thoải mái tối đa</li><li>Đa dạng định dạng chiếu từ 2D, 3D, IMAX đến ScreenX độc đáo</li><li>Dịch vụ khách hàng chuyên nghiệp và thân thiện</li></ul>',
        'experience-title' => 'Trải nghiệm điện ảnh cao cấp',
        'audio-title' => 'Âm thanh vượt trội',
        'audio-features' => '<li>Hệ thống Dolby Atmos với âm thanh 360 độ</li><li>Chất lượng âm thanh crystal clear với bass sâu</li><li>Âm thanh được tối ưu cho từng thể loại phim</li>',
        'video-title' => 'Hình ảnh siêu nét',
        'video-features' => '<li>Màn hình 4K với độ sáng cao và tương phản tuyệt vời</li><li>Công nghệ HDR cho màu sắc sống động</li><li>Góc nhìn tối ưu từ mọi vị trí trong rạp</li>',
        'cta-title' => 'Sẵn sàng khám phá?',
        'cta-description' => 'Đặt vé ngay hôm nay và trải nghiệm những bộ phim hay nhất với chất lượng tuyệt vời tại FilmGo',
        'stat1-number' => '15+',
        'stat1-label' => 'Phòng chiếu',
        'stat2-number' => '1000+',
        'stat2-label' => 'Chỗ ngồi',
        'stat3-number' => '5★',
        'stat3-label' => 'Đánh giá',
        'stat4-number' => '24/7',
        'stat4-label' => 'Hỗ trợ',
        'last_updated' => date('Y-m-d H:i:s')
    ];
    file_put_contents($contentFile, json_encode($defaultContent, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE));
}

switch ($_SERVER['REQUEST_METHOD']) {
    case 'GET':
        // Get content
        if (file_exists($contentFile)) {
            $content = json_decode(file_get_contents($contentFile), true);
            echo json_encode([
                'success' => true,
                'data' => $content
            ]);
        } else {
            echo json_encode([
                'success' => false,
                'message' => 'Content file not found'
            ]);
        }
        break;
        
    case 'POST':
        // Save single field
        $input = json_decode(file_get_contents('php://input'), true);
        
        if (!isset($input['field']) || !isset($input['content'])) {
            echo json_encode([
                'success' => false,
                'message' => 'Missing field or content'
            ]);
            exit;
        }
        
        $currentContent = [];
        if (file_exists($contentFile)) {
            $currentContent = json_decode(file_get_contents($contentFile), true);
        }
        
        $currentContent[$input['field']] = $input['content'];
        $currentContent['last_updated'] = date('Y-m-d H:i:s');
        
        if (file_put_contents($contentFile, json_encode($currentContent, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE))) {
            echo json_encode([
                'success' => true,
                'message' => 'Content saved successfully',
                'field' => $input['field']
            ]);
        } else {
            echo json_encode([
                'success' => false,
                'message' => 'Failed to save content'
            ]);
        }
        break;
        
    case 'PUT':
        // Save all content
        $input = json_decode(file_get_contents('php://input'), true);
        
        if (!$input) {
            echo json_encode([
                'success' => false,
                'message' => 'Invalid JSON data'
            ]);
            exit;
        }
        
        $input['last_updated'] = date('Y-m-d H:i:s');
        
        if (file_put_contents($contentFile, json_encode($input, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE))) {
            echo json_encode([
                'success' => true,
                'message' => 'All content saved successfully'
            ]);
        } else {
            echo json_encode([
                'success' => false,
                'message' => 'Failed to save content'
            ]);
        }
        break;
        
    default:
        echo json_encode([
            'success' => false,
            'message' => 'Method not allowed'
        ]);
        break;
}
?>