/**
 * Mô tả các tài nguyên quản lý từ điển cho bảng điều khiển Next.js.
 * Tham chiếu cách chia tab và các trường nhập của `DictionaryManagementView`
 * (bản Vaadin cũ), nhưng dùng biểu mẫu sinh tự động từ danh sách trường này.
 */

export type AdminFieldType = 'text' | 'number' | 'textarea' | 'checkbox' | 'select';

export type AdminField = {
    key: string;
    label: string;
    type: AdminFieldType;
    /** Khóa dữ liệu của ô chọn trong `/api/admin/lookups`. */
    optionsKey?: string;
    /** Khóa chính: bắt buộc khi thêm mới, chỉ đọc khi sửa (trừ khi `alwaysEditable`). */
    idField?: boolean;
    /** Khóa chính vẫn cho sửa (ví dụ mã Unicode của chữ). */
    alwaysEditable?: boolean;
    /** Đường dẫn tới giá trị trong dòng dữ liệu khi khác tên trường (ví dụ `radical.id`). */
    path?: string;
    placeholder?: string;
};

export type AdminResource = {
    /** Đường dẫn tài nguyên: `/api/admin/{key}`. */
    key: string;
    label: string;
    hint?: string;
    fields: AdminField[];
    /** Các cột hiển thị trong bảng. */
    columns: string[];
    /** Khóa ghép: danh sách trường cùng tạo nên khóa chính (dùng cho bảng nối). */
    idFields?: string[];
    searchPlaceholder?: string;
};

