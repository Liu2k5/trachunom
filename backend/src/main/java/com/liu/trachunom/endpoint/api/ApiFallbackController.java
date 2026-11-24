package com.liu.trachunom.endpoint.api;

import jakarta.servlet.http.HttpServletRequest;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.LinkedHashMap;
import java.util.Map;

/**
 * Trả 404 JSON cho mọi đường dẫn {@code /api/**} không có controller tương ứng.
 * <p>
 * Nếu không có lớp này, Vaadin sẽ chuyển các đường dẫn lạ về trang SPA và trả về
 * 200 kèm HTML — gây hiểu nhầm là API tồn tại. Nhờ vậy khi
 * {@code app.api.update.enabled=false}, {@code /api/update/**} trả 404 rõ ràng.
 */
@RestController
public class ApiFallbackController {

    @Value("${app.api.update.enabled:false}")
    private boolean updateEnabled;

    @RequestMapping(value = "/api/**", produces = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<Map<String, Object>> notFound(HttpServletRequest request) {
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("error", "Không có API tại " + request.getRequestURI());
        body.put("updateEnabled", updateEnabled);
        if (!updateEnabled) {
            body.put("hint", "API cập nhật đang tắt; bật app.api.update.enabled=true để dùng.");
        }
        return ResponseEntity.status(HttpStatus.NOT_FOUND).body(body);
    }
}
