package com.liu.trachunom.service.pronunciation;

import java.util.List;

// Hilla (đã tắt): import com.vaadin.flow.server.auth.AnonymousAllowed;
// Hilla (đã tắt): import com.vaadin.hilla.BrowserCallable;
// Hilla (đã tắt): import com.vaadin.hilla.crud.ListRepositoryService;
import org.springframework.stereotype.Service;

import com.liu.trachunom.entity.pronunciation.QuocNgu;
import com.liu.trachunom.repository.QuocNguRepository;

import lombok.RequiredArgsConstructor;
import org.springframework.transaction.annotation.Transactional;

@Service
// Hilla (đã tắt): @BrowserCallable
// Hilla (đã tắt): @AnonymousAllowed
@RequiredArgsConstructor
// Hilla (đã tắt): public class QuocNguService extends ListRepositoryService<QuocNgu, Long, QuocNguRepository> {
public class QuocNguService {
    private final QuocNguRepository quocNguRepository;
    
    public List<String> findAllPronunciations() {
        return quocNguRepository.findAll().stream()
                .map(QuocNgu::getDescription)
                .toList();
    }

    public List<QuocNgu> findAll() {
        return quocNguRepository.findAll();
    }

    public QuocNgu findByDescription(String description) {
        return quocNguRepository.findByDescription(description).stream().findFirst().orElse(null);
    }

    public boolean existsByDescription(String description) {
        return quocNguRepository.existsByDescription(description);
    }

    public QuocNgu findById(Long id) {
        return quocNguRepository.findById(id).orElse(null);
    }

    @Transactional
    public QuocNgu save(QuocNgu quocNgu) {
        return quocNguRepository.save(quocNgu);
    }

    @Transactional
    public void delete(Long id) {
        quocNguRepository.deleteById(id);
    }

    public boolean existsById(Long id) {
        return quocNguRepository.existsById(id);
    }

    public void deleteById(Long id) { quocNguRepository.deleteById(id); }
}