export const ADMIN_RESOURCES: AdminResource[] = [
    {
        key: 'characters',
        label: 'Ký tự',
        hint: 'Tra theo ký tự, mã Unicode (12345 hoặc U+3041) hay một phần xâu IDS.',
        searchPlaceholder: 'Ví dụ: 𡗶, U+315A7, ⿰口',
        fields: [
            { key: 'unicode', label: 'Mã Unicode', type: 'number', idField: true, alwaysEditable: true },
            { key: 'ids', label: 'Xâu mô tả tự hình (IDS)', type: 'text', placeholder: '⿰氵木' },
            { key: 'radicalId', label: 'Bộ thủ', type: 'select', optionsKey: 'radicals', path: 'radical.id' },
            { key: 'additionalStrokeNumber', label: 'Số nét phụ', type: 'number' },
            { key: 'totalStrokeNumber', label: 'Tổng số nét', type: 'number' },
        ],
        columns: ['unicode', 'characterString', 'ids', 'totalStrokeNumber'],
    },
    {
        key: 'entities',
        label: 'Thực thể',
        searchPlaceholder: 'Ví dụ: chẳng, 𱕧, thầy lang',
        fields: [
            { key: 'id', label: 'ID', type: 'number', idField: true },
            { key: 'structureId', label: 'Cấu tạo', type: 'select', optionsKey: 'structures' },
            { key: 'pronunciationId', label: 'Phát âm', type: 'select', optionsKey: 'pronunciations' },
            { key: 'meaningId', label: 'Ý nghĩa', type: 'select', optionsKey: 'meanings' },
            { key: 'languageId', label: 'Ngôn ngữ', type: 'select', optionsKey: 'languages' },
            { key: 'description', label: 'Mô tả', type: 'textarea' },
            { key: 'compound', label: 'Từ ghép', type: 'checkbox' },
            { key: 'attested', label: 'Có chứng thực', type: 'checkbox' },
            { key: 'standardised', label: 'Đã chuẩn hoá', type: 'checkbox' },
        ],
        columns: ['id', 'hnomString', 'qnguString', 'explanationsString', 'structureString'],
    },
    {
        key: 'entity-compositions',
        label: 'Cấu tạo thực thể',
        hint: 'Chọn một thực thể cha ở ô bên phải để thêm, bỏ hay đổi thứ tự các thực thể con.',
        searchPlaceholder: 'Ví dụ: 𱕧, chẳng hoặc id 214',
        idFields: ['parentEntityId'],
        fields: [
            { key: 'parentEntityId', label: 'Thực thể cha', type: 'select', optionsKey: 'entities' },
            { key: 'childEntityId', label: 'Thực thể con', type: 'select', optionsKey: 'entities' },
            { key: 'position', label: 'Vị trí', type: 'number' },
        ],
        columns: ['parentEntityString'],
    },
    {
        key: 'entity-evolutions',
        label: 'Diễn biến thực thể',
        hint: 'Quan hệ biến đổi giữa hai thực thể kèm mô tả.',
        idFields: ['fromEntityId', 'toEntityId', 'descriptionId'],
        fields: [
            { key: 'fromEntityId', label: 'Từ thực thể', type: 'select', optionsKey: 'entitiesWithMeaning' },
            { key: 'toEntityId', label: 'Đến thực thể', type: 'select', optionsKey: 'entitiesWithMeaning' },
            { key: 'descriptionId', label: 'Mô tả', type: 'select', optionsKey: 'evolutionDescriptions' },
        ],
        columns: ['fromEntityId', 'toEntityId', 'description'],
    },
    {
        key: 'structures',
        label: 'Cấu tạo',
        searchPlaceholder: 'Ví dụ: 𱕧 hoặc id 190',
        fields: [
            { key: 'id', label: 'ID', type: 'number', idField: true },
            { key: 'characterString', label: 'Ký tự', type: 'text', placeholder: '𱕧' },
            { key: 'structureTypeId', label: 'Kiểu cấu tạo', type: 'select', optionsKey: 'structureTypes' },
        ],
        columns: ['id', 'characterString', 'characterWithPronunciationsString'],
    },
    {
        key: 'sources',
        label: 'Nguồn',
        searchPlaceholder: 'Ví dụ: Hợp thái',
        fields: [
            { key: 'id', label: 'ID', type: 'number', idField: true },
            { key: 'nameQngu', label: 'Tên (Quốc ngữ)', type: 'text' },
            { key: 'nameHnom', label: 'Tên (Hán Nôm)', type: 'text' },
            { key: 'fullNameQngu', label: 'Tên đầy đủ (Quốc ngữ)', type: 'text' },
            { key: 'fullNameHnom', label: 'Tên đầy đủ (Hán Nôm)', type: 'text' },
            { key: 'authorQngu', label: 'Tác giả (Quốc ngữ)', type: 'text' },
            { key: 'authorHnom', label: 'Tác giả (Hán Nôm)', type: 'text' },
            { key: 'writerQngu', label: 'Người chép (Quốc ngữ)', type: 'text' },
            { key: 'writerHnom', label: 'Người chép (Hán Nôm)', type: 'text' },
            { key: 'styleId', label: 'Phong cách', type: 'select', optionsKey: 'styles' },
            { key: 'startYear', label: 'Năm bắt đầu', type: 'number' },
            { key: 'endYear', label: 'Năm kết thúc', type: 'number' },
            { key: 'description', label: 'Mô tả', type: 'textarea' },
        ],
        columns: ['id', 'nameQngu', 'nameHnom', 'startYear', 'endYear'],
    },
    {
        key: 'examples',
        label: 'Ví dụ',
        searchPlaceholder: 'Gõ một phần xâu Hán Nôm / Quốc ngữ, ví dụ: thầy lang',
        fields: [
            { key: 'id', label: 'ID', type: 'number', idField: true },
            { key: 'sourceId', label: 'Nguồn', type: 'select', optionsKey: 'sources' },
            { key: 'page', label: 'Trang', type: 'number' },
        ],
        columns: ['id', 'hnomString', 'qnguString', 'sourceNameQngu', 'page'],
    },
    {
        key: 'images',
        label: 'Ảnh dẫn chứng',
        hint: 'Ảnh chụp trang tư liệu: chọn nguồn và thứ tự trang rồi tải tệp lên kho R2. Chọn một ảnh để thêm hoặc sửa các vùng đánh dấu chữ trên ảnh.',
        fields: [
            { key: 'id', label: 'ID', type: 'number', idField: true },
            { key: 'sourceId', label: 'Nguồn', type: 'select', optionsKey: 'sources' },
            { key: 'page', label: 'Trang', type: 'number' },
            {
                key: 'link',
                label: 'Liên kết ảnh',
                type: 'text',
                placeholder: '/api/media/files/origin/…',
            },
        ],
        columns: ['id', 'sourceNameQngu', 'page', 'link'],
    },
    {
        key: 'pronunciations',
        label: 'Phát âm',
        fields: [
            { key: 'id', label: 'ID', type: 'number', idField: true },
            { key: 'quocNguId', label: 'Quốc ngữ', type: 'select', optionsKey: 'quocNgus' },
        ],
        columns: ['id', 'characterWithPronunciationsString'],
    },
    {
        key: 'pronunciation-evolutions',
        label: 'Diễn biến âm đọc',
        hint: 'Quan hệ biến đổi giữa hai cách đọc (quốc ngữ).',
        idFields: ['fromPronunciationId', 'toPronunciationId'],
        fields: [
            { key: 'fromPronunciationId', label: 'Cách đọc gốc', type: 'select', optionsKey: 'pronunciations' },
            { key: 'toPronunciationId', label: 'Cách đọc đích', type: 'select', optionsKey: 'pronunciations' },
        ],
        columns: ['fromPronunciationString', 'toPronunciationString'],
    },
    {
        key: 'quoc-ngus',
        label: 'Quốc ngữ',
        fields: [
            { key: 'id', label: 'ID', type: 'number', idField: true },
            { key: 'description', label: 'Cách đọc', type: 'text' },
        ],
        columns: ['id', 'description'],
    },
    {
        key: 'meaning-explanations',
        label: 'Ý nghĩa',
        hint: 'Bảng bên trái liệt kê các ý nghĩa; chọn một dòng để thêm, sửa hay bỏ các giải nghĩa của nhóm đó. Chưa chọn dòng nào thì biểu mẫu tạo ý nghĩa mới hiện sẵn.',
        searchPlaceholder: 'Ví dụ: to, lớn, 阿 hoặc id 1029',
        idFields: ['id'],
        fields: [],
        columns: ['id', 'charactersString', 'explanationsString'],
    },
    {
        key: 'explanations',
        label: 'Giải nghĩa',
        fields: [
            { key: 'id', label: 'ID', type: 'number', idField: true },
            { key: 'description', label: 'Giải nghĩa', type: 'textarea' },
        ],
        columns: ['id', 'description'],
    },
];

