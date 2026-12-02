package com.liu.trachunom.entity.meaning;

import jakarta.persistence.*;

import lombok.*;

import java.util.List;

@Entity
@Table(name = "meaning")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@Data
public class Meaning {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @EqualsAndHashCode.Include
    private Long id;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "origin_id")
    private Meaning origin;

    @ManyToMany(fetch = FetchType.EAGER)
    @JoinTable(
        name = "Meaning_Explanation",
        joinColumns = @JoinColumn(name = "meaning_id"),
        inverseJoinColumns = @JoinColumn(name = "explanation_id")
    )
    private List<Explanation> explanations;

    public String getExplanationsString() {
        try {
            StringBuilder sb = new StringBuilder();
            for (Explanation explanation : explanations) {
                if (!sb.isEmpty()) {
                    sb.append("; \n");
                }
                sb.append(explanation.getDescription());
            }
            return sb.toString();
        } catch (Exception e) {
            return "";
        }
    }

    /** Các dòng giải nghĩa riêng lẻ (mỗi giải nghĩa một dòng). */
    public List<String> getExplanationDescriptions() {
        if (explanations == null) {
            return List.of();
        }
        return explanations.stream()
                .filter(explanation -> explanation != null && explanation.getDescription() != null)
                .map(Explanation::getDescription)
                .toList();
    }
}
