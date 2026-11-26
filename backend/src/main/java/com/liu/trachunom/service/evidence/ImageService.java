package com.liu.trachunom.service.evidence;
import com.liu.trachunom.entity.evidence.Image;
import com.liu.trachunom.repository.ImageRepository;
// Hilla (đã tắt): import com.vaadin.hilla.crud.ListRepositoryService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
// Hilla (đã tắt): import com.vaadin.flow.server.auth.AnonymousAllowed;
// Hilla (đã tắt): import com.vaadin.hilla.BrowserCallable;
import java.util.List;
@Service
// Hilla (đã tắt): @BrowserCallable
// Hilla (đã tắt): @AnonymousAllowed
@RequiredArgsConstructor
// Hilla (đã tắt): public class ImageService extends ListRepositoryService<Image, Long, ImageRepository> {
public class ImageService {
    private final ImageRepository imageRepository;
    public Image findById(Long id) {
        return imageRepository.findById(id).orElse(null);
    }
    public List<Image> findAll() {
        return imageRepository.findAll();
    }
    @Transactional
    public Image save(Image image) {
        return imageRepository.save(image);
    }
    @Transactional
    public void delete(Long id) {
        imageRepository.deleteById(id);
    }
    public boolean existsById(Long id) {
        return imageRepository.existsById(id);
    }
}