/** Một dòng dữ liệu trả về từ API quản lý. */
export type AdminRow = Record<string, unknown>;

/** Lựa chọn cho ô chọn trong biểu mẫu. */
export type AdminOption = {
    id: string;
    label: string;
    /** Mô tả còn trống (với thực thể là trường mô tả, với ý nghĩa là giải nghĩa) — được xếp lên đầu danh sách. */
    empty?: boolean;
    /** Xâu dùng để so khớp khi gõ (nếu khác nhãn hiển thị, ví dụ chỉ gồm id và âm đọc). */
    search?: string;
};

export type AdminLookups = Record<string, AdminOption[]>;

/**
 * Các ô chọn có thể lọc từ xa: khi gõ, danh sách được lấy lại từ API quản lý
 * tương ứng (các bảng dài như thực thể, quốc ngữ, ý nghĩa…).
 */
export const LOOKUP_PATHS: Record<string, string> = {
    entities: 'entities',
    entitiesWithMeaning: 'entities',
    structures: 'structures',
    quocNgus: 'quoc-ngus',
    pronunciations: 'pronunciations',
    meanings: 'meanings',
    explanations: 'explanations',
    examples: 'examples',
};

/** Chuyển một dòng dữ liệu thành lựa chọn hiển thị cho ô chọn tương ứng. */
export function optionFromRow(optionsKey: string, row: AdminRow): AdminOption | null {
    const id = row.id;
    if (id == null) {
        return null;
    }
    const text = (value: unknown) => (value == null ? '' : String(value));
    switch (optionsKey) {
        case 'entities': {
            const head = `${id} · ${text(row.hnomString)} ${text(row.qnguString)}`.trim();
            return {
                id: String(id),
                label: head,
                empty: text(row.description).trim() === '',
                search: head,
            };
        }
        case 'entitiesWithMeaning': {
            // Nhãn kèm giải nghĩa ngắn để phân biệt các thực thể cùng cách đọc;
            // khi gõ chỉ so khớp id và âm đọc (head), không so khớp phần giải nghĩa
            const rawExplanation = text(row.explanationsString).replace(/\s+/g, ' ').trim();
            const explanation = rawExplanation
                // Bỏ dấu " ..." mà backend thêm khi có nhiều giải nghĩa
                .replace(/\s*\.\.\.$/, '')
                .trim();
            const short = explanation.length > 60 ? `${explanation.slice(0, 60)}…` : explanation;
            const head = `${id} · ${text(row.hnomString)} ${text(row.qnguString)}`.trim();
            return {
                id: String(id),
                label: short ? `${head} — ${short}` : head,
                empty: text(row.description).trim() === '',
                search: head,
            };
        }
        case 'structures': {
            // `characterWithPronunciationsString` đã bắt đầu bằng id ("191 繄 ê"),
            // bỏ phần đó đi để nhãn không lặp số
            const reading = text(row.characterWithPronunciationsString).trim();
            const character = text(row.characterString).trim();
            const detail = (reading || character).replace(/^\d+\s*/, '').trim() || character;
            return { id: String(id), label: detail ? `${id} · ${detail}` : String(id) };
        }
        case 'pronunciations': {
            // Kèm các chữ Hán Nôm đã được xác định với cách đọc này: "1044 · bông — 𱽐 葻"
            const reading = text(row.pronunciationString).trim();
            let characters = text(row.characterWithPronunciationsString).trim();
            if (reading && characters.startsWith(reading)) {
                characters = characters.slice(reading.length).trim();
            }            characters = Array.from(new Set(characters.split(/\s+/).filter(Boolean))).join(' ');            const head = `${id} · ${reading}`.trim();
            return { id: String(id), label: characters ? `${head} — ${characters}` : head };
        }
        case 'meanings': {
            // "id - chữ Hán Nôm - giải nghĩa", bỏ phần trống
            const characters = text(row.charactersString).trim();
            const explanation = text(row.explanationsString).replace(/\s+/g, ' ').trim();
            const label = [String(id), characters, explanation].filter(part => part !== '').join(' - ');
            return { id: String(id), label, empty: explanation === '' };
        }
        case 'quocNgus':
            return { id: String(id), label: text(row.description) || String(id) };
        case 'explanations':
            return { id: String(id), label: text(row.description) || String(id) };
        case 'examples':
            return { id: String(id), label: `${id} · ${text(row.hnomString)} ${text(row.qnguString)}`.trim() };
        case 'images':
            return {
                id: String(id),
                label: `${id} · ${text(row.sourceNameQngu) || 'Không rõ nguồn'} – tr. ${text(row.page)}`.trim(),
            };
        case 'radicals':
            return { id: String(id), label: `${text(row.string)} (${id})`.trim() };
        case 'languages':
            return { id: String(id), label: text(row.abbreviation) || String(id) };
        case 'styles':
            return { id: String(id), label: text(row.description) || String(id) };
        case 'sources':
            return { id: String(id), label: text(row.nameQngu) || String(id) };
        default:
            return null;
    }
}
