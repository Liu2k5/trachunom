package com.liu.trachunom.service.media;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import javax.imageio.ImageIO;
import java.awt.Color;
import java.awt.Graphics2D;
import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;

/**
 * Chuẩn hoá mọi ảnh trước khi lưu lên kho: giải mã ảnh đầu vào rồi ghi lại
 * thành PNG 8-bit thang màu xám (grayscale), nền trong suốt được hoà với nền
 * trắng để ảnh luôn đọc được trên mọi giao diện.
 */
@Service
public class GrayscalePngImageService {

    /** Chuẩn hoá dữ liệu ảnh bất kỳ thành PNG thang màu xám. */
    public byte[] normalize(byte[] data) {
        if (data == null || data.length == 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Tệp ảnh rỗng");
        }
        BufferedImage source;
        try {
            source = ImageIO.read(new ByteArrayInputStream(data));
        } catch (IOException cause) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Không đọc được tệp ảnh: " + cause.getMessage());
        }
        if (source == null || source.getWidth() <= 0 || source.getHeight() <= 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Định dạng ảnh không được hỗ trợ hoặc ảnh bị lỗi");
        }
        return encodeGrayscalePng(source);
    }

    /** Ghi một ảnh đã giải mã thành PNG thang màu xám. */
    public byte[] encodeGrayscalePng(BufferedImage source) {
        int width = source.getWidth();
        int height = source.getHeight();
        BufferedImage grayscale = new BufferedImage(width, height, BufferedImage.TYPE_BYTE_GRAY);
        Graphics2D graphics = grayscale.createGraphics();
        try {
            // Ảnh PNG có kênh trong suốt: đặt nền trắng để phần trong suốt không thành màu đen
            graphics.setColor(Color.WHITE);
            graphics.fillRect(0, 0, width, height);
            graphics.drawImage(source, 0, 0, null);
        } finally {
            graphics.dispose();
        }

        try (ByteArrayOutputStream output = new ByteArrayOutputStream()) {
            if (!ImageIO.write(grayscale, "png", output)) {
                throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR,
                        "Không ghi được ảnh PNG thang màu xám");
            }
            return output.toByteArray();
        } catch (IOException cause) {
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR,
                    "Không ghi được ảnh PNG thang màu xám: " + cause.getMessage());
        }
    }
}
