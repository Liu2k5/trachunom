'use client';

import { useI18n } from '@/components/I18nProvider';
import type { StructureNode } from '@/lib/types';

/**
 * Sơ đồ cấu tạo của một chữ, tương đương `AnalyseStructure` của bản Vaadin cũ:
 * mỗi mắt là một bộ, các bộ con xếp thành một hàng lưới với tỉ lệ theo số lá,
 * tô màu theo phân loại (hình bàng = đỏ, thanh bàng = xanh, khác = xám).
 */
export default function StructureTree({ node }: { node: StructureNode }) {
    const { t } = useI18n();
    const children = (node.children ?? []).filter(child => child != null);
    const classification = node.classification ?? 'root';
    const character = node.character ?? '';
    const gridTemplateColumns = node.gridTemplateColumns
        ?? `repeat(${Math.max(children.length, 1)}, 1fr)`;
    // Chữ gốc ở đỉnh cây không hiển thị, chỉ vẽ sơ đồ các bộ bên dưới.
    const showCharacter = classification !== 'root';

    return (
        <div className={`struct-node struct-node--${classification}`}>
            {showCharacter &&
                (character ? (
                    <a
                        className="struct-node__char"
                        href={`/search?q=${encodeURIComponent(character)}`}
                        title={node.operator ? t('structure.title', { operator: node.operator }) : character}
                    >
                        {character}
                    </a>
                ) : (
                    <span className="struct-node__char">—</span>
                ))}

            {children.length > 0 && (
                <div className="struct-node__children" style={{ gridTemplateColumns }}>
                    {children.map((child, index) => (
                        <StructureTree key={child.id ?? index} node={child} />
                    ))}
                </div>
            )}
        </div>
    );
}
